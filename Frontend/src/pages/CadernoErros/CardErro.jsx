import { useState } from 'react'
import { errorNotebookApi } from '../../services/errorNotebookApi.js'

const MOTIVOS = [
  { valor: 'nao_sabia', label: 'Não sabia' },
  { valor: 'esqueci', label: 'Esqueci' },
  { valor: 'confundi_conceitos', label: 'Confundi conceitos' },
  { valor: 'interpretacao', label: 'Interpretação' },
  { valor: 'calculo', label: 'Cálculo' },
  { valor: 'desatencao', label: 'Desatenção' },
  { valor: 'chute', label: 'Chute' },
  { valor: 'estrategia', label: 'Estratégia' },
]

const MOTIVO_LABEL = Object.fromEntries(MOTIVOS.map((m) => [m.valor, m.label]))

const STATUS_CONFIG = {
  pendente: { label: 'Pendente', cor: 'text-amber', bg: 'bg-amber/10 border-amber/30' },
  revisando: { label: 'Revisando', cor: 'text-electric-cyan', bg: 'bg-electric-cyan/10 border-electric-cyan/30' },
  dominado: { label: 'Dominado', cor: 'text-performance-green', bg: 'bg-performance-green/10 border-performance-green/30' },
}

// Card expansível: mostra a questão e a resposta da IA salvas (item 11 do feedback —
// antes não dava para ver de novo), e permite editar o motivo do erro depois de criado
// (antes ficava travado no valor escolhido na hora).
export default function CardErro({ registro, aoRemover, aoAtualizar }) {
  const [aberto, setAberto] = useState(false)
  const [editandoMotivo, setEditandoMotivo] = useState(false)

  async function mudarMotivo(motivoErro) {
    const atualizado = await errorNotebookApi.atualizar(registro.id, { motivoErro })
    aoAtualizar(atualizado)
    setEditandoMotivo(false)
  }

  async function mudarStatus(status) {
    const atualizado = await errorNotebookApi.atualizar(registro.id, { status })
    aoAtualizar(atualizado)
  }

  const status = registro.status ?? 'pendente'
  const statusCfg = STATUS_CONFIG[status]

  return (
    <div className="rounded-lg border border-slate-2">
      <button onClick={() => setAberto((a) => !a)} className="flex w-full items-center justify-between px-4 py-3 text-left">
        <div>
          <p className="text-sm font-medium">
            {registro.disciplina}
            {registro.assunto && ` — ${registro.assunto}`}
          </p>
          <p className="text-xs text-muted">
            {MOTIVO_LABEL[registro.motivo_erro] ?? 'Motivo não informado'} · {new Date(registro.criado_em).toLocaleDateString('pt-BR')}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className={`rounded-full border px-2 py-0.5 font-mono text-[10px] ${statusCfg.bg} ${statusCfg.cor}`}>
            {statusCfg.label}
          </span>
          <span className="text-muted">{aberto ? '−' : '+'}</span>
        </div>
      </button>

      {aberto && (
        <div className="border-t border-slate px-4 py-3">
          {registro.questao && (
            <div className="mb-3">
              <p className="font-mono text-[11px] text-muted">QUESTÃO</p>
              <p className="mt-1 text-sm">{registro.questao}</p>
            </div>
          )}
          {registro.resposta_ia && (
            <div className="mb-3">
              <p className="font-mono text-[11px] text-muted">RESPOSTA DO VÉRTICE IA</p>
              <p className="mt-1 whitespace-pre-wrap text-sm text-muted">{registro.resposta_ia}</p>
            </div>
          )}
          {!registro.questao && !registro.resposta_ia && (
            <p className="text-sm text-muted">Nenhum conteúdo de questão salvo neste registro.</p>
          )}

          {/* Ciclo de superação: avança o status do erro. */}
          <div className="mt-3 flex flex-wrap gap-1.5 border-t border-slate pt-3">
            {status !== 'revisando' && (
              <button
                onClick={() => mudarStatus('revisando')}
                className="rounded-lg border border-electric-cyan/40 px-2.5 py-1 text-xs text-electric-cyan transition hover:bg-electric-cyan/10"
              >
                Marcar como revisando
              </button>
            )}
            {status !== 'dominado' ? (
              <button
                onClick={() => mudarStatus('dominado')}
                className="rounded-lg border border-performance-green/40 px-2.5 py-1 text-xs text-performance-green transition hover:bg-performance-green/10"
              >
                ✓ Já dominei
              </button>
            ) : (
              <button
                onClick={() => mudarStatus('pendente')}
                className="rounded-lg border border-slate-2 px-2.5 py-1 text-xs text-muted transition hover:text-offwhite"
              >
                Reabrir erro
              </button>
            )}
            {registro.vezes_revisado > 0 && (
              <span className="self-center font-mono text-[10px] text-muted">revisado {registro.vezes_revisado}×</span>
            )}
          </div>

          <div className="mt-3 flex items-center justify-between border-t border-slate pt-3">
            {editandoMotivo ? (
              <select
                autoFocus
                value={registro.motivo_erro ?? ''}
                onChange={(e) => mudarMotivo(e.target.value)}
                onBlur={() => setEditandoMotivo(false)}
                className="rounded-lg border border-slate-2 bg-obsidian px-2 py-1 text-xs text-offwhite"
              >
                {MOTIVOS.map((m) => (
                  <option key={m.valor} value={m.valor}>
                    {m.label}
                  </option>
                ))}
              </select>
            ) : (
              <button onClick={() => setEditandoMotivo(true)} className="text-xs text-electric-cyan hover:underline">
                Editar motivo
              </button>
            )}
            <button onClick={() => aoRemover(registro.id)} className="text-xs text-muted hover:text-danger">
              remover
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
