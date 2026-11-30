import logging
import uuid
from typing import Annotated

from fastapi import Depends, FastAPI, HTTPException, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.assistant.schemas import AnswerRequest, AnswerResponse, PlanAccepted, PlanRejected, PlanRequest
from app.assistant.service import answer_question, plan_query
from app.config import PROVIDER_NAMES, Settings, get_settings
from app.forecast.pipeline import build_forecast, rows_to_frame
from app.forecast.schemas import ForecastRequest, ForecastResponse
from app.inference import InferenceProvider, ProvidersUnavailableError, build_provider
from app.security import HEALTH_PATH, require_internal_token
from app.service_logging import LOGGER_NAME, configure_logging, current_request_id

REQUEST_ID_HEADER = "X-Request-Id"
logger = logging.getLogger(LOGGER_NAME)


def create_app(settings: Settings | None = None, provider: InferenceProvider | None = None) -> FastAPI:
    settings = settings or get_settings()
    configure_logging(settings.log_level)
    app = FastAPI(title="VintagitoZZZ ai-service", docs_url=None, redoc_url=None, openapi_url=None)
    app.state.settings = settings
    app.state.provider = provider or build_provider(settings)
    # Starlette ejecuta primero el último middleware agregado: el token queda dentro de CORS (el preflight
    # no lleva cabeceras propias) y del request_id (los 401 también se registran).
    app.middleware("http")(require_internal_token)
    if settings.cors_origins:
        app.add_middleware(CORSMiddleware, allow_origins=settings.cors_origins, allow_methods=["GET", "POST"])
    app.middleware("http")(propagate_request_id)
    app.add_exception_handler(ProvidersUnavailableError, providers_unavailable)
    app.get(HEALTH_PATH)(health)
    app.post("/forecast")(forecast)
    app.post("/assistant/plan")(plan)
    app.post("/assistant/answer")(answer)
    return app


async def propagate_request_id(request: Request, call_next):
    request_id = request.headers.get(REQUEST_ID_HEADER) or uuid.uuid4().hex
    context_token = current_request_id.set(request_id)
    try:
        response = await call_next(request)
        response.headers[REQUEST_ID_HEADER] = request_id
        logger.info("solicitud", extra={"ruta": request.url.path, "estado": response.status_code})
        return response
    finally:
        current_request_id.reset(context_token)


async def providers_unavailable(_request: Request, _error: ProvidersUnavailableError) -> JSONResponse:
    return JSONResponse({"detail": "Ningún proveedor de IA respondió"}, status.HTTP_503_SERVICE_UNAVAILABLE)


def settings_of(request: Request) -> Settings:
    return request.app.state.settings


def provider_of(request: Request) -> InferenceProvider:
    return request.app.state.provider


SettingsDep = Annotated[Settings, Depends(settings_of)]
ProviderDep = Annotated[InferenceProvider, Depends(provider_of)]


def health(settings: SettingsDep) -> dict:
    providers = {name: settings.is_provider_configured(name) for name in PROVIDER_NAMES}
    return {"estado": "ok", "version": settings.service_version, "proveedores": providers}


def forecast(body: ForecastRequest, settings: SettingsDep) -> ForecastResponse:
    horizon = body.horizonte_semanas or settings.forecast_default_horizon_weeks
    if horizon > settings.forecast_max_horizon_weeks or len(body.filas) > settings.forecast_max_rows:
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_CONTENT, "horizonte o cantidad de filas fuera de límite"
        )
    frame = rows_to_frame([row.model_dump() for row in body.filas])
    result = build_forecast(frame, horizon_weeks=horizon, min_weeks=settings.ml_min_semanas)
    return ForecastResponse(
        origen=result.origin,
        semanas_usadas=result.weeks_used,
        mae_modelo=result.mae_model,
        mae_referencia=result.mae_reference,
        predicciones=result.predictions,
    )


def plan(body: PlanRequest, provider: ProviderDep) -> PlanAccepted | PlanRejected:
    return plan_query(body, provider)


def answer(body: AnswerRequest, provider: ProviderDep) -> AnswerResponse:
    return AnswerResponse(texto=answer_question(body, provider))
