import json

from pydantic import ValidationError

from app.assistant.catalog import CATALOG
from app.assistant.prompts import ANSWER_PARAMS, PLAN_PARAMS, answer_prompt, plan_prompt, plan_response_schema
from app.assistant.schemas import (
    MAX_SUPPORTING_QUERIES,
    MAX_TEXT_CHARS,
    AnswerRequest,
    PlanAccepted,
    PlanDraft,
    PlannedQuery,
    PlanRejected,
    PlanRequest,
)
from app.inference import InferenceProvider


def plan_query(request: PlanRequest, provider: InferenceProvider) -> PlanAccepted | PlanRejected:
    offered = [name for name in CATALOG if name in {option.nombre for option in request.consultas}]
    if not offered:
        return PlanRejected(motivo="fuera_de_catalogo")
    reply = provider.generate(plan_prompt(request, offered), PLAN_PARAMS, plan_response_schema(offered))
    try:
        draft = PlanDraft.model_validate(json.loads(reply))
    except (ValueError, ValidationError):
        return PlanRejected(motivo="plan_invalido")
    if draft.consulta not in offered:
        return PlanRejected(motivo="fuera_de_catalogo")
    main = validated_query(draft.model_dump(), offered)
    if main is None:
        return PlanRejected(motivo="plan_invalido")
    supporting = [validated_query(step, offered) for step in draft.adicionales]
    valid = [query for query in supporting if query is not None]
    return PlanAccepted(**main.model_dump(), adicionales=valid[:MAX_SUPPORTING_QUERIES])


def validated_query(step: object, offered: list[str]) -> PlannedQuery | None:
    """Una consulta fuera de catálogo o con parámetros inválidos se descarta (None)."""
    if not isinstance(step, dict) or step.get("consulta") not in offered:
        return None
    model = CATALOG[step["consulta"]]
    try:
        params = model.model_validate(own_params(model, step.get("parametros")))
    except ValidationError:
        return None
    return PlannedQuery(
        consulta=step["consulta"], parametros=params.model_dump(mode="json", exclude_none=True)
    )


CATALOG_FIELDS = {field for model in CATALOG.values() for field in model.model_fields}


def own_params(model: type, params: object) -> object:
    """El esquema del plan ofrece la unión de parámetros: se quitan los nulos y los de otras consultas.

    Una clave desconocida para todo el catálogo se conserva para que la validación rechace el plan."""
    if not isinstance(params, dict):
        return params
    return {
        key: value
        for key, value in params.items()
        if value is not None and (key in model.model_fields or key not in CATALOG_FIELDS)
    }


def answer_question(request: AnswerRequest, provider: InferenceProvider) -> str:
    return provider.generate(answer_prompt(request), ANSWER_PARAMS, None).strip()[:MAX_TEXT_CHARS]
