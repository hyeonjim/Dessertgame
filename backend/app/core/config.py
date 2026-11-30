from functools import lru_cache
from typing import Literal, Self

from pydantic import model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

# 로컬 개발 전용 기본값. 운영에서 이 값을 그대로 쓰면 앱이 시작되지 않는다.
LOCAL_JWT_SECRET = "local-dev-only-secret-do-not-use-in-production"


class Settings(BaseSettings):
    """환경변수에서 읽는 앱 설정. 값은 .env 또는 실행 환경의 변수로 주입한다."""

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    app_env: Literal["local", "production"] = "local"

    database_url: str = "postgresql+asyncpg://dessertgame:dessertgame@localhost:5432/dessertgame"

    jwt_secret: str = LOCAL_JWT_SECRET
    jwt_algorithm: str = "HS256"
    jwt_expire_days: int = 7

    kakao_client_id: str = ""
    kakao_client_secret: str = ""
    kakao_redirect_uri: str = "http://localhost:5173/api/auth/kakao/callback"

    # 게임 포털에 올린 빌드(pnpm build:itch)가 API를 부를 수 있게 허용할 출처(정규식).
    # - itch.io: *.itch.zone (예전 업로드는 *.hwcdn.net)
    # - 플레이닛: assets.playinit.net
    cors_origin_regex: str = (
        r"https://(([a-z0-9-]+\.)*(itch\.zone|hwcdn\.net)|assets\.playinit\.net)"
    )

    @property
    def is_production(self) -> bool:
        return self.app_env == "production"

    @model_validator(mode="after")
    def check_production_secrets(self) -> Self:
        if self.is_production and (
            self.jwt_secret == LOCAL_JWT_SECRET or len(self.jwt_secret) < 32
        ):
            raise ValueError("운영 환경에서는 32자 이상의 JWT_SECRET 을 새로 설정해야 합니다.")
        return self


@lru_cache
def get_settings() -> Settings:
    return Settings()
