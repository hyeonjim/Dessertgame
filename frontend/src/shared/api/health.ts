import { apiFetch } from '@/shared/api/client';
import type { HealthResponse } from '@/shared/api/types';

export function getHealth() {
  return apiFetch<HealthResponse>('/health');
}
