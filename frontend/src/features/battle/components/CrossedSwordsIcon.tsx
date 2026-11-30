/** 칸 색: 칼끝·칼날 가운데 줄(tip), 칼날(blade), 가드(guard), 가드 밝은 칸(guardLight), 손잡이(grip), 끝 장식(pommel), 장식 그늘(pommelShade) */
const COLORS = {
  tip: '#fffaf0',
  blade: '#fbe3b0',
  guard: '#f5c25a',
  guardLight: '#fde08a',
  grip: '#a07ad8',
  pommel: '#f5c25a',
  pommelShade: '#d99a2e',
} as const;

type Pixel = [x: number, y: number, color: keyof typeof COLORS];

/** 16×16 칸에 그린 칼 한 자루. 칼끝이 오른쪽 위, 손잡이가 왼쪽 아래 */
const SWORD: Pixel[] = [
  [14, 1, 'tip'],
  [13, 1, 'blade'],
  [14, 2, 'blade'],
  [12, 2, 'blade'],
  [13, 2, 'tip'],
  [11, 3, 'blade'],
  [12, 3, 'tip'],
  [10, 4, 'blade'],
  [11, 4, 'tip'],
  [9, 5, 'blade'],
  [10, 5, 'tip'],
  [8, 6, 'blade'],
  [9, 6, 'tip'],
  [7, 7, 'blade'],
  [8, 7, 'tip'],
  [4, 7, 'guard'],
  [5, 8, 'guard'],
  [6, 9, 'guard'],
  [7, 10, 'guard'],
  [8, 11, 'guard'],
  [6, 8, 'guardLight'],
  [7, 9, 'guardLight'],
  [5, 10, 'grip'],
  [4, 11, 'grip'],
  [2, 12, 'pommel'],
  [3, 12, 'pommel'],
  [2, 13, 'pommel'],
  [3, 13, 'pommelShade'],
];

/** 좌우로 뒤집은 칼. 두 칼이 X자로 겹친다 */
const MIRRORED_SWORD: Pixel[] = SWORD.map(([x, y, color]) => [15 - x, y, color]);

const OUTLINE_COLOR = '#5b3aa8';
const GLOW_COLOR = '#d9ccff';

/** 한 칸을 사방으로 spread칸 넓힌 사각형 (테두리·빛을 그릴 때 쓴다) */
function Cells({ pixels, spread, color }: { pixels: Pixel[]; spread: number; color?: string }) {
  return pixels.map(([x, y, pixelColor], index) => (
    <rect
      key={index}
      x={x - spread}
      y={y - spread}
      width={1 + spread * 2}
      height={1 + spread * 2}
      fill={color ?? COLORS[pixelColor]}
    />
  ));
}

/** 1:1 대전 제목 양옆의 픽셀아트 교차한 칼. 연보라 빛 → 칼마다 보라 테두리 → 색 칸 순서로 쌓는다 */
export function CrossedSwordsIcon() {
  return (
    <svg
      viewBox="-2 -2 20 20"
      shapeRendering="crispEdges"
      className="crossed-swords-icon"
      aria-hidden="true"
    >
      <Cells pixels={[...MIRRORED_SWORD, ...SWORD]} spread={2} color={GLOW_COLOR} />
      <Cells pixels={MIRRORED_SWORD} spread={1} color={OUTLINE_COLOR} />
      <Cells pixels={MIRRORED_SWORD} spread={0} />
      <Cells pixels={SWORD} spread={1} color={OUTLINE_COLOR} />
      <Cells pixels={SWORD} spread={0} />
    </svg>
  );
}
