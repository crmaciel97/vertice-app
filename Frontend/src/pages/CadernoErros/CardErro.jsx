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
        <span className="text-muted">{aberto ? '−' : '+'}</span>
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
