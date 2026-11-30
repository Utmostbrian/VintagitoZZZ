import hmac

from fastapi import Request, status
from fastapi.responses import JSONResponse

HEALTH_PATH = "/health"
INTERNAL_AUTH_HEADER = "X-Internal-Token"


async def require_internal_token(request: Request, call_next):
    """Middleware y no dependencia de ruta: FastAPI parsea el cuerpo antes de resolver las dependencias."""
    if request.url.path == HEALTH_PATH or has_internal_token(request):
        return await call_next(request)
    return JSONResponse({"detail": "Token interno inválido"}, status.HTTP_401_UNAUTHORIZED)


def has_internal_token(request: Request) -> bool:
    expected = request.app.state.settings.ai_service_token.get_secret_value()
    provided = request.headers.get(INTERNAL_AUTH_HEADER, "")
    return hmac.compare_digest(provided.encode(), expected.encode())
