import { fileURLToPath, URL } from 'node:url'

import { defineConfig, type ProxyOptions } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'

// Yahoo Finance sends no CORS header and rate-limits non-browser clients,
// so the Nikkei widget goes through this proxy (dev and preview only).
const proxy: Record<string, ProxyOptions> = {
  '/api/nikkei': {
    target: 'https://query1.finance.yahoo.com',
    changeOrigin: true,
    rewrite: () => '/v8/finance/chart/%5EN225?range=1d&interval=5m',
    headers: { 'User-Agent': 'Mozilla/5.0' },
  },
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    vue(),
    vueDevTools(),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: { proxy },
  preview: { proxy },
})
