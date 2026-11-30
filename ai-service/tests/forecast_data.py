from datetime import date, timedelta

import numpy as np

FIRST_MONDAY = date(2026, 1, 5)
COMBOS = [("estilo-a", "tipo-x"), ("estilo-a", "tipo-y"), ("estilo-b", "tipo-x")]


def make_rows(weeks: int, sales_for, combos=COMBOS, stock_for=None) -> list[dict]:
    rows = []
    for week_index in range(weeks):
        monday = FIRST_MONDAY + timedelta(weeks=week_index)
        for combo_index, (style, garment_type) in enumerate(combos):
            stock = stock_for(week_index, combo_index) if stock_for else 10
            rows.append(
                {
                    "semana": monday.isoformat(),
                    "estilo_id": style,
                    "tipo_id": garment_type,
                    "vendidas": sales_for(week_index, combo_index, stock),
                    "disponibles_inicio": stock,
                    "publicadas": 2,
                    "precio_mediano": 120.0,
                    "dias_hasta_venta_mediana": 7.0,
                    "mes": monday.month,
                }
            )
    return rows


def constant_sales(_week, _combo, _stock):
    return 3


def stock_driven_rows(weeks: int) -> list[dict]:
    """Ventas iguales al stock disponible, que cambia sin patrón temporal: el promedio móvil no lo sigue."""
    stock = np.random.default_rng(2026).integers(0, 30, size=(weeks, len(COMBOS)))
    return make_rows(
        weeks,
        lambda _week, _combo, current: current,
        stock_for=lambda week, combo: int(stock[week, combo]),
    )


def leaky_outcome_rows(weeks: int) -> list[dict]:
    """Ventas al azar con días hasta la venta presentes solo en las semanas con venta (un dato del cierre)."""
    sales = np.random.default_rng(2026).integers(0, 2, size=(weeks, len(COMBOS)))
    rows = make_rows(weeks, lambda week, combo, _stock: int(sales[week, combo]))
    for row in rows:
        row["dias_hasta_venta_mediana"] = 7.0 if row["vendidas"] else None
    return rows
