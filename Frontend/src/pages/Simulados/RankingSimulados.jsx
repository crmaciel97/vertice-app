import { useEffect, useState } from 'react'
import { mockExamsApi } from '../../services/mockExamsApi.js'

function formatarTempo(segundos) {
  if (segundos == null) return '—'
  const m = Math.floor(segundos / 60)
  const s = segundos % 60
  return `${m}min ${String(s).padStart(2, '0')}s`
}

const MEDALHA = { 1: '🥇', 2: '🥈', 3: '🥉' }

// Ranking de desempenho entre usuários do mesmo concurso (melhor resultado de cada um,
// nota desc com tempo como desempate). Mostra posição, primeiro nome, nota e tempo;
// destaca a linha do próprio usuário.
export default function RankingSimulados({ targetExamId }) {
  const [dados, setDados] = useState(null)
  const [erro, setErro] = useState(false)

  useEffect(() => {
    if (!targetExamId) return
    mockExamsApi.ranking(targetExamId).then(setDados).catch(() => setErro(true))
  }, [targetExamId])

  if (erro) return null
  if (!dados) return null
  if (dados.ranking.length === 0) {
    return (
      <div className="card border-slate-2">
        <p className="eyebrow">RANKING DO CONCURSO</p>
        <p className="mt-2 text-sm text-muted">
          Ainda não há resultados suficientes para o ranking. Faça um simulado para entrar na disputa.
        </p>
      </div>
    )
  }

  return (
    <div className="card border-slate-2">
      <div className="flex items-center justify-between">
        <p className="eyebrow">RANKING DO CONCURSO</p>
        <span className="font-mono text-[11px] text-muted">
          {dados.totalParticipantes} participante{dados.totalParticipantes === 1 ? '' : 's'}
        </span>
      </div>

      {dados.minhaPosicao && (
        <p className="mt-2 text-xs text-electric-cyan">
          Sua melhor posição: <span className="font-mono font-semibold">{dados.minhaPosicao}º</span> de{' '}
          {dados.totalParticipantes}
        </p>
      )}

      <div className="mt-4 space-y-1.5">
        {dados.ranking.map((r) => (
          <div
            key={r.posicao}
            className={`flex items-center justify-between rounded-lg border px-3 py-2 text-sm ${
              r.souEu ? 'border-performance-green/40 bg-performance-green/5' : 'border-slate-2'
            }`}
          >
            <div className="flex items-center gap-3">
              <span className="w-6 text-center font-mono text-xs text-muted">{MEDALHA[r.posicao] ?? `${r.posicao}º`}</span>
              <span className={r.souEu ? 'font-semibold text-performance-green' : 'text-offwhite'}>
                {r.nome} {r.souEu && <span className="text-[10px] text-muted">(você)</span>}
              </span>
            </div>
            <div className="flex items-center gap-3 font-mono text-xs">
              <span className="text-performance-green">{r.nota}%</span>
              <span className="text-muted">{formatarTempo(r.tempoTotalSegundos)}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
