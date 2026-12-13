"""Corre el pipeline de /forecast sobre cada dataset y escribe el reporte de métricas fuera del repo.

Uso:
    DATASETS_DIR=<datasets> EXPERIMENTS_REPORT_DIR=<carpeta fuera del repo> \
    python -m experiments.run_experiments
"""

import json
import tempfile
import time
from collections.abc import Callable
from pathlib import Path

import pandas as pd

from app.config import ExperimentSettings
from app.forecast.constants import KEY_COLUMNS
from app.forecast.pipeline import build_forecast, rows_to_frame
from app.forecast.schemas import ForecastRequest
from experiments.datasets import load_abc, load_hm, load_synthetic, load_uci

REPO_ROOT = Path(__file__).resolve().parents[2]
REPORT_STEM = "forecast_experiments"
REPORT_HEADER = [
    "Dataset",
    "Filas",
    "Combinaciones",
    "Semanas",
    "Origen",
    "MAE modelo",
    "MAE promedio móvil",
    "Mejora %",
    "Segundos",
]


def ensure_outside_repo(path: Path) -> Path:
    resolved = path.resolve()
    if resolved.is_relative_to(REPO_ROOT):
        raise ValueError("EXPERIMENTS_REPORT_DIR debe quedar fuera del repositorio")
    return resolved


def write_report(report_dir: Path, stem: str, markdown: str, data: object) -> None:
    report_dir.mkdir(parents=True, exist_ok=True)
    (report_dir / f"{stem}.md").write_text(markdown, "utf-8")
    (report_dir / f"{stem}.json").write_text(json.dumps(data, ensure_ascii=False, indent=2), "utf-8")


def evaluate(name: str, rows: pd.DataFrame, settings: ExperimentSettings) -> dict:
    records = rows.astype(object).where(rows.notna(), None).to_dict("records")
    request = ForecastRequest(horizonte_semanas=settings.forecast_default_horizon_weeks, filas=records)
    started = time.perf_counter()
    frame = rows_to_frame([row.model_dump() for row in request.filas])
    result = build_forecast(frame, horizon_weeks=request.horizonte_semanas, min_weeks=settings.ml_min_semanas)
    seconds = time.perf_counter() - started
    improvement = None
    if result.mae_model is not None and result.mae_reference:
        improvement = round(100 * (1 - result.mae_model / result.mae_reference), 1)
    return {
        "dataset": name,
        "filas": len(rows),
        "combinaciones": len(rows.groupby(KEY_COLUMNS)),
        "semanas": result.weeks_used,
        "origen": result.origin,
        "mae_modelo": result.mae_model,
        "mae_referencia": result.mae_reference,
        "mejora_pct": improvement,
        "segundos": round(seconds, 2),
    }


def markdown_table(results: list[dict]) -> str:
    lines = ["| " + " | ".join(REPORT_HEADER) + " |", "|" + "---|" * len(REPORT_HEADER)]
    for result in results:
        cells = ["—" if value is None else str(value) for value in result.values()]
        lines.append("| " + " | ".join(cells) + " |")
    return "\n".join(lines) + "\n"


def loaders(settings: ExperimentSettings, workdir: Path) -> dict[str, Callable[[], pd.DataFrame]]:
    root = settings.datasets_dir
    return {
        "01 sintético VintagitoZZZ": lambda: load_synthetic(root, workdir),
        "02 UCI Online Retail II": lambda: load_uci(root),
        "09 ABC Clothing": lambda: load_abc(root),
        "03 H&M (tramo contiguo)": lambda: load_hm(root),
    }


def main() -> None:
    settings = ExperimentSettings()
    report_dir = ensure_outside_repo(settings.experiments_report_dir)
    with tempfile.TemporaryDirectory() as workdir:
        results = [
            evaluate(name, load(), settings) for name, load in loaders(settings, Path(workdir)).items()
        ]
    table = markdown_table(results)
    write_report(report_dir, REPORT_STEM, table, results)
    print(table)


if __name__ == "__main__":
    main()
