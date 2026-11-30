"""Regenera el dataset sintético en un directorio temporal y escribe los fixtures pequeños de tests/fixtures.

Uso: DATASETS_DIR=<carpeta de datasets> python -m experiments.build_fixtures
"""

import json
import tempfile
from pathlib import Path

import pandas as pd

from app.config import ExperimentSettings
from experiments.datasets import CSV_ENCODING, regenerate_synthetic, synthetic_weekly_rows

FIXTURES_DIR = Path(__file__).resolve().parents[1] / "tests" / "fixtures"
WEEKLY_FIXTURE = FIXTURES_DIR / "synthetic_weekly.csv"
EVALUATION_FIXTURE = FIXTURES_DIR / "assistant_evaluation.json"
AVAILABILITY_QUERY = "inventario_estado"


def assert_matches_weekly_sales(rows: pd.DataFrame, weekly_sales: pd.DataFrame) -> None:
    """Las ventas derivadas de productos.csv deben coincidir con ventas_semanales_estilo_tipo.csv."""
    derived = rows[rows["vendidas"] > 0].set_index(["semana", "estilo_id", "tipo_id"])["vendidas"]
    published = weekly_sales.set_index(["semana", "estilo", "tipo"])["unidades"]
    published.index.names = derived.index.names
    pd.testing.assert_series_equal(derived.sort_index(), published.sort_index(), check_names=False)


def expected_plan(question: dict, products_by_sku: pd.DataFrame) -> dict:
    if question["tipo"] != "disponibilidad":
        return {"consulta": None}
    product = products_by_sku.loc[question["skus_validos"][0]]
    params = {"estilo": product["estilo_principal"], "tipo": product["tipo"]}
    return {"consulta": AVAILABILITY_QUERY, "parametros": params}


def build_evaluation(evaluation: dict, products: pd.DataFrame) -> dict:
    products_by_sku = products.set_index("sku")
    questions = [
        {**question, "consulta_esperada": expected_plan(question, products_by_sku)}
        for question in evaluation["preguntas"]
    ]
    return {**evaluation, "preguntas": questions}


def main() -> None:
    settings = ExperimentSettings()
    with tempfile.TemporaryDirectory() as workdir:
        output = regenerate_synthetic(settings.datasets_dir, Path(workdir))
        products = pd.read_csv(output / "csv" / "productos.csv", encoding=CSV_ENCODING)
        weekly_sales = pd.read_csv(output / "csv" / "ventas_semanales_estilo_tipo.csv", encoding=CSV_ENCODING)
        evaluation = json.loads((output / "asistente" / "evaluacion_asistente.json").read_text("utf-8"))
    rows = synthetic_weekly_rows(products)
    assert_matches_weekly_sales(rows, weekly_sales)
    FIXTURES_DIR.mkdir(parents=True, exist_ok=True)
    rows.to_csv(WEEKLY_FIXTURE, index=False)
    EVALUATION_FIXTURE.write_text(
        json.dumps(build_evaluation(evaluation, products), ensure_ascii=False, indent=2) + "\n", "utf-8"
    )


if __name__ == "__main__":
    main()
