import { useEffect, useState } from 'react'
import { bizusApi } from '../../services/bizusApi.js'
import { useConcursos } from '../../hooks/useConcursos.js'
import { Simbolo } from '../../components/Logo.jsx'
import EstadoVazio from '../../components/EstadoVazio.jsx'
import { exportarBizusParaImpressao } from './exportarBizus.js'
import SugerirBizusForm from './SugerirBizusForm.jsx'
import Icone from '../../components/Icone.jsx'

const TIPOS = [
  { valor: 'mnemonico', label: 'Mnemônico' },
  { valor: 'formula', label: 'Fórmula' },
  { valor: 'teorema', label: 'Teorema' },
  { valor: 'frase', label: 'Frase' },
  { valor: 'macete', label: 'Macete' },
  { valor: 'outro', label: 'Outro' },
]

// Aba Bizus e Teoremas (pedido do usuário): mnemônicos, fórmulas, teoremas, frases e
// macetes salvos livremente, organizados por disciplina, com exportação filtrada pra
// revisar impresso no dia da prova.
export default function Bizus() {
  const { concursoSelecionado, concursoSelecionadoId } = useConcursos()
  const [bizus, setBizus] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [filtroDisciplina, setFiltroDisciplina] = useState('')
  const [apenasFavoritos, setApenasFavoritos] = useState(false)
  const [criando, setCriando] = useState(false)
  const [sugerindo, setSugerindo] = useState(false)
  const [form, setForm] = useState({ disciplina: '', titulo: '', conteudo: '', tipo: 'mnemonico' })

  useEffect(() => {
    bizusApi.listar().then((lista) => {
      setBizus(lista)
      setCarregando(false)
    })
  }, [])

  const disciplinas = [...new Set(bizus.map((b) => b.disciplina))].sort()
  const filtrados = bizus.filter((b) => {
    if (filtroDisciplina && b.disciplina !== filtroDisciplina) return false
    if (apenasFavoritos && !b.favorito) return false
    return true
  })

  async function criar(e) {
    e.preventDefault()
    if (!form.disciplina.trim() || !form.titulo.trim() || !form.conteudo.trim()) return
    const novo = await bizusApi.criar(form)
    setBizus((prev) => [novo, ...prev])
    setForm({ disciplina: form.disciplina, titulo: '', conteudo: '', tipo: 'mnemonico' })
    setCriando(false)
  }

  async function alternarFavorito(bizu) {
    const atualizado = await bizusApi.atualizar(bizu.id, { favorito: !bizu.favorito })
    setBizus((prev) => prev.map((b) => (b.id === bizu.id ? atualizado : b)))
  }

  async function remover(id) {
    await bizusApi.remover(id)
    setBizus((prev) => prev.filter((b) => b.id !== id))
  }

  function aoSugerir(novos) {
    setBizus((prev) => [...novos, ...prev])
    setSugerindo(false)
  }

  function exportar() {
    exportarBizusParaImpressao(filtrados, concursoSelecionado?.nome_concurso)
  }

  if (carregando) {
    return (
      <div className="flex h-full items-center justify-center">
        <Simbolo size={32} className="animate-pulse" />
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-3xl">
      <p className="eyebrow">BIZUS E TEOREMAS</p>
      <h1 className="mt-2 font-display text-3xl font-bold">Seu cola-mental organizado</h1>
      <p className="mt-2 text-sm text-muted">
        Mnemônicos, fórmulas, teoremas e macetes — separados por disciplina, prontos para revisar nos dias antes da prova.
      </p>

      <div className="mt-6 flex flex-wrap items-center gap-2">
        <select
          value={filtroDisciplina}
          onChange={(e) => setFiltroDisciplina(e.target.value)}
          className="rounded-lg border border-slate-2 bg-obsidian px-3 py-2 text-sm text-offwhite"
        >
          <option value="">Todas as disciplinas</option>
          {disciplinas.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>

        <button
          onClick={() => setApenasFavoritos((v) => !v)}
          className={`rounded-lg border px-3 py-2 text-sm transition ${
            apenasFavoritos ? 'border-amber bg-amber/10 text-amber' : 'border-slate-2 text-muted'
          }`}
        >
          Favoritos
        </button>

        <button
          onClick={exportar}
          disabled={filtrados.length === 0}
          className="btn-secondary ml-auto px-4 py-2 text-sm disabled:opacity-40"
        >
          Exportar / Imprimir ({filtrados.length})
        </button>
      </div>

      {criando ? (
        <form onSubmit={criar} className="card mt-6 border-slate-2">
          <p className="eyebrow">NOVO BIZU</p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <input
              value={form.disciplina}
              onChange={(e) => setForm((f) => ({ ...f, disciplina: e.target.value }))}
              placeholder="Disciplina (ex: Direito Constitucional)"
              className="rounded-lg border border-slate-2 bg-obsidian px-3 py-2 text-sm text-offwhite placeholder:text-muted"
            />
            <select
              value={form.tipo}
              onChange={(e) => setForm((f) => ({ ...f, tipo: e.target.value }))}
              className="rounded-lg border border-slate-2 bg-obsidian px-3 py-2 text-sm text-offwhite"
            >
              {TIPOS.map((t) => (
                <option key={t.valor} value={t.valor}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>
          <input
            value={form.titulo}
            onChange={(e) => setForm((f) => ({ ...f, titulo: e.target.value }))}
            placeholder="Título curto (ex: LIMPE — princípios da Adm. Pública)"
            className="mt-3 w-full rounded-lg border border-slate-2 bg-obsidian px-3 py-2 text-sm text-offwhite placeholder:text-muted"
          />
          <textarea
            value={form.conteudo}
            onChange={(e) => setForm((f) => ({ ...f, conteudo: e.target.value }))}
            placeholder="Conteúdo completo..."
            rows={4}
            className="mt-3 w-full resize-none rounded-lg border border-slate-2 bg-obsidian px-3 py-2 text-sm text-offwhite placeholder:text-muted"
          />
          <div className="mt-4 flex justify-end gap-3">
            <button type="button" onClick={() => setCriando(false)} className="text-sm text-muted hover:text-offwhite">
              Cancelar
            </button>
            <button type="submit" className="btn-primary">
              Salvar
            </button>
          </div>
        </form>
      ) : sugerindo ? (
        <div className="mt-6">
          <SugerirBizusForm targetExamId={concursoSelecionadoId} aoSugerir={aoSugerir} />
          <button onClick={() => setSugerindo(false)} className="mt-2 text-xs text-muted hover:text-offwhite">
            Cancelar
          </button>
        </div>
      ) : (
        <div className="mt-6 grid gap-2 sm:grid-cols-2">
          <button onClick={() => setCriando(true)} className="btn-primary w-full">
            + Novo bizu
          </button>
          <button onClick={() => setSugerindo(true)} disabled={!concursoSelecionadoId} className="btn-secondary w-full disabled:opacity-40">
            Sugerir com IA
          </button>
        </div>
      )}

      {filtrados.length === 0 ? (
        <div className="mt-6">
          <EstadoVazio
            titulo="Nenhum bizu salvo ainda"
            descricao="Salve mnemônicos, fórmulas e macetes aqui para revisar tudo de uma vez perto da prova."
          />
        </div>
      ) : (
        <div className="mt-6 space-y-2">
          {filtrados.map((b) => (
            <div key={b.id} className="card border-slate-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-mono text-[10px] text-muted">
                    {b.disciplina} · {TIPOS.find((t) => t.valor === b.tipo)?.label ?? b.tipo}
                    {b.origem === 'ia_gerada' && <span className="ml-1.5 text-electric-cyan">· sugerido por IA</span>}
                  </p>
                  <p className="mt-1 font-display font-semibold text-offwhite">{b.titulo}</p>
                </div>
                <button
                  onClick={() => alternarFavorito(b)}
                  aria-label={b.favorito ? 'Remover dos favoritos' : 'Marcar como favorito'}
                  className={b.favorito ? 'text-amber' : 'text-muted hover:text-amber'}
                >
                  <Icone nome="estrela" className="h-4 w-4" />
                </button>
              </div>
              <p className="mt-2 whitespace-pre-wrap text-sm text-muted">{b.conteudo}</p>
              <button onClick={() => remover(b.id)} className="mt-3 text-xs text-muted hover:text-danger">
                remover
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
