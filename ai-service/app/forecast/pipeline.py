from dataclasses import dataclass

import numpy as np
import pandas as pd
from sklearn.ensemble import HistGradientBoostingRegressor
from sklearn.model_selection import TimeSeriesSplit

from app.forecast.constants import (
    CV_SPLITS,
    DECIMALS,
    EXOGENOUS_COLUMNS,
    FEATURES,
    KEY_COLUMNS,
    LAG_COLUMNS,
    LAG_WEEKS,
    PREVIOUS_WEEK_COLUMNS,
    QUANTILE_HIGH,
    QUANTILE_LOW,
    RANDOM_STATE,
    TARGET,
)

ONE_WEEK = pd.Timedelta(weeks=1)
REFERENCE = "referencia"
MODEL_LOSSES = {
    "esperado": {"loss": "poisson"},
    "minimo": {"loss": "quantile", "quantile": QUANTILE_LOW},
    "maximo": {"loss": "quantile", "quantile": QUANTILE_HIGH},
}


@dataclass(frozen=True)
class ForecastResult:
    origin: str
    weeks_used: int
    mae_model: float | None
    mae_reference: float | None
    predictions: list[dict]


def rows_to_frame(rows: list[dict]) -> pd.DataFrame:
    frame = pd.DataFrame(rows)
    frame["semana"] = pd.to_datetime(frame["semana"])
    return frame


def build_forecast(history: pd.DataFrame, horizon_weeks: int, min_weeks: int) -> ForecastResult:
    grid = add_lags(complete_weekly_grid(history))
    weeks_used = grid["semana"].nunique()
    scores = cross_validated_mae(grid) if weeks_used >= min_weeks else None
    mae_model, mae_reference = scores or (None, reference_mae(grid))
    if mae_model is not None and mae_model < mae_reference:
        origin, predictions = "modelo", model_predictions(grid, horizon_weeks)
    else:
        origin, predictions = "promedio_movil", moving_average_predictions(grid, horizon_weeks)
    return ForecastResult(origin, weeks_used, rounded(mae_model), rounded(mae_reference), predictions)


def complete_weekly_grid(history: pd.DataFrame) -> pd.DataFrame:
    """Una fila por semana × estilo × tipo: las semanas sin ventas llegan como ceros explícitos."""
    columns = [*KEY_COLUMNS, "semana", TARGET, *EXOGENOUS_COLUMNS]
    weeks = pd.date_range(history["semana"].min(), history["semana"].max(), freq=ONE_WEEK)
    combos = history[KEY_COLUMNS].drop_duplicates()
    grid = combos.merge(pd.DataFrame({"semana": weeks}), how="cross")
    grid = grid.merge(history[columns], on=[*KEY_COLUMNS, "semana"], how="left")
    grid = grid.sort_values([*KEY_COLUMNS, "semana"], ignore_index=True)
    grid[[TARGET, "publicadas"]] = grid[[TARGET, "publicadas"]].fillna(0)
    grid["disponibles_inicio"] = grid.groupby(KEY_COLUMNS)["disponibles_inicio"].ffill().fillna(0)
    grid[EXOGENOUS_COLUMNS] = grid[EXOGENOUS_COLUMNS].astype(float)
    grid["mes"] = grid["semana"].dt.month
    return grid.astype(dict.fromkeys(KEY_COLUMNS, "category"))


def add_lags(grid: pd.DataFrame) -> pd.DataFrame:
    """Rezagos de ventas; lo que solo se conoce al cerrar la semana entra con el valor de la semana previa."""
    by_combo = grid.groupby(KEY_COLUMNS, observed=True)
    for lag, column in enumerate(LAG_COLUMNS, start=1):
        grid[column] = by_combo[TARGET].shift(lag)
    for column, previous in PREVIOUS_WEEK_COLUMNS.items():
        grid[previous] = by_combo[column].shift(1)
    grid[REFERENCE] = grid[LAG_COLUMNS].mean(axis=1)
    return grid


def rows_with_lags(grid: pd.DataFrame) -> pd.DataFrame:
    return grid.dropna(subset=LAG_COLUMNS)


def reference_mae(grid: pd.DataFrame) -> float | None:
    complete = rows_with_lags(grid)
    if complete.empty:
        return None
    return float((complete[REFERENCE] - complete[TARGET]).abs().mean())


