import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Configuração mínima: só precisamos do plugin React e da porta padrão do dev server.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
  },
  build: {
    rollupOptions: {
      output: {
        // Separa as libs pesadas em chunks próprios, cacheáveis entre deploys.
        // Evita o aviso de "chunk > 500 kB" e melhora o cache do navegador.
        manualChunks: {
          react: ['react', 'react-dom', 'react-router-dom'],
          charts: ['recharts'],
          supabase: ['@supabase/supabase-js'],
        },
      },
    },
  },
})
