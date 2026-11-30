import type { BoardItem } from '@/types/game';

import { BOARD_HEIGHT, BOARD_WIDTH, DROP_Y } from './board';
import { getOutline, getStage } from './stages';

interface RenderState {
  items: BoardItem[];
  /** 들고 있는 재료. 쿨다운 중이거나 상대 보드면 null */
  held: { level: number; x: number } | null;
}

/**
 * 캔버스 해상도를 화면에 보이는 크기 × 화면 배율에 맞추고, 보드 좌표로 그리도록 변환을 건다.
 * 캔버스는 CSS로 늘어나므로, 보드 크기로 고정하면 넓은 화면에서 확대되어 흐려진다.
 */
function fitResolution(context: CanvasRenderingContext2D) {
  const { canvas } = context;
  const pixelScale = (canvas.clientWidth / BOARD_WIDTH) * (window.devicePixelRatio || 1);
  const width = Math.round(BOARD_WIDTH * pixelScale);
  if (width > 0 && canvas.width !== width) {
    canvas.width = width;
    canvas.height = Math.round(BOARD_HEIGHT * pixelScale);
  }
  context.setTransform(pixelScale, 0, 0, pixelScale, 0, 0);
  // 큰 이미지를 작게 줄일 때 계단 현상 없이 부드럽게 그린다.
  context.imageSmoothingQuality = 'high';
}

/** Canvas 2D 렌더링. 보드 좌표(BOARD_WIDTH x BOARD_HEIGHT)로 그리고, 재료는 단계별 이미지로 그린다. */
export function render(context: CanvasRenderingContext2D, state: RenderState) {
  fitResolution(context);
  context.clearRect(0, 0, BOARD_WIDTH, BOARD_HEIGHT);

  if (state.held) {
    // 떨어질 위치 안내선
    context.save();
    context.strokeStyle = '#e8e6e6';
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(state.held.x, DROP_Y);
    context.lineTo(state.held.x, BOARD_HEIGHT);
    context.stroke();
    context.restore();
    drawItem(context, state.held.level, state.held.x, DROP_Y, 0);
  }

  for (const [level, x, y, angle] of state.items) {
    drawItem(context, level, x, y, angle);
  }
}

/** 단계별 이미지. 처음 그릴 때 불러오고, 다 불러오기 전까지는 그 단계를 건너뛴다. */
const stageImages = new Map<number, HTMLImageElement>();

function getStageImage(level: number) {
  let image = stageImages.get(level);
  if (!image) {
    image = new Image();
    image.src = getStage(level).image;
    stageImages.set(level, image);
  }
  return image;
}

function drawItem(
  context: CanvasRenderingContext2D,
  level: number,
  x: number,
  y: number,
  angle: number,
) {
  const image = getStageImage(level);
  if (!image.complete) return;

  // (x, y)는 외곽선 무게중심이다. 이미지(지름 크기 정사각형)를 외곽선과 겹치도록 옮겨 그린다.
  const { radius } = getStage(level);
  const [imageCenterX, imageCenterY] = getOutline(level).imageCenter;
  context.save();
  context.translate(x, y);
  context.rotate(angle);
  context.drawImage(
    image,
    (imageCenterX - 1) * radius,
    (imageCenterY - 1) * radius,
    radius * 2,
    radius * 2,
  );
  context.restore();
}
