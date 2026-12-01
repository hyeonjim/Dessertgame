"""디저트 이미지의 투명 배경을 기준으로 외곽선을 따서 물리 충돌체 데이터를 만든다.

이미지를 바꾸면 frontend 폴더에서 다시 실행한다. (필요: Pillow, numpy)
    python scripts/generate_dessert_outlines.py

결과: src/features/game/engine/dessertOutlines.ts
좌표 단위는 단계 반지름(= 이미지 한 변의 절반)이고, 원점은 외곽선 무게중심이다.
"""

from collections import deque
from pathlib import Path

import numpy as np
from PIL import Image

FRONTEND = Path(__file__).resolve().parent.parent
IMAGE_DIRECTORY = FRONTEND / "src/assets/desserts"
OUTPUT = FRONTEND / "src/features/game/engine/dessertOutlines.ts"
STAGE_COUNT = 11

# 외곽선을 따는 해상도 (이미지 한 변)
SIZE = 256
# 이 값보다 불투명하면 디저트로 본다 (0~255)
ALPHA_THRESHOLD = 128
# 디저트 테두리 바깥으로 두는 여유 (SIZE 기준 px)
MARGIN = 3
# 꼭짓점을 줄일 때 허용하는 오차 (SIZE 기준 px). MARGIN보다 작아야 여유가 남는다.
SIMPLIFY_TOLERANCE = 2.0
# 아래 끝이 뾰족한 단계 (하트, 딸기)
POINTED_STAGES = {1, 4}
# 뾰족한 끝을 튀어나오게 하는 길이 (끝의 평평한 폭에 대한 비율)
TIP_RATIO = 0.15


def load_mask(path: Path) -> np.ndarray:
    alpha = Image.open(path).convert("RGBA").split()[3].resize((SIZE, SIZE), Image.LANCZOS)
    return np.array(alpha) > ALPHA_THRESHOLD


def dilate(mask: np.ndarray, radius: int) -> np.ndarray:
    padded = np.pad(mask, radius)
    result = np.zeros_like(mask)
    for dy in range(-radius, radius + 1):
        for dx in range(-radius, radius + 1):
            if dx * dx + dy * dy <= radius * radius:
                result |= padded[radius + dy : radius + dy + SIZE, radius + dx : radius + dx + SIZE]
    return result


def largest_component(mask: np.ndarray) -> np.ndarray:
    """가장 큰 덩어리만 남긴다. 떨어진 작은 부스러기는 충돌체에서 뺀다."""
    labels = np.zeros(mask.shape, dtype=np.int32)
    sizes = [0]
    for start_y, start_x in zip(*np.nonzero(mask)):
        if labels[start_y, start_x]:
            continue
        label = len(sizes)
        labels[start_y, start_x] = label
        queue = deque([(start_y, start_x)])
        size = 0
        while queue:
            y, x = queue.popleft()
            size += 1
            for next_y, next_x in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
                if 0 <= next_y < SIZE and 0 <= next_x < SIZE and mask[next_y, next_x] and not labels[next_y, next_x]:
                    labels[next_y, next_x] = label
                    queue.append((next_y, next_x))
        sizes.append(size)
    return labels == int(np.argmax(sizes))


def trace_outline(mask: np.ndarray) -> list[tuple[float, float]]:
    """덩어리 바깥 테두리를 픽셀 모서리를 따라 한 바퀴 돈다. (구멍은 무시)"""
    padded = np.pad(mask, 1)

    def filled(x: int, y: int) -> bool:  # 픽셀 (x, y)가 채워졌는지. 좌표는 원본 기준
        return bool(padded[y + 1, x + 1])

    start_y, start_x = map(int, np.argwhere(mask)[0])
    # 격자점 위를 걷는다. 시작은 가장 위쪽 줄 첫 픽셀의 왼쪽 위 모서리, 오른쪽으로 출발.
    # 진행 방향의 오른쪽 앞 픽셀이 채워져 있고 왼쪽 앞은 비어 있도록 꺾는다. (시계 방향)
    directions = [(1, 0), (0, 1), (-1, 0), (0, -1)]  # 오른쪽, 아래, 왼쪽, 위
    x, y, direction = start_x, start_y, 0
    points = []
    while True:
        points.append((x, y))
        dx, dy = directions[direction]
        x, y = x + dx, y + dy
        if (x, y) == (start_x, start_y):
            break
        for turn in (-1, 0, 1, 2):  # 왼쪽 먼저, 직진, 오른쪽, 되돌아가기
            next_direction = (direction + turn) % 4
            ndx, ndy = directions[next_direction]
            # 그 방향으로 걸을 변의 양옆 픽셀 (진행 방향 기준 왼쪽, 오른쪽)
            if ndx == 1:
                left, right = (x, y - 1), (x, y)
            elif ndx == -1:
                left, right = (x - 1, y), (x - 1, y - 1)
            elif ndy == 1:
                left, right = (x, y), (x - 1, y)
            else:
                left, right = (x - 1, y - 1), (x, y - 1)
            if filled(*right) and not filled(*left):
                direction = next_direction
                break
    return points


