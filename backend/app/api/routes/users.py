"""사용자 정보.

- GET /users/me
"""

from fastapi import APIRouter

from app.api.deps import CurrentUser
from app.models import User
from app.schemas.user import UserResponse

router = APIRouter(prefix="/users", tags=["users"])


@router.get("/me", response_model=UserResponse, response_model_by_alias=True)
async def read_me(user: CurrentUser) -> User:
    return user
