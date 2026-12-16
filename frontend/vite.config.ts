import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const backend = process.env.BACKEND_URL ?? 'http://localhost:8080'
const media = process.env.MEDIA_URL ?? 'http://localhost:8889'

const proxy = {
  '/api': backend,
  '/ws': { target: backend.replace('http', 'ws'), ws: true },
  // MediaMTX (WHIP/WHEP) đặt sau tiền tố /media giống cấu hình reverse proxy khi triển khai
  '/media': { target: media, rewrite: (p: string) => p.replace(/^\/media/, '') },
}

export default defineConfig({
  plugins: [react()],
  server: { host: true, port: 5173, proxy },
  preview: { host: true, port: 4173, proxy },
})
