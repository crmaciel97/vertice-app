import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Configuração mínima: só precisamos do plugin React e da porta padrão do dev server.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
  },
})
