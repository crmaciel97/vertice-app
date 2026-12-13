import { Simbolo } from './Logo.jsx'

export default function TelaCarregando() {
  return (
    <div role="status" className="flex min-h-screen flex-col items-center justify-center gap-4 bg-obsidian">
      <Simbolo size={44} className="animate-pulse" />
      <p className="font-mono text-xs uppercase tracking-[0.3em] text-muted">Carregando</p>
    </div>
  )
}
