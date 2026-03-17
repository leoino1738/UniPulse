import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    // Proxy /api requests to FastAPI — avoids CORS issues in dev
    proxy: {
      '/api': 'http://localhost:8000',
    },
  },
})
