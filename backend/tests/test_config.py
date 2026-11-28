import pytest
from pydantic import ValidationError

from app.core.config import Settings


def test_production_rejects_default_jwt_secret() -> None:
    with pytest.raises(ValidationError):
        Settings(app_env="production", _env_file=None)


def test_production_rejects_short_jwt_secret() -> None:
    with pytest.raises(ValidationError):
        Settings(app_env="production", jwt_secret="short", _env_file=None)


def test_production_accepts_long_jwt_secret() -> None:
    settings = Settings(app_env="production", jwt_secret="x" * 48, _env_file=None)
    assert settings.is_production
