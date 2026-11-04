import { useEffect, useState } from 'react'
import { requisicaoMultipart } from '../../services/multipart.js'
import { bancoQuestoesApi } from '../../services/bancoQuestoesApi.js'

const NIVEIS = [
  { valor: 'superior', label: 'Superior' },
  { valor: 'medio', label: 'Médio' },
  { valor: 'fundamental', label: 'Fundamental' },
]

// Painel de curadoria do banco de questões reais: o admin envia o PDF de uma prova
// pública (de banca) + metadados, e o Backend extrai e grava as questões como
// 'prova_real' públicas, disponíveis a todos os alunos. Lista também o catálogo do que
// já foi importado.
const MODOS = [
  { valor: 'um', label: 'Um PDF' },
  { valor: 'lote', label: 'Vários PDFs' },
  { valor: 'texto', label: 'Colar texto' },
]

export default function BancoProvasAdmin() {
  const [catalogo, setCatalogo] = useState(null)
  const [modo, setModo] = useState('um')
  const [form, setForm] = useState({ banca: '', orgao: '', cargo: '', ano: '', nivel: 'superior', titulo: '', fonteUrl: '' })
  const [arquivo, setArquivo] = useState(null)
  const [arquivos, setArquivos] = useState([])
  const [texto, setTexto] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [resultado, setResultado] = useState(null)
  const [resultadoLote, setResultadoLote] = useState(null)
  const [erro, setErro] = useState('')

  useEffect(() => {
    bancoQuestoesApi.catalogo().then(setCatalogo).catch(() => setCatalogo([]))
  }, [])

  function recarregarCatalogo() {
    bancoQuestoesApi.catalogo().then(setCatalogo).catch(() => {})
  }

  async function enviar(e) {
    e.preventDefault()
    setErro('')
    setResultado(null)
    setResultadoLote(null)
    setEnviando(true)
    try {
      if (modo === 'texto') {
        if (texto.trim().length < 50) throw new Error('Cole o texto da prova (mínimo 50 caracteres).')
        const r = await bancoQuestoesApi.importarTexto({ ...form, texto })
        setResultado(r)
        setTexto('')
      } else if (modo === 'lote') {
        if (arquivos.length === 0) throw new Error('Selecione um ou mais PDFs.')
        const fd = new FormData()
        arquivos.forEach((a) => fd.append('arquivos', a))
        Object.entries(form).forEach(([k, v]) => v && fd.append(k, v))
        const r = await requisicaoMultipart('/banco-questoes/importar-lote', fd)
        setResultadoLote(r)
        setArquivos([])
      } else {
        if (!arquivo) throw new Error('Selecione o PDF da prova.')
        const fd = new FormData()
        fd.append('arquivo', arquivo)
        Object.entries(form).forEach(([k, v]) => v && fd.append(k, v))
        const r = await requisicaoMultipart('/banco-questoes/importar', fd)
        setResultado(r)
        setArquivo(null)
      }
      recarregarCatalogo()
    } catch (err) {
      setErro(err.message)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div className="mt-6 space-y-6">
      <form onSubmit={enviar} className="card border-slate-2">
        <p className="eyebrow">IMPORTAR PROVA REAL</p>
        <p className="mt-1 text-xs text-muted">
          Envie provas públicas de banca. O sistema extrai as questões e as disponibiliza como prova real para os alunos
          cujo concurso combine por órgão, banca ou nível.
        </p>

        {/* Modo de importação */}
        <div className="mt-3 grid grid-cols-3 gap-2">
          {MODOS.map((m) => (
            <button
              type="button"
              key={m.valor}
              onClick={() => setModo(m.valor)}
              className={`rounded-lg border px-3 py-2 text-sm transition ${
                modo === m.valor ? 'border-performance-green bg-performance-green/10 text-performance-green' : 'border-slate-2 text-muted'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <Campo label="Banca" valor={form.banca} aoMudar={(v) => setForm((f) => ({ ...f, banca: v }))} placeholder="Ex: Cebraspe" />
          <Campo label="Órgão" valor={form.orgao} aoMudar={(v) => setForm((f) => ({ ...f, orgao: v }))} placeholder="Ex: Polícia Federal" />
          <Campo label="Cargo" valor={form.cargo} aoMudar={(v) => setForm((f) => ({ ...f, cargo: v }))} placeholder="Ex: Agente" />
          <Campo label="Ano" valor={form.ano} aoMudar={(v) => setForm((f) => ({ ...f, ano: v }))} placeholder="2021" type="number" />
          <label className="block">
            <span className="mb-1.5 block text-xs text-muted">Nível</span>
            <select
              value={form.nivel}
              onChange={(e) => setForm((f) => ({ ...f, nivel: e.target.value }))}
              className="w-full rounded-lg border border-slate-2 bg-obsidian px-3 py-2 text-sm text-offwhite"
            >
              {NIVEIS.map((n) => (
                <option key={n.valor} value={n.valor}>
                  {n.label}
                </option>
              ))}
            </select>
          </label>
          <Campo label="Título" valor={form.titulo} aoMudar={(v) => setForm((f) => ({ ...f, titulo: v }))} placeholder="Ex: PF Agente 2021" />
        </div>

        <Campo
          label="Fonte (URL pública da prova)"
          valor={form.fonteUrl}
          aoMudar={(v) => setForm((f) => ({ ...f, fonteUrl: v }))}
          placeholder="https://..."
          className="mt-3"
        />

        {modo === 'um' && (
          <label className="mt-3 block">
            <span className="mb-1.5 block text-xs text-muted">Arquivo PDF</span>
            <input
              type="file"
              accept="application/pdf"
              onChange={(e) => setArquivo(e.target.files?.[0] ?? null)}
              className="block w-full text-sm text-muted file:mr-3 file:rounded-lg file:border-0 file:bg-slate file:px-3 file:py-2 file:text-offwhite"
            />
          </label>
        )}

        {modo === 'lote' && (
          <label className="mt-3 block">
            <span className="mb-1.5 block text-xs text-muted">PDFs (até 20 de uma vez)</span>
            <input
              type="file"
              accept="application/pdf"
              multiple
              onChange={(e) => setArquivos(Array.from(e.target.files ?? []))}
              className="block w-full text-sm text-muted file:mr-3 file:rounded-lg file:border-0 file:bg-slate file:px-3 file:py-2 file:text-offwhite"
            />
            {arquivos.length > 0 && <p className="mt-1.5 text-xs text-muted">{arquivos.length} arquivo(s) selecionado(s)</p>}
          </label>
        )}

        {modo === 'texto' && (
          <label className="mt-3 block">
            <span className="mb-1.5 block text-xs text-muted">Texto da prova</span>
            <textarea
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              rows={8}
              placeholder="Cole aqui o texto completo da prova (enunciados e alternativas)..."
              className="w-full resize-y rounded-lg border border-slate-2 bg-obsidian px-3 py-2 text-sm text-offwhite placeholder:text-muted focus:border-performance-green/50 focus:outline-none"
            />
          </label>
        )}

        {erro && <p className="mt-3 text-sm text-danger">{erro}</p>}
        {resultado && (
          <div className="mt-3 rounded-lg border border-performance-green/30 bg-performance-green/5 px-3 py-2 text-sm text-performance-green">
            {resultado.totalQuestoes} questões importadas
            {resultado.semGabarito > 0 && ` (${resultado.semGabarito} sem gabarito — revise manualmente)`}.
          </div>
        )}
        {resultadoLote && (
          <div className="mt-3 rounded-lg border border-performance-green/30 bg-performance-green/5 px-3 py-2.5 text-sm">
            <p className="font-semibold text-performance-green">
              {resultadoLote.totalSucesso}/{resultadoLote.totalArquivos} arquivos · {resultadoLote.totalQuestoes} questões
            </p>
            <div className="mt-2 space-y-1">
              {resultadoLote.resultados.map((r, i) => (
                <p key={i} className={`text-xs ${r.ok ? 'text-muted' : 'text-danger'}`}>
                  {r.ok ? `✓ ${r.arquivo}: ${r.totalQuestoes} questões` : `✕ ${r.arquivo}: ${r.erro}`}
                </p>
              ))}
            </div>
          </div>
        )}

        <button type="submit" disabled={enviando} className="btn-primary mt-4 w-full disabled:opacity-60">
          {enviando ? 'Importando e extraindo questões...' : 'Importar prova'}
        </button>
      </form>

      <div className="card border-slate-2">
        <p className="eyebrow">PROVAS NO BANCO</p>
        {!catalogo ? (
          <p className="mt-3 text-xs text-muted">Carregando...</p>
        ) : catalogo.length === 0 ? (
          <p className="mt-3 text-xs text-muted">Nenhuma prova importada ainda.</p>
        ) : (
          <div className="mt-3 space-y-2">
            {catalogo.map((p) => (
              <div key={p.id} className="flex items-center justify-between rounded-lg border border-slate-2 px-3 py-2 text-sm">
                <div>
                  <p className="font-medium text-offwhite">{p.titulo}</p>
                  <p className="font-mono text-[11px] text-muted">
                    {[p.banca, p.orgao, p.ano].filter(Boolean).join(' · ')}
                  </p>
                </div>
                <span className="font-mono text-xs text-performance-green">{p.total_questoes} questões</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

function Campo({ label, valor, aoMudar, placeholder, type = 'text', className = '' }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1.5 block text-xs text-muted">{label}</span>
      <input
        type={type}
        value={valor}
        onChange={(e) => aoMudar(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-lg border border-slate-2 bg-obsidian px-3 py-2 text-sm text-offwhite placeholder:text-muted focus:border-performance-green/50 focus:outline-none"
      />
    </label>
  )
}
