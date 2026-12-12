from datetime import date
from typing import Annotated, Literal, Self

from pydantic import BaseModel, ConfigDict, StringConstraints, model_validator

Identifier = Annotated[str, StringConstraints(pattern=r"^[\w\- ]{1,60}$")]
# Espejo de CUSTOMER_SEGMENTS y ORDER_STATES (database/src/lib/constants.js), que el Core API valida: con los
# valores cerrados en el esquema, el LLM no inventa «en riesgo» o «activa».
CustomerSegment = Literal["recurrente", "nuevo", "en_riesgo", "inactivo"]
OrderState = Literal["pendiente", "confirmado", "pagado", "entregado", "cancelado"]


class QueryParams(BaseModel):
    model_config = ConfigDict(extra="forbid")


class DateRange(QueryParams):
    desde: date | None = None
    hasta: date | None = None

    @model_validator(mode="after")
    def ordered_range(self) -> Self:
        if self.desde and self.hasta and self.desde > self.hasta:
            raise ValueError("desde debe ser anterior o igual a hasta")
        return self


class StyleTypeFilter(QueryParams):
    estilo: Identifier | None = None
    tipo: Identifier | None = None


class DemandParams(StyleTypeFilter):
    semana: date | None = None


class RankingParams(DateRange):
    dimension: Literal["estilo", "coleccion", "tipo"] = "estilo"


class FilteredRange(DateRange, StyleTypeFilter):
    pass


class SalesParams(FilteredRange):
    agrupar: Literal["dia", "semana", "mes"] | None = None


class CustomerSegmentParams(QueryParams):
    segmento: CustomerSegment | None = None


class OrderStatusParams(DateRange):
    estado: OrderState | None = None


class InventoryParams(StyleTypeFilter):
    coleccion: Identifier | None = None


CATALOG: dict[str, type[QueryParams]] = {
    "prediccion_demanda": DemandParams,
    "ganancia_periodo": FilteredRange,
    "sell_through": RankingParams,
    "dias_hasta_venta": RankingParams,
    "inventario_antiguedad": StyleTypeFilter,
    "mas_vendidos": RankingParams,
    "clientes_segmento": CustomerSegmentParams,
    "pedidos_estado": OrderStatusParams,
    "kpi_resumen": DateRange,
    "ventas_periodo": SalesParams,
    "inventario_estado": InventoryParams,
}

QueryName = Literal[tuple(CATALOG)]
