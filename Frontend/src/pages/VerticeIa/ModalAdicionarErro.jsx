import { useState } from 'react'
import Modal from '../../components/Modal.jsx'
import Input from '../../components/Input.jsx'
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

// Modal próprio (substitui window.prompt, item 9 do feedback) para adicionar uma
// interação do Vértice IA ao Caderno de Erros, com disciplina/assunto/motivo editáveis
// e a questão + resposta da IA salvas como contexto (item 11: poder ver de novo depois).
export default function ModalAdicionarErro({ aberto, aoFechar, interacao, aoSalvar }) {
  const [disciplina, setDisciplina] = useState('')
  const [assunto, setAssunto] = useState('')
  const [motivoErro, setMotivoErro] = useState('nao_sabia')
  const [salvando, setSalvando] = useState(false)

  async function salvar(e) {
    e.preventDefault()
    if (!disciplina.trim()) return
    setSalvando(true)
    try {
      const novo = await errorNotebookApi.criar({
        disciplina: disciplina.trim(),
        assunto: assunto.trim() || null,
        motivoErro,
        questao: interacao?.pergunta ?? null,
        respostaIa: interacao?.resposta ?? null,
      })
      aoSalvar(novo)
      setDisciplina('')
      setAssunto('')
      setMotivoErro('nao_sabia')
      aoFechar()
    } finally {
      setSalvando(false)
    }
  }

  return (
    <Modal titulo="Adicionar ao Caderno de Erros" aberto={aberto} aoFechar={aoFechar}>
      <form onSubmit={salvar} className="space-y-4">
        <Input label="Disciplina" required value={disciplina} onChange={(e) => setDisciplina(e.target.value)} placeholder="Ex: Matemática" />
        <Input label="Assunto (opcional)" value={assunto} onChange={(e) => setAssunto(e.target.value)} placeholder="Ex: Integrais" />
        <label className="block">
          <span className="mb-1.5 block font-display text-sm font-medium text-offwhite">Motivo do erro</span>
          <select
            value={motivoErro}
            onChange={(e) => setMotivoErro(e.target.value)}
            className="w-full rounded-lg border border-slate-2 bg-obsidian px-4 py-2.5 text-sm text-offwhite"
          >
            {MOTIVOS.map((m) => (
              <option key={m.valor} value={m.valor}>
                {m.label}
              </option>
            ))}
          </select>
        </label>
        <div className="flex justify-end gap-3">
          <button type="button" onClick={aoFechar} className="text-sm text-muted hover:text-offwhite">
            Cancelar
          </button>
          <button type="submit" disabled={salvando} className="btn-primary disabled:opacity-60">
            {salvando ? 'Salvando...' : 'Adicionar'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
