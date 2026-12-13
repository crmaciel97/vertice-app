// Capturas de tela em 360, 768 e 1280 px para revisão de cada fase do redesign.
// Uso: com `npm run dev` rodando, `node scripts/capturas.mjs sistema-visual inicio pricing`
import { chromium } from '@playwright/test'
import { mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const BASE = process.env.BASE_URL ?? 'http://localhost:5173'
// Rotas sem a barra inicial (o Git Bash converte "/rota" em caminho do Windows); "inicio" é "/".
const args = process.argv.slice(2).length ? process.argv.slice(2) : ['sistema-visual']
const rotas = args.map((r) => (r === 'inicio' ? '/' : '/' + r))
const larguras = [360, 768, 1280]
const pasta = fileURLToPath(new URL('../capturas/', import.meta.url))
mkdirSync(pasta, { recursive: true })

const navegador = await chromium.launch()
for (const largura of larguras) {
  const pagina = await navegador.newPage({ viewport: { width: largura, height: 800 }, reducedMotion: 'reduce' })
  for (const rota of rotas) {
    await pagina.goto(BASE + rota, { waitUntil: 'networkidle' })
    await pagina.evaluate(() => document.fonts.ready)
    const nome = (rota === '/' ? 'inicio' : rota.slice(1).replaceAll('/', '-')) + `-${largura}.png`
    await pagina.screenshot({ path: pasta + nome, fullPage: true })
    const rolagemLateral = await pagina.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)
    console.log(`${nome}${rolagemLateral ? '  ⚠ rolagem lateral' : ''}`)
  }
  await pagina.close()
}
await navegador.close()
