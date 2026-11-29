"""비회원 닉네임. 비회원은 닉네임을 직접 정할 수 없어서 서버가 랜덤으로 붙인다."""

import random
from typing import Literal

Language = Literal["ko", "en"]

# 숫자(최대 2자)까지 붙여도 닉네임 길이(12자)를 넘지 않게,
# 영어는 형용사+디저트가 10자 이하인 단어만 쓴다.
WORDS: dict[Language, tuple[list[str], list[str]]] = {
    "ko": (
        ["달콤한", "폭신한", "바삭한", "촉촉한", "상큼한", "고소한", "말랑한", "새콤한"],
        ["마카롱", "쿠키", "머핀", "도넛", "푸딩", "와플", "타르트", "슈크림", "젤리", "케이크"],
    ),
    "en": (
        ["Sweet", "Comfy", "Soft", "Fresh", "Nutty", "Tangy", "Fizzy", "Rosy"],
        ["Cake", "Tart", "Jelly", "Donut", "Pie", "Flan", "Mochi", "Scone"],
    ),
}


def create_random_nickname(language: Language) -> str:
    """예: "촉촉한머핀42", "SoftTart7" (최대 12자, 한글·영문·숫자만)"""
    adjectives, desserts = WORDS[language]
    return f"{random.choice(adjectives)}{random.choice(desserts)}{random.randint(1, 99)}"
