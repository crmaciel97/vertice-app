import { useState } from 'react'
import { Link } from 'react-router-dom'
import Input from '../../components/Input.jsx'
import { targetExamsApi } from '../../services/targetExamsApi.js'

export default function NovoConcursoForm({ aoCriar, aoCancelar }) {
  const [form, setForm] = useState({ nome: '', cargo: '', orgao: '', banca: '', dataProva: '' })
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState('')

  function set(campo, valor) {
    setForm((f) => ({ ...f, [campo]: valor }))
  }

  async function salvar(e) {
    e.preventDefault()
    if (!form.nome.trim()) return
    setErro('')
    setEnviando(true)
    try {
      const novo = await targetExamsApi.criar(form)
      aoCriar(novo)
    } catch (err) {
      setErro(err.message)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <form onSubmit={salvar} className="card border-slate-2">
      <p className="eyebrow">NOVO CONCURSO</p>
      <p className="mt-1 text-sm text-muted">
        Cada concurso tem seu próprio edital — as disciplinas de um não aparecem misturadas com as de outro.
      </p>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <Input label="Nome do concurso" required value={form.nome} onChange={(e) => set('nome', e.target.value)} placeholder="Ex: TRF 3ª Região" />
        <Input label="Data da prova (se souber)" type="date" value={form.dataProva} onChange={(e) => set('dataProva', e.target.value)} />
        <Input label="Cargo" value={form.cargo} onChange={(e) => set('cargo', e.target.value)} placeholder="Ex: Analista Judiciário" />
        <Input label="Órgão" value={form.orgao} onChange={(e) => set('orgao', e.target.value)} placeholder="Ex: TRF" />
        <Input label="Banca (se souber)" value={form.banca} onChange={(e) => set('banca', e.target.value)} placeholder="Ex: FGV" />
      </div>
      {erro && (
        <p role="alert" className="mt-3 text-sm text-danger">
          {erro}{' '}
          {/mude de plano/.test(erro) && (
            <Link to="/configuracoes" className="font-semibold text-offwhite underline underline-offset-2">
              Ver planos
            </Link>
          )}
        </p>
      )}
      <div className="mt-5 flex justify-end gap-3">
        <button type="button" onClick={aoCancelar} className="text-sm text-muted hover:text-offwhite">
          Cancelar
        </button>
        <button type="submit" disabled={enviando} className="btn-primary disabled:opacity-60">
          {enviando ? 'Criando...' : 'Criar concurso'}
        </button>
      </div>
    </form>
  )
}
