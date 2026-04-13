import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

const appDir = dirname(fileURLToPath(import.meta.url))

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, appDir, '')
  const proxyTarget = (env.VITE_DEV_PROXY_TARGET ?? '').trim().replace(/\/$/, '')

  return {
    plugins: [react(), tailwindcss()],
    server: {
      host: 'localhost',
      port: 5173,
      strictPort: false,
      open: true,
      ...(proxyTarget
        ? {
            proxy: {
              '/api': {
                target: proxyTarget,
                changeOrigin: true,
                /** 인사이트·채팅 등 LLM 호출이 길어질 수 있음 (기본 60s 전후에서 끊기는 경우 방지) */
                timeout: 300_000,
                proxyTimeout: 300_000,
              },
            },
          }
        : {}),
    },
  }
})
