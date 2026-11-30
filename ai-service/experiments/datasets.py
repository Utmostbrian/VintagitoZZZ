"""Adaptadores de cada dataset a filas del contrato de /forecast (una por semana, estilo y tipo)."""

import subprocess
import sys
from pathlib import Path

import pandas as pd

SYNTHETIC_DIR = "01_sintetico_vintagitozzz"
SYNTHETIC_SCRIPTS = ("generar.py", "asistente.py")
SYNTHETIC_OUTPUT = "dataset_sintetico_vintagitozzz"
UCI_FILES = (
    "02_online_retail_ii_UCI/online_retail_ii_Year_2009_2010.csv",
    "02_online_retail_ii_UCI/online_retail_ii_Year_2010_2011.csv",
)
UCI_TYPE_LABEL = "todas"
ABC_FILE = "09_clothing_sales_dataset/ABC_Clothing_Store_Sales_Data.csv"
HM_DIR = "03_hm_fashion_recommendations"
HM_ARTICLES = "articles.parquet"
HM_TRANSACTIONS_GLOB = "transactions_train_part*.parquet"
CSV_ENCODING = "utf-8-sig"
ROW_COLUMNS = [
    "semana",
    "estilo_id",
    "tipo_id",
    "vendidas",
    "disponibles_inicio",
    "publicadas",
    "precio_mediano",
    "dias_hasta_venta_mediana",
    "mes",
]


def week_start(dates: pd.Series) -> pd.Series:
    return dates.dt.to_period("W-SUN").dt.start_time


def regenerate_synthetic(datasets_dir: Path, workdir: Path) -> Path:
    """Corre los generadores con semilla fija en `workdir` (fuera del repo) y devuelve la carpeta generada."""
    source = datasets_dir / SYNTHETIC_DIR
    for script in SYNTHETIC_SCRIPTS:
        subprocess.run([sys.executable, "-I", str(source / script)], cwd=workdir, check=True)  # noqa: S603
    return workdir / SYNTHETIC_OUTPUT


def synthetic_weekly_rows(products: pd.DataFrame) -> pd.DataFrame:
    """Oferta, altas, ventas y días hasta la venta por semana desde productos.csv del dataset sintético."""
    items = products.rename(columns={"estilo_principal": "estilo_id", "tipo": "tipo_id"}).assign(
        publicada=lambda frame: parse_utc(frame["fecha_publicacion"]),
        vendida=lambda frame: parse_utc(frame["fecha_venta"]),
    )
    items["semana_publicada"] = week_start(items["publicada"])
    items["semana_vendida"] = week_start(items["vendida"])
    last_week = items[["semana_publicada", "semana_vendida"]].max().max()
    weeks = pd.DataFrame({"semana": pd.date_range(items["semana_publicada"].min(), last_week, freq="W-MON")})
    pairs = items.merge(weeks, how="cross")
    on_offer = pairs[
        (pairs["semana_publicada"] <= pairs["semana"]) & ~(pairs["semana_vendida"] < pairs["semana"])
    ]
    rows = on_offer.groupby(["semana", "estilo_id", "tipo_id"]).apply(summarize_week, include_groups=False)
    return finish_rows(rows.reset_index())


def parse_utc(values: pd.Series) -> pd.Series:
    return pd.to_datetime(values, utc=True).dt.tz_localize(None)


def summarize_week(group: pd.DataFrame) -> pd.Series:
    week = group.name[0]
    sold = group[group["semana_vendida"] == week]
    return pd.Series(
        {
            "vendidas": len(sold),
            "disponibles_inicio": int((group["semana_publicada"] < week).sum()),
            "publicadas": int((group["semana_publicada"] == week).sum()),
            "precio_mediano": group["precio"].median(),
            "dias_hasta_venta_mediana": (sold["vendida"] - sold["publicada"]).dt.days.median(),
        }
    )


