from datetime import date
from typing import Literal, Self

from pydantic import BaseModel, Field, field_validator, model_validator

from app.forecast.constants import KEY_COLUMNS

MONDAY = 0


class ForecastRow(BaseModel):
    semana: date
    estilo_id: str = Field(min_length=1, max_length=64)
    tipo_id: str = Field(min_length=1, max_length=64)
    vendidas: int = Field(ge=0)
    disponibles_inicio: int = Field(ge=0)
    publicadas: int = Field(ge=0)
    precio_mediano: float | None = Field(None, ge=0)
    dias_hasta_venta_mediana: float | None = Field(None, ge=0)
    mes: int = Field(ge=1, le=12)

    @field_validator("semana")
    @classmethod
    def week_starts_on_monday(cls, value: date) -> date:
        if value.weekday() != MONDAY:
            raise ValueError("semana debe ser un lunes")
        return value


class ForecastRequest(BaseModel):
    horizonte_semanas: int | None = Field(None, ge=1)
    filas: list[ForecastRow] = Field(min_length=1)

    @model_validator(mode="after")
    def unique_rows(self) -> Self:
        keys = [(row.semana, *(getattr(row, column) for column in KEY_COLUMNS)) for row in self.filas]
        if len(keys) != len(set(keys)):
            raise ValueError("hay filas repetidas para la misma semana, estilo y tipo")
        return self


class Prediction(BaseModel):
    estilo_id: str
    tipo_id: str
    semana: date
    esperado: float
    minimo: float
    maximo: float


class ForecastResponse(BaseModel):
    origen: Literal["modelo", "promedio_movil"]
    semanas_usadas: int
    mae_modelo: float | None
    mae_referencia: float | None
    predicciones: list[Prediction]
