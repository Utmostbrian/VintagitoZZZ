import json
from typing import Annotated, Any, Literal

from pydantic import BaseModel, ConfigDict, Field, StringConstraints, field_validator

from app.assistant.catalog import DateRange, QueryName

MAX_TEXT_CHARS = 2000
MAX_DATA_CHARS = 20_000

Question = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=MAX_TEXT_CHARS)]
RejectionReason = Literal["fuera_de_catalogo", "plan_invalido"]


class QueryOption(BaseModel):
    nombre: str = Field(max_length=60)
    parametros: list[str] | dict = Field(default_factory=list)


class PlanRequest(BaseModel):
    pregunta: Question
    consultas: list[QueryOption] = Field(min_length=1, max_length=50)


class PlanDraft(BaseModel):
    """Lo que devuelve el LLM antes de validarlo contra el catálogo."""

    model_config = ConfigDict(extra="ignore")

    consulta: str | None
    parametros: dict[str, Any] = Field(default_factory=dict)


class PlanAccepted(BaseModel):
    consulta: QueryName
    parametros: dict[str, Any]


class PlanRejected(BaseModel):
    consulta: None = None
    motivo: RejectionReason


class AnswerRequest(BaseModel):
    pregunta: Question
    consulta: QueryName
    periodo: DateRange | None = None
    datos: Any

    @field_validator("datos")
    @classmethod
    def bounded_data(cls, value: Any) -> Any:
        if len(json.dumps(value, ensure_ascii=False, default=str)) > MAX_DATA_CHARS:
            raise ValueError(f"datos supera {MAX_DATA_CHARS} caracteres")
        return value


class AnswerResponse(BaseModel):
    texto: str
