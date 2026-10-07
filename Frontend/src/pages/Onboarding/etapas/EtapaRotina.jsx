import { useState } from 'react'
import SeletorHora from '../../../components/SeletorHora.jsx'
import NavegacaoEtapa from '../NavegacaoEtapa.jsx'

const CATEGORIAS = [
  { valor: 'sono', label: 'Sono' },
  { valor: 'refeicao', label: 'Refeição' },
  { valor: 'treino', label: 'Exercício físico' },
  { valor: 'familia', label: 'Família' },
  { valor: 'religiao', label: 'Compromisso religioso' },
]

// Pergunta 5: horário de sono, refeições, exercício e compromissos pessoais/religiosos/família.
// Cada linha vira um bloco recorrente em availability_blocks, aplicado de segunda a sexta
// por padrão (o usuário pode refinar por dia depois, na Agenda da Fase 3).
export default function EtapaRotina({ respostas, atualizar, avancar, voltar }) {
  const [blocoAtual, setBlocoAtual] = useState({ categoria: 'sono', horaInicio: '00:00', horaFim: '00:00' })

  function adicionarBloco() {
    if (blocoAtual.horaInicio === blocoAtual.horaFim) return
    const novosBlocos = [1, 2, 3, 4, 5].map((dia) => ({ diaSemana: dia, ...blocoAtual }))
    atualizar('blocosDisponibilidade', [...respostas.blocosDisponibilidade, ...novosBlocos])
    setBlocoAtual({ categoria: 'sono', horaInicio: '00:00', horaFim: '00:00' })
  }

  function removerCategoria(categoria) {
    atualizar(
      'blocosDisponibilidade',
      respostas.blocosDisponibilidade.filter((b) => b.categoria !== categoria),
    )
  }

  const categoriasJaAdicionadas = [...new Set(respostas.blocosDisponibilidade.map((b) => b.categoria))]

  function aoEnviar(e) {
    e.preventDefault()
    avancar()
  }

  return (
    <form onSubmit={aoEnviar}>
      <p className="eyebrow">4 DE 8 · SUA ROTINA</p>
      <h1 className="mt-2 font-display text-2xl font-bold">Quando você não pode estudar?</h1>
      <p className="mt-2 text-sm text-muted">
        Sono, refeições, exercício e compromissos fixos (seg-sex). Isso vira "tempo protegido" no seu plano.
      </p>

      <div className="mt-6 space-y-3">
        {categoriasJaAdicionadas.map((cat) => {
          const bloco = respostas.blocosDisponibilidade.find((b) => b.categoria === cat)
          const label = CATEGORIAS.find((c) => c.valor === cat)?.label ?? cat
          return (
            <div key={cat} className="flex items-center justify-between rounded-lg border border-slate-2 px-4 py-2.5">
              <span className="text-sm">
                {label} · {bloco.horaInicio}–{bloco.horaFim}
              </span>
              <button type="button" onClick={() => removerCategoria(cat)} className="text-xs text-danger">
                remover
              </button>
            </div>
          )
        })}

        <div className="flex items-end gap-2 rounded-lg border border-dashed border-slate-2 p-3">
          <label className="flex-1">
            <span className="mb-1 block text-xs text-muted">Categoria</span>
            <select
              value={blocoAtual.categoria}
              onChange={(e) => setBlocoAtual((b) => ({ ...b, categoria: e.target.value }))}
              className="w-full rounded-lg border border-slate-2 bg-obsidian px-3 py-2 text-sm text-offwhite"
            >
              {CATEGORIAS.map((c) => (
                <option key={c.valor} value={c.valor}>
                  {c.label}
                </option>
              ))}
            </select>
          </label>
          <SeletorHora
            label="Início"
            value={blocoAtual.horaInicio}
            onChange={(valor) => setBlocoAtual((b) => ({ ...b, horaInicio: valor }))}
          />
          <SeletorHora
            label="Fim"
            value={blocoAtual.horaFim}
            onChange={(valor) => setBlocoAtual((b) => ({ ...b, horaFim: valor }))}
          />
          <button type="button" onClick={adicionarBloco} className="btn-secondary px-3 py-2 text-sm">
            + Add
          </button>
        </div>
      </div>

      <NavegacaoEtapa voltar={voltar} />
    </form>
  )
}
