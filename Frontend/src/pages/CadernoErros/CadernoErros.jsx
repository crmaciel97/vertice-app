import { useEffect, useState } from 'react'
import { errorNotebookApi } from '../../services/errorNotebookApi.js'
import { Simbolo } from '../../components/Logo.jsx'
import EstadoVazio from '../../components/EstadoVazio.jsx'
import CardErro from './CardErro.jsx'
import { Link } from 'react-router-dom'

const MOTIVO_LABEL = {
  nao_sabia: 'Não sabia',
  esqueci: 'Esqueci',
  confundi_conceitos: 'Confundi conceitos',
  interpretacao: 'Interpretação',
  calculo: 'Cálculo',
  desatencao: 'Desatenção',
  chute: 'Chute',
  estrategia: 'Estratégia',
  nao_informado: 'motivo não informado',
}

const FILTROS = [
  { valor: 'ativos', label: 'A superar' },
  { valor: 'pendente', label: 'Pendentes' },
  { valor: 'revisando', label: 'Revisando' },
  { valor: 'dominado', label: 'Dominados' },
  { valor: 'todos', label: 'Todos' },
]

// Caderno de Erros Inteligente (seção 8.10): insights do tipo "42% dos seus erros em
// Português são de interpretação" — calculado no Backend a partir dos registros reais.
export default function CadernoErros() {
  const [registros, setRegistros] = useState([])
  const [insights, setInsights] = useState(null)
  const [carregando, setCarregando] = useState(true)
  const [filtro, setFiltro] = useState('ativos')

  useEffect(() => {
    Promise.all([errorNotebookApi.listar(), errorNotebookApi.insights()]).then(([r, i]) => {
      setRegistros(r)
      setInsights(i)
      setCarregando(false)
    })
  }, [])

  async function remover(id) {
    await errorNotebookApi.remover(id)
    setRegistros((prev) => prev.filter((r) => r.id !== id))
  }

  function aoAtualizar(atualizado) {
    setRegistros((prev) => prev.map((r) => (r.id === atualizado.id ? atualizado : r)))
  }

  if (carregando) {
    return (
      <div className="flex h-full items-center justify-center">
        <Simbolo size={32} className="animate-pulse" />
      </div>
    )
  }

  const total = registros.length
  const pendentes = registros.filter((r) => (r.status ?? 'pendente') === 'pendente').length
  const revisando = registros.filter((r) => r.status === 'revisando').length
  const dominados = registros.filter((r) => r.status === 'dominado').length
  const semMotivo = registros.filter((r) => !MOTIVO_LABEL[r.motivo_erro] || r.motivo_erro === 'nao_informado').length

  // Insights que agregam pelo menos a maioria por um motivo REAL (ignora os "nao_informado",
  // que não ensinam nada) — assim o card para de dizer "100% dos seus erros são de
  // nao_informado", que só confundia o aluno.
  const insightsUteis = (insights?.porDisciplina ?? []).filter(
    (d) => d.motivoPrincipal && d.motivoPrincipal !== 'nao_informado' && MOTIVO_LABEL[d.motivoPrincipal],
  )

  const visiveis = registros.filter((r) => {
    const s = r.status ?? 'pendente'
    if (filtro === 'todos') return true
    if (filtro === 'ativos') return s !== 'dominado'
    return s === filtro
  })

  return (
    <div className="mx-auto max-w-2xl">
      <p className="eyebrow">CADERNO DE ERROS</p>
      <h1 className="mt-2 font-display text-3xl font-bold">Seus erros, organizados</h1>
      <p className="mt-2 text-sm text-muted">
        Cada erro aqui é uma questão que você já pode transformar em acerto. Classifique o motivo, revise e marque como
        dominado quando tiver certeza.
      </p>

      {total > 0 && (
        <div className="mt-5 grid grid-cols-3 gap-2 sm:grid-cols-4">
          <div className="card border-slate-2 py-3 text-center">
            <p className="font-mono text-2xl font-bold text-offwhite">{total}</p>
            <p className="text-[11px] text-muted">registrados</p>
          </div>
          <div className="card border-amber/30 bg-amber/5 py-3 text-center">
            <p className="font-mono text-2xl font-bold text-amber">{pendentes + revisando}</p>
            <p className="text-[11px] text-muted">a superar</p>
          </div>
          <div className="card border-performance-green/30 bg-performance-green/5 py-3 text-center">
            <p className="font-mono text-2xl font-bold text-performance-green">{dominados}</p>
            <p className="text-[11px] text-muted">dominados</p>
          </div>
          <div className="card border-slate-2 py-3 text-center">
            <p className="font-mono text-2xl font-bold text-offwhite">{total > 0 ? Math.round((dominados / total) * 100) : 0}%</p>
            <p className="text-[11px] text-muted">superados</p>
          </div>
        </div>
      )}

      {insightsUteis.length > 0 && (
        <div className="mt-6 space-y-3">
          <p className="eyebrow">PADRÕES QUE APARECEM NOS SEUS ERROS</p>
          {insightsUteis.map((d) => (
            <div key={d.disciplina} className="card border-electric-cyan/20 bg-electric-cyan/5">
              <p className="text-sm">
                <span className="font-display font-semibold text-electric-cyan">{d.percentualMotivoPrincipal}%</span> dos seus
                erros em <span className="font-medium">{d.disciplina}</span> são de{' '}
                <span className="font-medium">{MOTIVO_LABEL[d.motivoPrincipal]}</span>.
              </p>
            </div>
          ))}
        </div>
      )}

      {semMotivo > 0 && (
        <div className="mt-4 rounded-lg border border-amber/20 bg-amber/5 px-3 py-2.5 text-xs text-amber">
          {semMotivo} {semMotivo === 1 ? 'erro está' : 'erros estão'} sem motivo classificado. Abra cada um e diga por que
          errou — é isso que faz o Vértice achar seus padrões e priorizar o que revisar.
        </div>
      )}

      {total > 0 && (
        <div className="mt-6 flex flex-wrap gap-2">
          {FILTROS.map((f) => {
            const n =
              f.valor === 'todos'
                ? total
                : f.valor === 'ativos'
                  ? pendentes + revisando
                  : f.valor === 'pendente'
                    ? pendentes
                    : f.valor === 'revisando'
                      ? revisando
                      : dominados
            return (
              <button
                key={f.valor}
                onClick={() => setFiltro(f.valor)}
                className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                  filtro === f.valor ? 'border-performance-green bg-performance-green/10 text-performance-green' : 'border-slate-2 text-muted'
                }`}
              >
                {f.label} <span className="font-mono opacity-70">{n}</span>
              </button>
            )
          })}
        </div>
      )}

      <div className="mt-4 space-y-2">
        {visiveis.map((r) => (
          <CardErro key={r.id} registro={r} aoRemover={remover} aoAtualizar={aoAtualizar} />
        ))}
      </div>

      {total > 0 && visiveis.length === 0 && (
        <p className="mt-6 text-center text-sm text-muted">Nenhum erro neste filtro.</p>
      )}

      {registros.length === 0 && (
        <div className="mt-6">
          <EstadoVazio
            titulo="Nenhum erro registrado ainda"
            descricao="Resolva questões com correção a cada questão: o que você errar entra aqui sozinho, com revisão marcada para o dia seguinte."
            acao={
              <Link to="/simulados" className="btn-primary">
                Resolver questões
              </Link>
            }
          />
        </div>
      )}
    </div>
  )
}
