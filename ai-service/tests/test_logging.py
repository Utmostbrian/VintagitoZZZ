import io
import json
import logging

import httpx
import pytest
from fastapi.testclient import TestClient

from app.inference import build_provider
from app.main import create_app
from tests.conftest import AUTH, make_settings
from tests.test_assistant import OFFERED
from tests.test_inference import PROVIDERS

SERVICE_LOGGER = "ai_service"


@pytest.fixture
def service_logger():
    logger = logging.getLogger(SERVICE_LOGGER)
    saved = (logger.handlers[:], logger.level, logger.propagate)
    logger.handlers.clear()
    yield logger
    logger.handlers[:], logger.level, logger.propagate = saved


def capture(logger: logging.Logger) -> io.StringIO:
    stream = io.StringIO()
    for handler in logger.handlers:
        if handler.get_name() == SERVICE_LOGGER:
            handler.setStream(stream)
    return stream


def logged(stream: io.StringIO, event: str) -> list[dict]:
    lines = [json.loads(line) for line in stream.getvalue().splitlines()]
    return [line for line in lines if line["evento"] == event]


def test_each_request_is_logged_with_its_request_id(service_logger):
    app = create_app(make_settings())
    stream = capture(service_logger)

    TestClient(app).get("/health", headers={"X-Request-Id": "req-qa-1"})

    [line] = logged(stream, "solicitud")
    assert line | {"request_id": "req-qa-1", "ruta": "/health", "estado": 200} == line


def test_provider_failure_is_logged_with_provider_error_and_request_id(service_logger):
    settings = make_settings(**PROVIDERS)
    provider = build_provider(settings, transport=httpx.MockTransport(lambda _request: httpx.Response(500)))
    app = create_app(settings, provider)
    stream = capture(service_logger)

    response = TestClient(app).post(
        "/assistant/plan",
        json={"pregunta": "¿Cuánto vendí?", "consultas": OFFERED},
        headers={**AUTH, "X-Request-Id": "req-qa-2"},
    )

    assert response.status_code == 503
    failures = logged(stream, "proveedor_llm_fallo")
    assert [line["proveedor"] for line in failures] == ["gemini", "groq"]
    assert all(line["error"] and line["request_id"] == "req-qa-2" for line in failures)


def test_creating_the_app_twice_does_not_duplicate_log_lines(service_logger):
    create_app(make_settings())
    app = create_app(make_settings())
    stream = capture(service_logger)

    TestClient(app).get("/health")

    assert len(logged(stream, "solicitud")) == 1


def test_log_level_comes_from_settings(service_logger):
    create_app(make_settings(log_level="WARNING"))
    assert service_logger.level == logging.WARNING