def simplify(points: list[tuple[float, float]], tolerance: float) -> list[tuple[float, float]]:
    """Douglas-Peucker로 꼭짓점을 줄인다. 닫힌 선이라 가장 먼 두 점으로 나눠 각각 줄인다."""

    def reduce(segment: list[tuple[float, float]]) -> list[tuple[float, float]]:
        (ax, ay), (bx, by) = segment[0], segment[-1]
        length = max(np.hypot(bx - ax, by - ay), 1e-9)
        farthest, distance = 0, 0.0
        for index, (px, py) in enumerate(segment[1:-1], start=1):
            current = abs((bx - ax) * (ay - py) - (ax - px) * (by - ay)) / length
            if current > distance:
                farthest, distance = index, current
        if distance <= tolerance:
            return [segment[0], segment[-1]]
        return reduce(segment[: farthest + 1])[:-1] + reduce(segment[farthest:])

    array = np.array(points)
    first = 0
    second = int(np.argmax(np.hypot(*(array - array[first]).T)))
    return reduce(points[first : second + 1])[:-1] + reduce(points[second:] + [points[first]])[:-1]


def centroid(points: list[tuple[float, float]]) -> tuple[float, float]:
    area = center_x = center_y = 0.0
    for (ax, ay), (bx, by) in zip(points, points[1:] + points[:1]):
        cross = ax * by - bx * ay
        area += cross
        center_x += (ax + bx) * cross
        center_y += (ay + by) * cross
    return center_x / (3 * area), center_y / (3 * area)


def sharpen_tip(points: list[tuple[float, float]]) -> list[tuple[float, float]]:
    """아래 끝의 평평한 변에서 무게중심 바로 밑을 튀어나오게 한다. 평평하면 그 변으로 서서 넘어지지 않는다."""
    center_x, _ = centroid(points)
    index = max(range(len(points)), key=lambda i: points[i][1] + points[(i + 1) % len(points)][1])
    (ax, ay), (bx, by) = points[index], points[(index + 1) % len(points)]
    if not min(ax, bx) < center_x < max(ax, bx):
        raise ValueError("아래 끝이 무게중심 바로 밑에 있지 않습니다")
    tip_y = ay + (by - ay) * (center_x - ax) / (bx - ax) + abs(bx - ax) * TIP_RATIO
    return points[: index + 1] + [(center_x, tip_y)] + points[index + 1 :]


def main() -> None:
    entries = []
    for level in range(1, STAGE_COUNT + 1):
        mask = largest_component(dilate(load_mask(IMAGE_DIRECTORY / f"{level:02d}.webp"), MARGIN))
        # 이미지 중심을 원점, 한 변의 절반을 1로 맞춘다.
        half = SIZE / 2
        corners = trace_outline(mask)
        # 픽셀 계단을 이웃 모서리의 중점으로 펴서 매끈한 선으로 만든 뒤 줄인다.
        smooth = [((ax + bx) / 2, (ay + by) / 2) for (ax, ay), (bx, by) in zip(corners, corners[1:] + corners[:1])]
        outline = [((x - half) / half, (y - half) / half) for x, y in simplify(smooth, SIMPLIFY_TOLERANCE)]
        if level in POINTED_STAGES:
            outline = sharpen_tip(outline)
        center_x, center_y = centroid(outline)
        vertices = ", ".join(f"[{x - center_x:.3f}, {y - center_y:.3f}]" for x, y in outline)
        entries.append(
            f"  // {level}단계 ({len(outline)}개 꼭짓점)\n"
            f"  {{ imageCenter: [{-center_x:.3f}, {-center_y:.3f}], vertices: [{vertices}] }},"
        )
        print(f"{level}단계: 꼭짓점 {len(outline)}개")

    OUTPUT.write_text(
        "// scripts/generate_dessert_outlines.py가 만든 파일입니다. 직접 고치지 마세요.\n\n"
        "/**\n"
        " * 단계별 디저트 외곽선(테두리에서 약간 바깥). 좌표 단위는 단계 반지름이고 원점은 외곽선 무게중심이다.\n"
        " * imageCenter: 무게중심에서 본 이미지 중심 위치. 이미지를 이만큼 옮겨 그려야 외곽선과 맞는다.\n"
        " */\n"
        "export const DESSERT_OUTLINES: readonly {\n"
        "  imageCenter: readonly [number, number];\n"
        "  vertices: readonly (readonly [number, number])[];\n"
        "}[] = [\n" + "\n".join(entries) + "\n];\n",
        encoding="utf-8",
        newline="\n",
    )


if __name__ == "__main__":
    main()
