/**
 * 백엔드 응답 타입. backend/app/schemas 의 Pydantic 모델과 맞춘다.
 * 백엔드 스키마는 camelCase 별칭으로 응답한다 (3단계에서 공통 스키마 베이스에 설정).
 */

export interface HealthResponse {
  status: 'ok' | 'degraded';
  database: 'ok' | 'error';
}

export type AuthProvider = 'kakao' | 'guest';

export interface User {
  id: number;
  provider: AuthProvider;
  nickname: string;
  bestScore: number;
  wins: number;
  losses: number;
}

export interface RankingEntry {
  rank: number;
  userId: number;
  nickname: string;
  provider: AuthProvider;
  bestScore: number;
  bestScoreAt: string;
}
