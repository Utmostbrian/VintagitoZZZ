import json

from pydantic import ValidationError

from app.assistant.catalog import CATALOG
from app.assistant.prompts import ANSWER_PARAMS, PLAN_PARAMS, answer_prompt, plan_prompt, plan_response_schema
from app.assistant.schemas import (
    MAX_TEXT_CHARS,
    AnswerRequest,
    PlanAccepted,
    PlanDraft,
    PlanRejected,
    PlanRequest,
)
from app.inference import InferenceProvider


def plan_query(request: PlanRequest, provider: InferenceProvider) -> PlanAccepted | PlanRejected:
    offered = [name for name in CATALOG if name in {option.nombre for option in request.consultas}]
    if not offered:
        return PlanRejected(motivo="fuera_de_catalogo")
    reply = provider.generate(
        plan_prompt(request.pregunta, offered), PLAN_PARAMS, plan_response_schema(offered)
    )
    try:
        draft = PlanDraft.model_validate(json.loads(reply))
    except (ValueError, ValidationError):
        return PlanRejected(motivo="plan_invalido")
    if draft.consulta not in offered:
        return PlanRejected(motivo="fuera_de_catalogo")
    try:
        params = CATALOG[draft.consulta].model_validate(draft.parametros)
    except ValidationError:
        return PlanRejected(motivo="plan_invalido")
    return PlanAccepted(consulta=draft.consulta, parametros=params.model_dump(mode="json", exclude_none=True))


def answer_question(request: AnswerRequest, provider: InferenceProvider) -> str:
    period = request.periodo.model_dump(mode="json") if request.periodo else None
    prompt = answer_prompt(request.pregunta, request.consulta, period, request.datos)
    return provider.generate(prompt, ANSWER_PARAMS, None).strip()[:MAX_TEXT_CHARS]