def cross_validated_mae(grid: pd.DataFrame) -> tuple[float, float] | None:
    """MAE del modelo y del promedio móvil en las mismas semanas de prueba, posteriores al entrenamiento."""
    complete = rows_with_lags(grid)
    weeks = np.sort(complete["semana"].unique())
    if len(weeks) <= CV_SPLITS:
        return None
    model_errors, reference_errors = [], []
    for train_index, test_index in TimeSeriesSplit(n_splits=CV_SPLITS).split(weeks):
        train = complete[complete["semana"].isin(weeks[train_index])]
        test = complete[complete["semana"].isin(weeks[test_index])]
        if train[TARGET].sum() == 0:
            return None
        features = usable_features(train)
        model = make_model(MODEL_LOSSES["esperado"]).fit(train[features], train[TARGET])
        model_errors.append((model.predict(test[features]) - test[TARGET]).abs())
        reference_errors.append((test[REFERENCE] - test[TARGET]).abs())
    return float(pd.concat(model_errors).mean()), float(pd.concat(reference_errors).mean())


def usable_features(train: pd.DataFrame) -> list[str]:
    """Descarta columnas sin ningún valor: el binning del modelo falla con una columna enteramente nula."""
    return [column for column in FEATURES if train[column].notna().any()]


def make_model(loss: dict) -> HistGradientBoostingRegressor:
    return HistGradientBoostingRegressor(categorical_features="from_dtype", random_state=RANDOM_STATE, **loss)


def latest_state(grid: pd.DataFrame) -> tuple[pd.DataFrame, np.ndarray]:
    """Última fila de cada combinación y sus ventas recientes (de la más antigua a la más nueva)."""
    by_combo = grid.groupby(KEY_COLUMNS, observed=True)
    latest = by_combo.tail(1).reset_index(drop=True)
    recent = by_combo[TARGET].tail(LAG_WEEKS).to_numpy(dtype=float).reshape(len(latest), -1)
    return latest, recent


def model_predictions(grid: pd.DataFrame, horizon_weeks: int) -> list[dict]:
    complete = rows_with_lags(grid)
    features = usable_features(complete)
    models = {
        name: make_model(loss).fit(complete[features], complete[TARGET])
        for name, loss in MODEL_LOSSES.items()
    }
    latest, recent = latest_state(grid)
    last_close = {previous: latest[column] for column, previous in PREVIOUS_WEEK_COLUMNS.items()}
    predictions = []
    for week in future_weeks(grid, horizon_weeks):
        lags = {column: recent[:, -lag] for lag, column in enumerate(LAG_COLUMNS, start=1)}
        step = latest.assign(semana=week, mes=week.month, **lags, **last_close)[features]
        estimates = {name: model.predict(step) for name, model in models.items()}
        predictions += format_predictions(latest, week, **estimates)
        recent = np.column_stack([recent[:, 1:], estimates["esperado"]])
    return predictions


def moving_average_predictions(grid: pd.DataFrame, horizon_weeks: int) -> list[dict]:
    latest, recent = latest_state(grid)
    estimates = {
        "esperado": recent.mean(axis=1),
        "minimo": np.quantile(recent, QUANTILE_LOW, axis=1),
        "maximo": np.quantile(recent, QUANTILE_HIGH, axis=1),
    }
    return [
        row
        for week in future_weeks(grid, horizon_weeks)
        for row in format_predictions(latest, week, **estimates)
    ]


def future_weeks(grid: pd.DataFrame, horizon_weeks: int) -> list[pd.Timestamp]:
    last_week = grid["semana"].max()
    return [last_week + step * ONE_WEEK for step in range(1, horizon_weeks + 1)]


def format_predictions(
    latest: pd.DataFrame, week: pd.Timestamp, esperado: np.ndarray, minimo: np.ndarray, maximo: np.ndarray
) -> list[dict]:
    expected = np.clip(esperado, 0, None)
    low = np.minimum(np.clip(minimo, 0, None), expected)
    high = np.maximum(maximo, expected)
    return [
        {
            "estilo_id": str(style),
            "tipo_id": str(garment_type),
            "semana": week.date().isoformat(),
            "esperado": rounded(value),
            "minimo": rounded(lower),
            "maximo": rounded(upper),
        }
        for style, garment_type, value, lower, upper in zip(
            latest["estilo_id"], latest["tipo_id"], expected, low, high, strict=True
        )
    ]


def rounded(value: float | None) -> float | None:
    return None if value is None else round(float(value), DECIMALS)
