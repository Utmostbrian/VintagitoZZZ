from datetime import date
from typing import Annotated, Literal, Self

from pydantic import BaseModel, ConfigDict, StringConstraints, model_validator

Identifier = Annotated[str, StringConstraints(pattern=r"^[\w\- ]{1,60}$")]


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


class SalesParams(DateRange):
    agrupar: Literal["dia", "semana", "mes"] | None = None


class CustomerSegmentParams(QueryParams):
    segmento: Identifier | None = None


class OrderStatusParams(DateRange):
    estado: Identifier | None = None


class InventoryParams(StyleTypeFilter):
    coleccion: Identifier | None = None


CATALOG: dict[str, type[QueryParams]] = {
    "prediccion_demanda": DemandParams,
    "ganancia_periodo": DateRange,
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
