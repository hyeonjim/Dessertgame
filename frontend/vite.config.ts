import { fileURLToPath, URL } from 'node:url';

import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

const API_TARGET = process.env.VITE_DEV_API_TARGET ?? 'http://localhost:8000';

export default defineConfig(({ mode }) => ({
  // itch.io 빌드는 서브 경로에서 서빙되므로 상대경로로 만들고, 결과물을 따로 둔다.
  base: mode === 'itch' ? './' : '/',
  build: { outDir: mode === 'itch' ? 'dist-itch' : 'dist' },
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    port: 5173,
    // 운영과 같은 "같은 도메인" 구조를 만들기 위해 API와 WebSocket을 백엔드로 넘긴다.
    proxy: {
      '/api': { target: API_TARGET, changeOrigin: true },
      '/ws': { target: API_TARGET, ws: true, changeOrigin: true },
    },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
}));
