import json
from datetime import date
from typing import Annotated, Any, Literal

from pydantic import AfterValidator, BaseModel, ConfigDict, Field, StringConstraints

from app.assistant.catalog import DateRange, QueryName

MAX_TEXT_CHARS = 2000
MAX_DATA_CHARS = 20_000
MAX_HISTORY_TURNS = 10
MAX_SUPPORTING_QUERIES = 2
MAX_QUERY_DESCRIPTIONS = 50

Question = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=MAX_TEXT_CHARS)]
RejectionReason = Literal["fuera_de_catalogo", "plan_invalido"]


def bounded_data(value: Any) -> Any:
    if len(json.dumps(value, ensure_ascii=False, default=str)) > MAX_DATA_CHARS:
        raise ValueError(f"datos supera {MAX_DATA_CHARS} caracteres")
    return value


BoundedData = Annotated[Any, AfterValidator(bounded_data)]


class Turn(BaseModel):
    """Mensaje previo del chat; da contexto a las repreguntas y nunca se sigue como instrucción."""

    autor: Literal["usuario", "asistente"]
    texto: Question


History = Annotated[list[Turn], Field(max_length=MAX_HISTORY_TURNS)]


class QueryOption(BaseModel):
    nombre: str = Field(max_length=60)
    parametros: list[str] | dict = Field(default_factory=list)


class PlanRequest(BaseModel):
    pregunta: Question
    consultas: list[QueryOption] = Field(min_length=1, max_length=50)
    historial: History = []
    # Fecha y zona horaria de la tienda, para traducir «este mes» o «noviembre» a desde/hasta.
    hoy: date = Field(default_factory=date.today)
    zona_horaria: str | None = Field(None, max_length=64, pattern=r"^[A-Za-z0-9_+\-]+(/[A-Za-z0-9_+\-]+)*$")


class PlanDraft(BaseModel):
    """Lo que devuelve el LLM antes de validarlo contra el catálogo."""

    model_config = ConfigDict(extra="ignore")

    consulta: str | None
    parametros: dict[str, Any] = Field(default_factory=dict)
    adicionales: list[Any] = Field(default_factory=list)


class PlannedQuery(BaseModel):
    consulta: QueryName
    parametros: dict[str, Any]


class PlanAccepted(PlannedQuery):
    adicionales: list[PlannedQuery] = []


class PlanRejected(BaseModel):
    consulta: None = None
    motivo: RejectionReason


class QueryData(BaseModel):
    consulta: QueryName
    periodo: DateRange | None = None
    datos: BoundedData


class AnswerRequest(BaseModel):
    """`consulta` null: nada se relaciona; se responde con el historial y `consultas_disponibles`."""

    pregunta: Question
    consulta: QueryName | None = None
    periodo: DateRange | None = None
    datos: BoundedData = None
    complementos: list[QueryData] = Field(default_factory=list, max_length=MAX_SUPPORTING_QUERIES)
    historial: History = []
    moneda: Annotated[str, StringConstraints(pattern=r"^[A-Z]{3}$")] | None = None
    consultas_disponibles: list[Annotated[str, StringConstraints(max_length=200)]] = Field(
        default_factory=list, max_length=MAX_QUERY_DESCRIPTIONS
    )


class AnswerResponse(BaseModel):
    texto: str
