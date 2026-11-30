from pydantic import BaseModel, ConfigDict
from pydantic.alias_generators import to_camel


class CamelModel(BaseModel):
    """camelCase로 주고받는 모델. DB 모델이나 조회 결과(Row)로도 만들 수 있다."""

    model_config = ConfigDict(alias_generator=to_camel, validate_by_name=True, from_attributes=True)
