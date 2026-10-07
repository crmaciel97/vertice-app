import { useState } from 'react'
import Input from '../../components/Input.jsx'
import { mockExamsApi } from '../../services/mockExamsApi.js'

export default function NovoSimuladoForm({ concursoId, aoCriar }) {
  const [aberto, setAberto] = useState(false)
  const [form, setForm] = useState({ nome: '', dataRealizado: '', totalQuestoes: '', totalAcertos: '' })
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)

  function set(campo, valor) {
    setForm((f) => ({ ...f, [campo]: valor }))
  }

  async function aoEnviar(e) {
    e.preventDefault()
    setErro('')

    const totalQuestoes = Number(form.totalQuestoes)
    const totalAcertos = Number(form.totalAcertos)

    if (totalAcertos > totalQuestoes) {
      setErro('Acertos não pode ser maior que o total de questões.')
      return
    }

    setEnviando(true)
    try {
      const novo = await mockExamsApi.criar({
        nome: form.nome,
        targetExamId: concursoId,
        dataRealizado: form.dataRealizado || undefined,
        totalQuestoes,
        totalAcertos,
      })
      aoCriar(novo)
      setForm({ nome: '', dataRealizado: '', totalQuestoes: '', totalAcertos: '' })
      setAberto(false)
    } catch (e) {
      setErro(e.message)
    } finally {
      setEnviando(false)
    }
  }

  if (!aberto) {
    return (
      <button onClick={() => setAberto(true)} className="btn-primary">
        + Registrar simulado
      </button>
    )
  }

  return (
    <form onSubmit={aoEnviar} className="card border-slate-2">
      <p className="eyebrow">NOVO SIMULADO</p>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <Input label="Nome" placeholder="Ex: Simulado 3 - Gran" required value={form.nome} onChange={(e) => set('nome', e.target.value)} />
        <Input label="Data" type="date" value={form.dataRealizado} onChange={(e) => set('dataRealizado', e.target.value)} />
        <Input
          label="Total de questões"
          type="number"
          min="1"
          required
          value={form.totalQuestoes}
          onChange={(e) => set('totalQuestoes', e.target.value)}
        />
        <Input
          label="Acertos"
          type="number"
          min="0"
          required
          value={form.totalAcertos}
          onChange={(e) => set('totalAcertos', e.target.value)}
        />
      </div>
      {erro && <p className="mt-3 text-sm text-danger">{erro}</p>}
      <div className="mt-5 flex justify-end gap-3">
        <button type="button" onClick={() => setAberto(false)} className="text-sm text-muted hover:text-offwhite">
          Cancelar
        </button>
        <button type="submit" disabled={enviando} className="btn-primary disabled:opacity-60">
          {enviando ? 'Salvando...' : 'Salvar simulado'}
        </button>
      </div>
    </form>
  )
}
