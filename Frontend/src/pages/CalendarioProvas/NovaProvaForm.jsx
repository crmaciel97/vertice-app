import { useState } from 'react'
import Input from '../../components/Input.jsx'
import { examCalendarApi } from '../../services/examCalendarApi.js'

export default function NovaProvaForm({ aoCriar }) {
  const [aberto, setAberto] = useState(false)
  const [form, setForm] = useState({ nomeProva: '', orgao: '', banca: '', dataProva: '' })
  const [enviando, setEnviando] = useState(false)

  function set(campo, valor) {
    setForm((f) => ({ ...f, [campo]: valor }))
  }

  async function aoEnviar(e) {
    e.preventDefault()
    setEnviando(true)
    try {
      const nova = await examCalendarApi.criar(form)
      aoCriar(nova)
      setForm({ nomeProva: '', orgao: '', banca: '', dataProva: '' })
      setAberto(false)
    } finally {
      setEnviando(false)
    }
  }

  if (!aberto) {
    return (
      <button onClick={() => setAberto(true)} className="btn-primary">
        + Adicionar prova
      </button>
    )
  }

  return (
    <form onSubmit={aoEnviar} className="card border-slate-2">
      <p className="eyebrow">NOVA PROVA</p>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <Input label="Nome da prova" required value={form.nomeProva} onChange={(e) => set('nomeProva', e.target.value)} />
        <Input label="Data da prova" type="date" required value={form.dataProva} onChange={(e) => set('dataProva', e.target.value)} />
        <Input label="Órgão" value={form.orgao} onChange={(e) => set('orgao', e.target.value)} />
        <Input label="Banca" value={form.banca} onChange={(e) => set('banca', e.target.value)} />
      </div>
      <div className="mt-5 flex justify-end gap-3">
        <button type="button" onClick={() => setAberto(false)} className="text-sm text-muted hover:text-offwhite">
          Cancelar
        </button>
        <button type="submit" disabled={enviando} className="btn-primary disabled:opacity-60">
          {enviando ? 'Criando...' : 'Criar prova'}
        </button>
      </div>
    </form>
  )
}
