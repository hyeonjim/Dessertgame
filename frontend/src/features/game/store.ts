import { create } from 'zustand';

export type GameStatus = 'ready' | 'playing' | 'over';

interface GameState {
  status: GameStatus;
  score: number;
  /** 다음에 떨어질 재료 단계 */
  nextLevel: number;
  /** 이번 판에서 만든 가장 높은 단계 */
  maxLevel: number;
  start: (firstLevel: number) => void;
  addScore: (points: number, createdLevel: number | null) => void;
  setNextLevel: (level: number) => void;
  end: () => void;
}

/** 게임 화면의 UI 상태. 물리 시뮬레이션 자체는 React 바깥(engine)에서 돌고, 결과만 여기에 반영한다. */
export const useGameStore = create<GameState>()((set) => ({
  status: 'ready',
  score: 0,
  nextLevel: 1,
  maxLevel: 1,
  start: (firstLevel) => set({ status: 'playing', score: 0, nextLevel: firstLevel, maxLevel: 1 }),
  addScore: (points, createdLevel) =>
    set((state) => ({
      score: state.score + points,
      maxLevel: createdLevel ? Math.max(state.maxLevel, createdLevel) : state.maxLevel,
    })),
  setNextLevel: (level) => set({ nextLevel: level }),
  end: () => set({ status: 'over' }),
}));
