import pytest
from pydantic import ValidationError

from app.config import Settings
from tests.conftest import make_settings


def test_token_shorter_than_minimum_is_rejected():
    with pytest.raises(ValidationError):
        make_settings(ai_service_token="corto")


def test_provider_key_requires_model_and_base_url():
    with pytest.raises(ValidationError, match="GROQ_MODEL"):
        make_settings(groq_api_key="clave")


def test_cors_origins_accepts_comma_separated_list():
    settings = make_settings(cors_origins="https://a.test, https://b.test")
    assert settings.cors_origins == ["https://a.test", "https://b.test"]


def test_blank_variables_copied_from_env_example_leave_providers_unconfigured(monkeypatch):
    monkeypatch.setenv("AI_SERVICE_TOKEN", "t" * 32)
    for name in ("GEMINI_API_KEY", "GEMINI_MODEL", "GROQ_API_KEY", "SERVICE_VERSION", "CORS_ORIGINS"):
        monkeypatch.setenv(name, "")
    settings = Settings(_env_file=None)
    assert not settings.is_provider_configured("gemini")
    assert not settings.is_provider_configured("groq")
    assert settings.service_version == "dev"
