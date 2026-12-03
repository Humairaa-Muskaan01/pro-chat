import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const BACKEND_URL = 'https://chat-backend-ftp1.onrender.com'
const BACKEND_WS_URL = 'wss://chat-backend-ftp1.onrender.com'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: BACKEND_URL,
        changeOrigin: true,
        secure: true,
      },
      '/ws': {
        target: BACKEND_WS_URL,
        ws: true,
        changeOrigin: true,
        secure: true,
      },
    },
  },
})
