import { useEffect, useState } from 'react'
import { adminApi } from '../../services/adminApi.js'

const LABEL_PLANO = { trial: 'Trial', essencial: 'Essencial', performance: 'Performance', elite: 'Elite' }

export default function RelatorioAdmin() {
  const [dados, setDados] = useState(null)

  useEffect(() => {
    adminApi.relatorio().then(setDados)
  }, [])

  if (!dados) return <p className="mt-6 text-sm text-muted">Carregando...</p>

  return (
    <div className="mt-6 space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div className="card border-slate-2">
          <p className="eyebrow">TOTAL DE USUÁRIOS</p>
          <p className="mt-1 font-mono text-3xl font-bold text-performance-green">{dados.totalUsuarios}</p>
        </div>
        <div className="card border-slate-2">
          <p className="eyebrow">ONBOARDING OK</p>
          <p className="mt-1 font-mono text-3xl font-bold text-offwhite">{dados.onboardingConcluido}</p>
        </div>
        <div className="card border-slate-2">
          <p className="eyebrow">NOVOS (30d)</p>
          <p className="mt-1 font-mono text-3xl font-bold text-electric-cyan">{dados.novosUltimos30Dias}</p>
        </div>
      </div>

      <div className="card border-slate-2">
        <p className="eyebrow">USUÁRIOS POR PLANO</p>
        <div className="mt-3 space-y-2">
          {Object.entries(dados.porPlano).map(([plano, qtd]) => (
            <div key={plano} className="flex items-center justify-between text-sm">
              <span className="text-offwhite">{LABEL_PLANO[plano] ?? plano}</span>
              <span className="font-mono text-muted">{qtd}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="card border-slate-2">
        <p className="eyebrow">CRÉDITOS DE IA USADOS ESTE MÊS</p>
        <p className="mt-1 font-mono text-2xl font-bold text-amber">{dados.creditosUsadosMesAtual}</p>
      </div>
    </div>
  )
}
