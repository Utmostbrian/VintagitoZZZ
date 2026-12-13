from functools import lru_cache
from pathlib import Path
from typing import Annotated, Literal, Self, get_args

from pydantic import AliasChoices, DirectoryPath, Field, HttpUrl, SecretStr, field_validator, model_validator
from pydantic_settings import BaseSettings, NoDecode, SettingsConfigDict

MIN_TOKEN_LENGTH = 32
ProviderName = Literal["gemini", "groq"]
PROVIDER_NAMES = get_args(ProviderName)


class ForecastSettings(BaseSettings):
    """Parámetros del pronóstico que comparten la API y los experimentos (ver ai-service/.env.example)."""

    model_config = SettingsConfigDict(env_file=".env", env_ignore_empty=True, extra="ignore")

    ml_min_semanas: int = Field(12, ge=1)
    forecast_default_horizon_weeks: int = Field(4, ge=1)


class LlmSettings(BaseSettings):
    """Proveedores LLM: los usa la API y la evaluación offline del asistente."""

    model_config = SettingsConfigDict(env_file=".env", env_ignore_empty=True, extra="ignore")

    llm_provider: ProviderName = "gemini"
    llm_timeout_seconds: float = Field(3.5, gt=0)
    gemini_api_key: SecretStr | None = None
    gemini_model: str | None = None
    gemini_base_url: HttpUrl | None = None
    groq_api_key: SecretStr | None = None
    groq_model: str | None = None
    groq_base_url: HttpUrl | None = None

    @model_validator(mode="after")
    def require_complete_providers(self) -> Self:
        for name in PROVIDER_NAMES:
            if getattr(self, f"{name}_api_key") is None:
                continue
            missing = [field for field in ("model", "base_url") if getattr(self, f"{name}_{field}") is None]
            if missing:
                names = ", ".join(f"{name}_{field}".upper() for field in missing)
                raise ValueError(f"{names} obligatorio con {name.upper()}_API_KEY")
        return self

    def is_provider_configured(self, name: str) -> bool:
        return getattr(self, f"{name}_api_key") is not None


class Settings(ForecastSettings, LlmSettings):
    """Entorno de la API."""

    ai_service_token: SecretStr = Field(min_length=MIN_TOKEN_LENGTH)
    service_version: str = Field("dev", validation_alias=AliasChoices("SERVICE_VERSION", "RENDER_GIT_COMMIT"))
    cors_origins: Annotated[list[str], NoDecode] = Field(default_factory=list)
    log_level: Literal["DEBUG", "INFO", "WARNING", "ERROR"] = "INFO"

    forecast_max_horizon_weeks: int = Field(12, ge=1)
    forecast_max_rows: int = Field(20_000, ge=1)

    @field_validator("cors_origins", mode="before")
    @classmethod
    def split_origins(cls, value: str | list[str]) -> list[str]:
        if isinstance(value, str):
            return [origin.strip() for origin in value.split(",") if origin.strip()]
        return value


class DatasetSettings(ForecastSettings):
    """Entorno del generador de fixtures (no lo usa la API)."""

    datasets_dir: DirectoryPath


class AssistantEvaluationSettings(LlmSettings):
    """Entorno de la evaluación offline del asistente: claves de dev/staging, reporte fuera del repo y
    un tope de llamadas por minuto para no agotar el plan gratuito del proveedor."""

    evaluation_report_dir: Path
    evaluation_requests_per_minute: float = Field(10, gt=0)


class ExperimentSettings(DatasetSettings):
    """Entorno de los experimentos: además de los datasets, dónde escribir el reporte."""

    experiments_report_dir: Path


@lru_cache
def get_settings() -> Settings:
    return Settings()
