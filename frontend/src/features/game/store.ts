import { create } from 'zustand';

type GameStatus = 'ready' | 'playing' | 'over';

interface GameState {
  status: GameStatus;
  score: number;
  /** 지금 들고 있는(다음에 떨어뜨릴) 재료 단계 */
  currentLevel: number;
  /** 그다음에 나올 재료 단계 */
  nextLevel: number;
  /** 이번 판에서 만든 가장 높은 단계 */
  maxLevel: number;
  start: (currentLevel: number, nextLevel: number) => void;
  addScore: (points: number, createdLevel: number | null) => void;
  /** 재료를 하나 떨어뜨린 뒤 순서를 한 칸 당긴다. */
  advance: (newNextLevel: number) => void;
  end: () => void;
}

/** 게임 화면의 UI 상태. 물리 시뮬레이션 자체는 React 바깥(engine)에서 돌고, 결과만 여기에 반영한다. */
export const useGameStore = create<GameState>()((set) => ({
  status: 'ready',
  score: 0,
  currentLevel: 1,
  nextLevel: 1,
  maxLevel: 1,
  start: (currentLevel, nextLevel) =>
    set({ status: 'playing', score: 0, currentLevel, nextLevel, maxLevel: 1 }),
  addScore: (points, createdLevel) =>
    set((state) => ({
      score: state.score + points,
      maxLevel: createdLevel ? Math.max(state.maxLevel, createdLevel) : state.maxLevel,
    })),
  advance: (newNextLevel) =>
    set((state) => ({ currentLevel: state.nextLevel, nextLevel: newNextLevel })),
  end: () => set({ status: 'over' }),
}));
