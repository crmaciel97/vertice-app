// Gera public/og.png (1200x630), a imagem que aparece ao compartilhar o link do site.
// Uso: node scripts/imagem-og.mjs  (precisa de internet para baixar as fontes)
import { chromium } from '@playwright/test'
import { fileURLToPath } from 'node:url'

const destino = fileURLToPath(new URL('../public/og.png', import.meta.url))

const html = `<!doctype html><html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Sora:wght@700;800&family=Inter:wght@400;500&display=swap" rel="stylesheet">
<style>
  * { margin: 0; box-sizing: border-box; }
  body { width: 1200px; height: 630px; background: #0B0F14; color: #F4F6F8; font-family: Inter, sans-serif;
         padding: 72px 80px; display: flex; flex-direction: column; justify-content: space-between; }
  .marca { display: flex; align-items: center; gap: 14px; font-family: Sora; font-weight: 800; font-size: 30px; letter-spacing: -0.5px; }
  .marca b { color: #B6F500; }
  h1 { font-family: Sora; font-weight: 700; font-size: 68px; line-height: 1.06; letter-spacing: -1.5px; max-width: 900px; }
  p { font-size: 28px; color: #8A93A0; margin-top: 22px; }
  .rodape { display: flex; justify-content: space-between; align-items: center; font-size: 24px; color: #8A93A0;
            border-top: 2px solid #232C38; padding-top: 28px; }
  .cta { background: #B6F500; color: #0B0F14; font-weight: 600; padding: 14px 26px; border-radius: 10px; }
</style></head><body>
  <div class="marca">
    <svg viewBox="0 0 100 100" width="44" height="44"><defs><linearGradient id="g" x1="0" y1="0" x2="100" y2="100">
      <stop offset="0%" stop-color="#B6F500"/><stop offset="100%" stop-color="#44D7FF"/></linearGradient></defs>
      <path d="M14 16 L50 76 L86 16" stroke="url(#g)" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <rect x="43.5" y="69.5" width="13" height="13" rx="2.5" fill="#F4F6F8" transform="rotate(45 50 76)"/></svg>
    <span>VÉR<b>T</b>ICE</span>
  </div>
  <div>
    <h1>Abra o Vértice e saiba o que estudar hoje.</h1>
    <p>Edital em checklist, cronograma montado e revisão do que você errou.</p>
  </div>
  <div class="rodape"><span>verticeaprova.com.br</span><span class="cta">7 dias grátis</span></div>
</body></html>`

const navegador = await chromium.launch()
const pagina = await navegador.newPage({ viewport: { width: 1200, height: 630 } })
await pagina.setContent(html, { waitUntil: 'networkidle' })
await pagina.evaluate(() => document.fonts.ready)
await pagina.screenshot({ path: destino })
await navegador.close()
console.log('gerado:', destino)