def aggregate_transactions(sales: pd.DataFrame) -> pd.DataFrame:
    """Suma unidades vendidas por semana; sin datos de oferta, disponibles y publicadas quedan en 0."""
    valid = sales[(sales["cantidad"] > 0) & (sales["precio"] > 0)].assign(
        semana=lambda frame: week_start(frame["fecha"])
    )
    rows = (
        valid.groupby(["semana", "estilo_id", "tipo_id"], observed=True)
        .agg(vendidas=("cantidad", "sum"), precio_mediano=("precio", "median"))
        .reset_index()
        .assign(disponibles_inicio=0, publicadas=0, dias_hasta_venta_mediana=None)
    )
    edge_weeks = [rows["semana"].min(), rows["semana"].max()]
    return finish_rows(rows[~rows["semana"].isin(edge_weeks)])


def finish_rows(rows: pd.DataFrame) -> pd.DataFrame:
    rows = rows.assign(mes=rows["semana"].dt.month, semana=rows["semana"].dt.strftime("%Y-%m-%d"))
    rows = rows.astype(
        {"vendidas": int, "disponibles_inicio": int, "publicadas": int, "estilo_id": str, "tipo_id": str}
    )
    return rows[ROW_COLUMNS].sort_values(["semana", "estilo_id", "tipo_id"], ignore_index=True)


def longest_contiguous_weeks(frame: pd.DataFrame) -> pd.DataFrame:
    """Se queda con el tramo más largo de semanas seguidas (el H&M disponible trae partes sueltas)."""
    weeks = week_start(frame["fecha"])
    unique = pd.Series(weeks.unique()).sort_values(ignore_index=True)
    run_id = (unique.diff() != pd.Timedelta(weeks=1)).cumsum()
    longest = run_id.value_counts().idxmax()
    return frame[weeks.isin(unique[run_id == longest])]


def load_synthetic(datasets_dir: Path, workdir: Path) -> pd.DataFrame:
    output = regenerate_synthetic(datasets_dir, workdir)
    return synthetic_weekly_rows(pd.read_csv(output / "csv" / "productos.csv", encoding=CSV_ENCODING))


def load_uci(datasets_dir: Path) -> pd.DataFrame:
    columns = ["Invoice", "Quantity", "InvoiceDate", "Price", "Country"]
    years = [pd.read_csv(datasets_dir / name, usecols=columns, encoding=CSV_ENCODING) for name in UCI_FILES]
    for frame in years:
        frame["fecha"] = pd.to_datetime(frame["InvoiceDate"])
    first, second = years
    sales = pd.concat([first, second[second["fecha"] > first["fecha"].max()]])
    sales = sales[~sales["Invoice"].astype(str).str.startswith("C")]
    return aggregate_transactions(
        sales.rename(columns={"Country": "estilo_id", "Quantity": "cantidad", "Price": "precio"}).assign(
            tipo_id=UCI_TYPE_LABEL
        )
    )


def load_abc(datasets_dir: Path) -> pd.DataFrame:
    sales = pd.read_csv(
        datasets_dir / ABC_FILE, usecols=["Store", "ItemCategory", "Price", "Quantity", "Date"]
    )
    return aggregate_transactions(
        sales.rename(
            columns={
                "Store": "estilo_id",
                "ItemCategory": "tipo_id",
                "Price": "precio",
                "Quantity": "cantidad",
            }
        ).assign(fecha=lambda frame: pd.to_datetime(frame["Date"]))
    )


def load_hm(datasets_dir: Path) -> pd.DataFrame:
    folder = datasets_dir / HM_DIR
    articles = pd.read_parquet(
        folder / HM_ARTICLES, columns=["article_id", "index_group_name", "product_group_name"]
    ).astype({"article_id": str})
    parts = sorted(folder.glob(HM_TRANSACTIONS_GLOB))
    transactions = pd.concat(
        pd.read_parquet(part, columns=["t_dat", "article_id", "price"]) for part in parts
    )
    transactions = longest_contiguous_weeks(transactions.assign(fecha=pd.to_datetime(transactions["t_dat"])))
    sales = transactions.merge(articles, on="article_id", how="inner").rename(
        columns={"index_group_name": "estilo_id", "product_group_name": "tipo_id", "price": "precio"}
    )
    return aggregate_transactions(sales.assign(cantidad=1))
