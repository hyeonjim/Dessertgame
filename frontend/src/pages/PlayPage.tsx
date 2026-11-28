import { STAGES } from '@/features/game/engine/stages';

/** 싱글 플레이. 게임 캔버스는 2단계(싱글 게임)에서 붙인다. */
export function PlayPage() {
  return (
    <section className="mt-8 space-y-6">
      <h1 className="text-2xl font-bold">혼자 하기</h1>
      <ol className="flex flex-wrap gap-2">
        {STAGES.map((stage) => (
          <li
            key={stage.level}
            className="rounded-full px-3 py-1 text-sm font-medium"
            style={{ backgroundColor: stage.color }}
          >
            {stage.level}. {stage.name}
          </li>
        ))}
      </ol>
    </section>
  );
}
