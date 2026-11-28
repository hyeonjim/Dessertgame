import { BOARD_HEIGHT, BOARD_WIDTH, DEAD_LINE_Y, DROP_Y, type BoardItem } from './board';
import { getStage } from './stages';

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

  // 게임오버 선
  context.save();
  context.strokeStyle = 'rgba(224, 71, 91, 0.5)';
  context.setLineDash([8, 6]);
  context.beginPath();
  context.moveTo(0, DEAD_LINE_Y);
  context.lineTo(BOARD_WIDTH, DEAD_LINE_Y);
  context.stroke();
  context.restore();

  if (state.held) {
    // 떨어질 위치 안내선
    context.save();
    context.strokeStyle = 'rgba(74, 47, 39, 0.25)';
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

  // 수박게임처럼 이미지가 물리 원(지름 = 반지름 × 2)을 꽉 채우도록 그린다.
  const { radius } = getStage(level);
  context.save();
  context.translate(x, y);
  context.rotate(angle);
  context.drawImage(image, -radius, -radius, radius * 2, radius * 2);
  context.restore();
}
