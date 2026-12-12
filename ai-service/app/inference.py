import json
import logging
from dataclasses import dataclass
from typing import Protocol

import httpx

from app.config import PROVIDER_NAMES, LlmSettings
from app.service_logging import LOGGER_NAME

logger = logging.getLogger(f"{LOGGER_NAME}.inference")


@dataclass(frozen=True)
class GenerationParams:
    system_instruction: str
    temperature: float


class ProviderError(Exception):
    """Un proveedor no respondió algo utilizable (429, timeout, error HTTP o formato inesperado)."""


class ProvidersUnavailableError(Exception):
    """Ningún proveedor configurado respondió."""


class InferenceProvider(Protocol):
    def generate(self, prompt: str, params: GenerationParams, response_schema: dict | None) -> str: ...


class HttpProvider:
    def __init__(self, client: httpx.Client, model: str):
        self.client = client
        self.model = model

    def generate(self, prompt: str, params: GenerationParams, response_schema: dict | None) -> str:
        try:
            response = self.client.post(self.path(), json=self.body(prompt, params, response_schema))
            response.raise_for_status()
            text = self.extract_text(response.json())
        except (httpx.HTTPError, ValueError, KeyError, IndexError, TypeError) as error:
            raise ProviderError(type(error).__name__) from error
        if not isinstance(text, str) or not text.strip():
            raise ProviderError("respuesta vacía")
        return text


class GeminiProvider(HttpProvider):
    def path(self) -> str:
        return f"models/{self.model}:generateContent"

    def body(self, prompt: str, params: GenerationParams, response_schema: dict | None) -> dict:
        generation_config: dict = {"temperature": params.temperature}
        if response_schema is not None:
            generation_config |= {
                "responseMimeType": "application/json",
                "responseJsonSchema": response_schema,
            }
        return {
            "systemInstruction": {"parts": [{"text": params.system_instruction}]},
            "contents": [{"role": "user", "parts": [{"text": prompt}]}],
            "generationConfig": generation_config,
        }

    def extract_text(self, payload: dict) -> str:
        # Gemini puede partir la respuesta en varias partes y, con razonamiento, sumar partes «thought».
        parts = payload["candidates"][0]["content"]["parts"]
        return "".join(part["text"] for part in parts if "text" in part and not part.get("thought"))


class GroqProvider(HttpProvider):
    def path(self) -> str:
        return "chat/completions"

    def body(self, prompt: str, params: GenerationParams, response_schema: dict | None) -> dict:
        system = params.system_instruction
        body: dict = {"model": self.model, "temperature": params.temperature}
        if response_schema is not None:
            system += (
                f"\nResponde solo con un objeto JSON que cumpla este esquema: {json.dumps(response_schema)}"
            )
            body["response_format"] = {"type": "json_object"}
        body["messages"] = [{"role": "system", "content": system}, {"role": "user", "content": prompt}]
        return body

    def extract_text(self, payload: dict) -> str:
        return payload["choices"][0]["message"]["content"]


class FallbackProvider:
    """Prueba los proveedores en orden y conmuta al siguiente ante cualquier fallo (TRD D-10)."""

    def __init__(self, providers: dict[str, InferenceProvider]):
        self.providers = providers

    def generate(self, prompt: str, params: GenerationParams, response_schema: dict | None) -> str:
        for name, provider in self.providers.items():
            try:
                return provider.generate(prompt, params, response_schema)
            except ProviderError as error:
                logger.warning("proveedor_llm_fallo", extra={"proveedor": name, "error": str(error)})
        raise ProvidersUnavailableError("Ningún proveedor LLM respondió")


PROVIDER_CLASSES = {"gemini": GeminiProvider, "groq": GroqProvider}
AUTH_HEADERS = {
    "gemini": lambda key: {"x-goog-api-key": key},
    "groq": lambda key: {"Authorization": f"Bearer {key}"},
}


def build_provider(settings: LlmSettings, transport: httpx.BaseTransport | None = None) -> FallbackProvider:
    order = sorted(PROVIDER_NAMES, key=lambda name: name != settings.llm_provider)
    providers = {
        name: _build_one(settings, name, transport) for name in order if settings.is_provider_configured(name)
    }
    return FallbackProvider(providers)


def _build_one(settings: LlmSettings, name: str, transport: httpx.BaseTransport | None) -> InferenceProvider:
    key = getattr(settings, f"{name}_api_key").get_secret_value()
    client = httpx.Client(
        base_url=f"{str(getattr(settings, f'{name}_base_url')).rstrip('/')}/",
        headers=AUTH_HEADERS[name](key),
        timeout=settings.llm_timeout_seconds,
        transport=transport,
    )
    return PROVIDER_CLASSES[name](client, getattr(settings, f"{name}_model"))
