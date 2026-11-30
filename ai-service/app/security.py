import hmac
from typing import Annotated

from fastapi import Header, HTTPException, Request, status


def require_internal_token(
    request: Request,
    x_internal_token: Annotated[str | None, Header()] = None,
) -> None:
    expected = request.app.state.settings.ai_service_token.get_secret_value()
    provided = x_internal_token or ""
    if not hmac.compare_digest(provided.encode(), expected.encode()):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Token interno inválido")
