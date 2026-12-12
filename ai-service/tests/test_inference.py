import json

import httpx
import pytest

from app.inference import GenerationParams, ProvidersUnavailableError, build_provider
from tests.conftest import make_settings

PARAMS = GenerationParams(system_instruction="sistema", temperature=0.0)
SCHEMA = {"type": "object"}
PROVIDERS = {
    "gemini_api_key": "clave-gemini",
    "gemini_model": "modelo-gemini",
    "gemini_base_url": "https://gemini.test/v1beta",
    "groq_api_key": "clave-groq",
    "groq_model": "modelo-groq",
    "groq_base_url": "https://groq.test/openai/v1",
}


def gemini_ok(text: str) -> httpx.Response:
    return httpx.Response(200, json={"candidates": [{"content": {"parts": [{"text": text}]}}]})


def groq_ok(text: str) -> httpx.Response:
    return httpx.Response(200, json={"choices": [{"message": {"content": text}}]})


class Recorder:
    def __init__(self, gemini_reply):
        self.gemini_reply = gemini_reply
        self.requests: list[httpx.Request] = []

    def __call__(self, request: httpx.Request) -> httpx.Response:
        self.requests.append(request)
        if request.url.host == "gemini.test":
            return self.gemini_reply(request)
        return groq_ok("desde groq")

    def hosts(self) -> list[str]:
        return [request.url.host for request in self.requests]


def generate_with(recorder: Recorder, **overrides) -> str:
    settings = make_settings(**{**PROVIDERS, **overrides})
    provider = build_provider(settings, transport=httpx.MockTransport(recorder))
    return provider.generate("pregunta", PARAMS, SCHEMA)


def test_gemini_joins_every_text_part_and_skips_thoughts():
    parts = [
        {"text": "pensando", "thought": True},
        {"text": "- Chompa 180bs\n"},
        {"text": "- Pantalón 150bs"},
    ]
    recorder = Recorder(
        lambda _request: httpx.Response(200, json={"candidates": [{"content": {"parts": parts}}]})
    )

    assert generate_with(recorder) == "- Chompa 180bs\n- Pantalón 150bs"


def test_gemini_is_primary_with_structured_output():
    recorder = Recorder(lambda _request: gemini_ok("desde gemini"))

    assert generate_with(recorder) == "desde gemini"
    request = recorder.requests[0]
    body = json.loads(request.content)
    assert request.url.path == "/v1beta/models/modelo-gemini:generateContent"
    assert request.headers["x-goog-api-key"] == "clave-gemini"
    assert body["generationConfig"]["responseJsonSchema"] == SCHEMA
    assert body["generationConfig"]["responseMimeType"] == "application/json"


def raise_timeout(request: httpx.Request) -> httpx.Response:
    raise httpx.ReadTimeout("lento", request=request)


@pytest.mark.parametrize(
    "gemini_reply",
    [
        lambda _request: httpx.Response(429),
        lambda _request: httpx.Response(500),
        raise_timeout,
        lambda _request: httpx.Response(200, json={"candidates": []}),
    ],
    ids=["rate-limit", "server-error", "timeout", "empty-candidates"],
)
def test_falls_back_to_groq_when_gemini_fails(gemini_reply):
    recorder = Recorder(gemini_reply)

    assert generate_with(recorder) == "desde groq"
    groq_request = recorder.requests[-1]
    assert recorder.hosts() == ["gemini.test", "groq.test"]
    assert groq_request.headers["authorization"] == "Bearer clave-groq"
    assert json.loads(groq_request.content)["response_format"] == {"type": "json_object"}


def test_configured_primary_groq_is_tried_first():
    recorder = Recorder(lambda _request: gemini_ok("desde gemini"))

    assert generate_with(recorder, llm_provider="groq") == "desde groq"
    assert recorder.hosts() == ["groq.test"]


def test_all_providers_failing_raises_unavailable():
    def always_503(_request: httpx.Request) -> httpx.Response:
        return httpx.Response(503)

    settings = make_settings(**PROVIDERS)
    provider = build_provider(settings, transport=httpx.MockTransport(always_503))
    with pytest.raises(ProvidersUnavailableError):
        provider.generate("pregunta", PARAMS, SCHEMA)


def test_no_configured_provider_raises_unavailable():
    with pytest.raises(ProvidersUnavailableError):
        build_provider(make_settings()).generate("pregunta", PARAMS, SCHEMA)
