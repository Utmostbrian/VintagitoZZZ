import asyncio

import pytest
from fastapi.testclient import TestClient

from app.main import create_app
from tests.conftest import AUTH, make_settings

PROTECTED_ROUTES = ["/forecast", "/assistant/plan", "/assistant/answer"]


def test_health_is_public_and_reports_providers_as_booleans():
    settings = make_settings(
        gemini_api_key="clave-gemini",
        gemini_model="modelo-gemini",
        gemini_base_url="https://gemini.test",
        service_version="abc123",
    )
    response = TestClient(create_app(settings)).get("/health")

    assert response.status_code == 200
    assert response.json() == {
        "estado": "ok",
        "version": "abc123",
        "proveedores": {"gemini": True, "groq": False},
    }
    assert "clave-gemini" not in response.text


@pytest.mark.parametrize("route", PROTECTED_ROUTES)
def test_protected_routes_reject_missing_token(client, route):
    assert client.post(route, json={}).status_code == 401


@pytest.mark.parametrize("route", PROTECTED_ROUTES)
def test_protected_routes_reject_wrong_token(client, route):
    response = client.post(route, json={}, headers={"X-Internal-Token": "x" * 40})
    assert response.status_code == 401


@pytest.mark.parametrize("route", PROTECTED_ROUTES)
def test_protected_routes_reject_missing_token_before_parsing_the_body(client, route):
    response = client.post(route, content=b"{no es json", headers={"Content-Type": "application/json"})
    assert response.status_code == 401


@pytest.mark.parametrize(
    "headers", [[], [(b"x-internal-token", b"x" * 40)]], ids=["sin_token", "token_ajeno"]
)
def test_unauthenticated_request_is_rejected_without_reading_the_body(settings, provider, headers):
    body_reads = []
    sent_messages = []

    async def receive():
        body_reads.append("http.request")
        return {"type": "http.request", "body": b"{}", "more_body": False}

    async def send(message):
        sent_messages.append(message)

    scope = {
        "type": "http",
        "asgi": {"version": "3.0"},
        "http_version": "1.1",
        "method": "POST",
        "scheme": "http",
        "path": "/forecast",
        "raw_path": b"/forecast",
        "query_string": b"",
        "root_path": "",
        "server": ("testserver", 80),
        "client": ("testclient", 50000),
        "headers": [(b"content-type", b"application/json"), *headers],
    }
    asyncio.run(create_app(settings, provider)(scope, receive, send))

    assert sent_messages[0]["status"] == 401
    assert body_reads == []


def test_cors_is_closed_by_default(client):
    response = client.options(
        "/forecast",
        headers={"Origin": "https://ajeno.test", "Access-Control-Request-Method": "POST"},
    )
    assert "access-control-allow-origin" not in response.headers


def test_cors_allows_only_configured_origins():
    app = create_app(make_settings(cors_origins="https://panel.test"))
    response = TestClient(app).options(
        "/health",
        headers={"Origin": "https://panel.test", "Access-Control-Request-Method": "GET"},
    )
    assert response.headers["access-control-allow-origin"] == "https://panel.test"


def test_cors_preflight_of_protected_route_needs_no_token():
    app = create_app(make_settings(cors_origins="https://panel.test"))
    response = TestClient(app).options(
        "/forecast",
        headers={"Origin": "https://panel.test", "Access-Control-Request-Method": "POST"},
    )
    assert response.status_code == 200


def test_request_id_is_propagated(client):
    response = client.get("/health", headers={"X-Request-Id": "req-42"})
    assert response.headers["X-Request-Id"] == "req-42"


def test_forecast_rejects_invalid_body_with_422(client):
    response = client.post("/forecast", json={"horizonte_semanas": 0, "filas": []}, headers=AUTH)
    assert response.status_code == 422
