import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    // PWA: torna o Vértice instalável na tela inicial do celular (app em tela cheia,
    // ícone próprio) e faz cache dos assets para abrir rápido. autoUpdate aplica novas
    // versões automaticamente no próximo acesso.
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.png', 'apple-touch-icon.png'],
      manifest: {
        name: 'Vértice — Sistema do Concurseiro',
        short_name: 'Vértice',
        description: 'Organização, priorização e diagnóstico para quem estuda para concursos públicos.',
        theme_color: '#0B0F14',
        background_color: '#0B0F14',
        display: 'standalone',
        orientation: 'portrait',
        lang: 'pt-BR',
        start_url: '/',
        icons: [
          { src: '/pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/pwa-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/pwa-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
        ],
      },
      workbox: {
        // skipWaiting + clientsClaim: a nova versão assume o controle IMEDIATAMENTE,
        // sem esperar o usuário fechar todas as abas. Sem isso, o service worker novo
        // ficava "aguardando" e o usuário continuava vendo a versão antiga em cache
        // depois de um deploy (foi exatamente o que aconteceu: deploy no ar, mas tela
        // sem mudança). cleanupOutdatedCaches remove os caches de builds anteriores.
        skipWaiting: true,
        clientsClaim: true,
        cleanupOutdatedCaches: true,
        // Não faz cache de chamadas à API nem ao Supabase — sempre dados frescos.
        navigateFallbackDenylist: [/^\/api/, /^\/supabase\//],
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.origin === self.location.origin && /\.(png|svg|woff2?)$/.test(url.pathname),
            handler: 'CacheFirst',
            options: { cacheName: 'assets-estaticos', expiration: { maxEntries: 60, maxAgeSeconds: 2592000 } },
          },
        ],
      },
    }),
  ],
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
