import { Simbolo } from './Logo.jsx'

// Fallback do Suspense enquanto um chunk de rota (lazy) é baixado. Ocupa a tela
// inteira com o símbolo da marca pulsando sobre o glow — transição curta e com
// identidade, em vez de tela branca.
export default function TelaCarregando() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-5 bg-obsidian">
      <div className="relative">
        <span className="absolute inset-0 animate-ping rounded-full bg-performance-green/20 blur-xl" />
        <Simbolo size={56} className="relative animate-pulse" />
      </div>
      <p className="font-mono text-xs uppercase tracking-[0.3em] text-muted">Carregando</p>
    </div>
  )
}
