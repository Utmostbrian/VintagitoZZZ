import pytest
from fastapi.testclient import TestClient

from app.config import Settings
from app.main import create_app
from tests.fakes import ScriptedProvider

TOKEN = "token-de-prueba-con-longitud-suficiente-32"
AUTH = {"X-Internal-Token": TOKEN}


def make_settings(**overrides) -> Settings:
    values = {"ai_service_token": TOKEN, "ml_min_semanas": 12, **overrides}
    return Settings(_env_file=None, **values)


@pytest.fixture
def settings() -> Settings:
    return make_settings()


@pytest.fixture
def provider() -> ScriptedProvider:
    return ScriptedProvider()


@pytest.fixture
def client(settings, provider) -> TestClient:
    return TestClient(create_app(settings, provider))
