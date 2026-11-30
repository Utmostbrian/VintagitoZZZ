import json
from pathlib import Path

import pandas as pd
import pytest

from tests.conftest import AUTH
from tests.forecast_data import constant_sales, make_rows

FIXTURE = Path(__file__).parent / "fixtures" / "synthetic_weekly.csv"


def iso_rows(weeks: int) -> list[dict]:
    return make_rows(weeks, constant_sales)


def test_synthetic_fixture_origin_follows_mae_rule(client):
    rows = pd.read_csv(FIXTURE)
    filas = json.loads(rows.to_json(orient="records"))

    response = client.post("/forecast", json={"horizonte_semanas": 4, "filas": filas}, headers=AUTH)

    body = response.json()
    model_wins = body["mae_modelo"] is not None and body["mae_modelo"] < body["mae_referencia"]
    assert response.status_code == 200
    assert body["semanas_usadas"] >= 52
    assert body["origen"] == ("modelo" if model_wins else "promedio_movil")
    assert len(body["predicciones"]) == 4 * len(rows.groupby(["estilo_id", "tipo_id"]))


def test_missing_horizon_uses_configured_default(client, settings):
    response = client.post("/forecast", json={"filas": iso_rows(6)}, headers=AUTH)

    weeks = {prediction["semana"] for prediction in response.json()["predicciones"]}
    assert len(weeks) == settings.forecast_default_horizon_weeks


@pytest.mark.parametrize(
    "mutate",
    [
        lambda body: body.update(horizonte_semanas=13),
        lambda body: body["filas"].append(dict(body["filas"][0])),
        lambda body: body["filas"][0].update(semana="2026-01-06"),
        lambda body: body["filas"][0].update(vendidas=-1),
    ],
    ids=["horizon-over-max", "duplicate-row", "not-monday", "negative-sales"],
)
def test_forecast_rejects_out_of_contract_bodies(client, mutate):
    body = {"horizonte_semanas": 2, "filas": iso_rows(6)}
    mutate(body)
    assert client.post("/forecast", json=body, headers=AUTH).status_code == 422
