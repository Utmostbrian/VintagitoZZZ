LAG_WEEKS = 4
QUANTILE_LOW = 0.1
QUANTILE_HIGH = 0.9
CV_SPLITS = 3
RANDOM_STATE = 2026
DECIMALS = 2

KEY_COLUMNS = ["estilo_id", "tipo_id"]
TARGET = "vendidas"
LAG_COLUMNS = [f"ventas_rezago_{lag}" for lag in range(1, LAG_WEEKS + 1)]
WEEK_START_COLUMNS = ["disponibles_inicio", "publicadas"]
WEEK_CLOSE_COLUMNS = ["precio_mediano", "dias_hasta_venta_mediana"]
EXOGENOUS_COLUMNS = [*WEEK_START_COLUMNS, *WEEK_CLOSE_COLUMNS]
PREVIOUS_WEEK_COLUMNS = {column: f"{column}_semana_previa" for column in WEEK_CLOSE_COLUMNS}
FEATURES = [*LAG_COLUMNS, *WEEK_START_COLUMNS, *PREVIOUS_WEEK_COLUMNS.values(), "mes", *KEY_COLUMNS]
