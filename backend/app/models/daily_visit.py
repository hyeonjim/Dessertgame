from datetime import date

from sqlalchemy import Date
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base


class DailyVisit(Base):
    """날짜별 방문 수. 브라우저마다 하루 한 번 그날(한국 시간) 줄의 count를 1 올린다."""

    __tablename__ = "daily_visits"

    visit_date: Mapped[date] = mapped_column(Date, primary_key=True)
    count: Mapped[int] = mapped_column(default=0, server_default="0")
