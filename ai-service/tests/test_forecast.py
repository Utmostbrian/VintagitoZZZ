from datetime import date

from app.forecast.pipeline import build_forecast, rows_to_frame
from tests.forecast_data import COMBOS, constant_sales, leaky_outcome_rows, make_rows, stock_driven_rows

MIN_WEEKS = 12


def forecast(rows, horizon=4, min_weeks=MIN_WEEKS):
    return build_forecast(rows_to_frame(rows), horizon_weeks=horizon, min_weeks=min_weeks)


def assert_ordered_ranges(result):
    for prediction in result.predictions:
        assert 0 <= prediction["minimo"] <= prediction["esperado"] <= prediction["maximo"]


def test_short_history_falls_back_to_moving_average():
    result = forecast(make_rows(MIN_WEEKS - 1, constant_sales))

    assert result.origin == "promedio_movil"
    assert result.weeks_used == MIN_WEEKS - 1
    assert result.mae_model is None
    assert {p["esperado"] for p in result.predictions} == {3.0}
    assert_ordered_ranges(result)


def test_predictions_cover_each_combo_and_week_after_history_with_ids_intact():
    result = forecast(make_rows(6, constant_sales), horizon=2)

    keys = {(p["estilo_id"], p["tipo_id"], p["semana"]) for p in result.predictions}
    assert keys == {(s, t, w) for s, t in COMBOS for w in ("2026-02-16", "2026-02-23")}


def test_model_that_does_not_beat_reference_is_not_used():
    result = forecast(make_rows(30, constant_sales))

    assert result.origin == "promedio_movil"
    assert result.mae_model is not None
    assert result.mae_model >= result.mae_reference


def test_model_is_used_when_it_beats_moving_average_with_enough_weeks():
    result = forecast(stock_driven_rows(40))

    assert result.origin == "modelo"
    assert result.mae_model < result.mae_reference
    assert len(result.predictions) == len(COMBOS) * 4
    assert_ordered_ranges(result)


def test_missing_weeks_are_filled_with_zero_sales():
    rows = [row for row in make_rows(20, constant_sales) if row["semana"] not in {"2026-02-02", "2026-02-09"}]

    result = forecast(rows)

    assert result.weeks_used == 20


def test_history_without_sales_does_not_fail():
    result = forecast(make_rows(20, lambda *_: 0))

    assert result.origin == "promedio_movil"
    assert {p["esperado"] for p in result.predictions} == {0.0}


def test_future_weeks_are_mondays():
    result = forecast(make_rows(3, constant_sales), horizon=3)
    assert all(date.fromisoformat(p["semana"]).weekday() == 0 for p in result.predictions)


def test_optional_columns_entirely_missing_do_not_break_the_model():
    rows = [
        {**row, "precio_mediano": None, "dias_hasta_venta_mediana": None} for row in stock_driven_rows(40)
    ]

    result = build_forecast(rows_to_frame(rows), horizon_weeks=2, min_weeks=12)

    assert result.mae_model is not None
    assert len(result.predictions) == 2 * len(COMBOS)


def test_same_week_outcomes_do_not_leak_into_the_model():
    result = build_forecast(rows_to_frame(leaky_outcome_rows(60)), horizon_weeks=1, min_weeks=12)

    assert result.mae_model > 0.25
