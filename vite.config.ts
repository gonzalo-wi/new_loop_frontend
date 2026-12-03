import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 3000,
    proxy: {
      // Requests to /api/* are forwarded to the backend; /api prefix is stripped.
      // This avoids browser CORS restrictions during development.
      //http://192.168.0.42:8095 produccion - http://localhost:8080 
      '/api': {
        // Override with API_PROXY_TARGET to hit a local backend (e.g. http://localhost:8095).
        target: process.env.API_PROXY_TARGET ?? 'http://192.168.0.42:8095',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
      // The assistant host (assistant-platform) runs on :8080 locally; the /assistant prefix is stripped.
      '/assistant': {
        target: process.env.ASSISTANT_PROXY_TARGET ?? 'http://localhost:8080',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/assistant/, ''),
      },
    },
  },
})
