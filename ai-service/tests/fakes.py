import json
from collections.abc import Callable

from app.inference import GenerationParams, ProvidersUnavailableError


class ScriptedProvider:
    """Proveedor falso: responde con lo que devuelve `reply(prompt)` y guarda cada prompt recibido."""

    def __init__(self, reply: Callable[[str], str] | None = None):
        self.reply = reply or (lambda _prompt: json.dumps({"consulta": None, "motivo": "sin guion"}))
        self.prompts: list[str] = []
        self.schemas: list[dict | None] = []

    def generate(self, prompt: str, params: GenerationParams, response_schema: dict | None) -> str:
        self.prompts.append(prompt)
        self.schemas.append(response_schema)
        return self.reply(prompt)


class UnavailableProvider:
    def generate(self, prompt: str, params: GenerationParams, response_schema: dict | None) -> str:
        raise ProvidersUnavailableError("sin proveedores")
