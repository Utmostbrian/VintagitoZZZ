import json

import pandas as pd
import pytest

from experiments.datasets import aggregate_transactions, longest_contiguous_weeks, synthetic_weekly_rows
from experiments.run_experiments import REPO_ROOT, ensure_outside_repo, markdown_table, write_report


def products(*rows):
    columns = ["estilo_principal", "tipo", "precio", "fecha_publicacion", "fecha_venta"]
    return pd.DataFrame(rows, columns=columns)


def test_synthetic_rows_track_offer_sales_and_days_per_week():
    frame = products(
        ("Grunge", "Jeans", 100, "2026-01-05T10:00:00Z", "2026-01-14T10:00:00Z"),
        ("Grunge", "Jeans", 200, "2026-01-06T10:00:00Z", None),
    )

    rows = synthetic_weekly_rows(frame).set_index("semana")

    assert list(rows.index) == ["2026-01-05", "2026-01-12"]
    first, second = rows.loc["2026-01-05"], rows.loc["2026-01-12"]
    assert (first.publicadas, first.disponibles_inicio, first.vendidas) == (2, 0, 0)
    assert (second.publicadas, second.disponibles_inicio, second.vendidas) == (0, 2, 1)
    assert second.dias_hasta_venta_mediana == 9
    assert first.precio_mediano == 150
    assert second.mes == 1


def test_transactions_are_summed_per_monday_and_edge_weeks_dropped():
    sales = pd.DataFrame(
        {
            "fecha": pd.to_datetime(
                ["2026-01-01", "2026-01-05", "2026-01-07", "2026-01-12", "2026-01-19", "2026-01-26"]
            ),
            "estilo_id": ["A"] * 6,
            "tipo_id": ["X"] * 6,
            "cantidad": [1, 2, 3, 4, 5, 6],
            "precio": [10.0, 10.0, 30.0, 10.0, 10.0, 10.0],
        }
    )

    rows = aggregate_transactions(sales)

    assert list(rows["semana"]) == ["2026-01-05", "2026-01-12", "2026-01-19"]
    assert list(rows["vendidas"]) == [5, 4, 5]
    assert rows["precio_mediano"].iloc[0] == 20.0


def test_transactions_ignore_returns_and_free_items():
    sales = pd.DataFrame(
        {
            "fecha": pd.to_datetime(
                ["2026-01-05", "2026-01-12", "2026-01-12", "2026-01-13", "2026-01-19", "2026-01-26"]
            ),
            "estilo_id": ["A"] * 6,
            "tipo_id": ["X"] * 6,
            "cantidad": [1, 2, -2, 5, 1, 1],
            "precio": [10.0, 10.0, 10.0, 0.0, 10.0, 10.0],
        }
    )

    assert list(aggregate_transactions(sales)["vendidas"]) == [2, 1]


def test_longest_contiguous_weeks_keeps_largest_run():
    weeks = pd.to_datetime(["2026-01-05", "2026-01-12", "2026-02-02", "2026-02-09", "2026-02-16"])
    frame = pd.DataFrame({"fecha": weeks, "valor": range(5)})

    kept = longest_contiguous_weeks(frame)

    assert list(kept["valor"]) == [2, 3, 4]


def test_report_dir_inside_repo_is_rejected():
    with pytest.raises(ValueError, match="fuera del repositorio"):
        ensure_outside_repo(REPO_ROOT / "reporte")


def test_report_table_has_one_row_per_dataset():
    result = {"dataset": "x", "filas": 1, "combinaciones": 1, "semanas": 1, "origen": "promedio_movil"}
    result |= {"mae_modelo": None, "mae_referencia": 1.0, "mejora_pct": None, "segundos": 0.1}

    table = markdown_table([result, result])

    assert table.count("\n") == 4
    assert "| x | 1 | 1 | 1 | promedio_movil | — | 1.0 | — | 0.1 |" in table


def test_write_report_creates_the_dir_and_writes_markdown_and_json(tmp_path):
    report_dir = tmp_path / "reporte"

    write_report(report_dir, "informe", "| a |\n", [{"dataset": "señal"}])

    assert (report_dir / "informe.md").read_text("utf-8") == "| a |\n"
    assert json.loads((report_dir / "informe.json").read_text("utf-8")) == [{"dataset": "señal"}]
    assert "señal" in (report_dir / "informe.json").read_text("utf-8")
