import { useEffect, useState } from 'react'
import { simuladosIaApi } from '../../services/simuladosIaApi.js'
import { syllabusApi } from '../../services/syllabusApi.js'
import { bancoQuestoesApi } from '../../services/bancoQuestoesApi.js'

const DIFICULDADES = [
  { valor: 'facil', label: 'Fácil' },
  { valor: 'medio', label: 'Médio' },
  { valor: 'dificil', label: 'Difícil' },
]

// Dois modos (item 4 do prompt de correção): "por dificuldade" (assuntos das
// disciplinas escolhidas) ou "só conteúdo já estudado" (filtra assuntos com status !=
// nao_iniciado). Ambos chamam POST /mock-exams/gerar no Backend.
export default function SimuladoGerarForm({ concursoId, aoGerar }) {
  const [fonte, setFonte] = useState('ia') // 'reais' | 'ia'
  const [disponiveis, setDisponiveis] = useState(null)
  const [escopoReais, setEscopoReais] = useState('todas') // 'concurso' | 'todas'
  const [modo, setModo] = useState('dificuldade')
  const [dificuldade, setDificuldade] = useState('medio')
  const [quantidade, setQuantidade] = useState(10)
  const [materias, setMaterias] = useState([])
  const [disciplinaIds, setDisciplinaIds] = useState([])
  const [correcao, setCorrecao] = useState('imediata') // 'imediata' (treino) | 'final' (prova)
  const [gerando, setGerando] = useState(false)
  const [erro, setErro] = useState('')

  useEffect(() => {
    if (!concursoId) return
    syllabusApi.obterEdital(concursoId).then(({ materias }) => setMaterias(materias))
    // Descobre quantas questões REAIS existem para este concurso (do concurso + similares).
    bancoQuestoesApi
      .disponiveis(concursoId)
      .then((d) => {
        setDisponiveis(d.contagem)
        // Se houver banco real, já sugere começar por ele.
        if (d.contagem?.total > 0) setFonte('reais')
      })
      .catch(() => setDisponiveis({ total: 0, doConcurso: 0, mesmaBanca: 0, nivelSimilar: 0 }))
  }, [concursoId])

  function alternarDisciplina(id) {
    setDisciplinaIds((prev) => (prev.includes(id) ? prev.filter((d) => d !== id) : [...prev, id]))
  }

  async function gerar(e) {
    e.preventDefault()
    setErro('')
    setGerando(true)
    try {
      let resultado
      if (fonte === 'reais') {
        // Simulado montado com questões de PROVA REAL (sem consumir créditos de IA).
        resultado = await bancoQuestoesApi.montarSimulado({
          targetExamId: concursoId,
          quantidade: Number(quantidade),
          somenteConcurso: escopoReais === 'concurso',
        })
      } else {
        resultado = await simuladosIaApi.gerar({
          targetExamId: concursoId,
          modo,
          quantidade: Number(quantidade),
          dificuldade,
          disciplinaIds: disciplinaIds.length > 0 ? disciplinaIds : undefined,
        })
      }
      aoGerar({ ...resultado, correcao })
    } catch (err) {
      setErro(err.message)
    } finally {
      setGerando(false)
    }
  }

  return (
    <form onSubmit={gerar} className="card border-slate-2">
      <p className="eyebrow">MONTAR SIMULADO</p>

      {/* Seletor de FONTE das questões: provas reais (do concurso + similares) ou IA. */}
      <div className="mt-4 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setFonte('reais')}
          className={`rounded-lg border px-3 py-2.5 text-left text-sm transition ${
            fonte === 'reais' ? 'border-performance-green bg-performance-green/10 text-performance-green' : 'border-slate-2 text-muted'
          }`}
        >
          <span className="block font-semibold">Provas reais</span>
          <span className="block text-[11px] opacity-80">
            {disponiveis === null
              ? 'verificando banco...'
              : disponiveis.total > 0
                ? `${disponiveis.total} questões disponíveis`
                : 'banco ainda vazio'}
          </span>
        </button>
        <button
          type="button"
          onClick={() => setFonte('ia')}
          className={`rounded-lg border px-3 py-2.5 text-left text-sm transition ${
            fonte === 'ia' ? 'border-electric-cyan bg-electric-cyan/10 text-electric-cyan' : 'border-slate-2 text-muted'
          }`}
        >
          <span className="block font-semibold">Gerar por IA</span>
          <span className="block text-[11px] opacity-80">questões de treino, ilimitadas</span>
        </button>
      </div>

      {/* Escopo das provas reais */}
      {fonte === 'reais' && (
        <div className="mt-3 rounded-lg border border-slate-2 bg-obsidian/40 p-3">
          {disponiveis && disponiveis.total > 0 ? (
            <>
              <div className="grid grid-cols-3 gap-2 text-center text-[11px]">
                <div>
                  <p className="font-mono text-lg font-bold text-performance-green">{disponiveis.doConcurso}</p>
                  <p className="text-muted">do seu concurso</p>
                </div>
                <div>
                  <p className="font-mono text-lg font-bold text-electric-cyan">{disponiveis.mesmaBanca}</p>
                  <p className="text-muted">mesma banca</p>
                </div>
                <div>
                  <p className="font-mono text-lg font-bold text-amber">{disponiveis.nivelSimilar}</p>
                  <p className="text-muted">nível similar</p>
                </div>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setEscopoReais('todas')}
                  className={`rounded-lg border px-2 py-1.5 text-xs transition ${
                    escopoReais === 'todas' ? 'border-performance-green text-performance-green' : 'border-slate-2 text-muted'
                  }`}
                >
                  Concurso + similares
                </button>
                <button
                  type="button"
                  onClick={() => setEscopoReais('concurso')}
                  className={`rounded-lg border px-2 py-1.5 text-xs transition ${
                    escopoReais === 'concurso' ? 'border-performance-green text-performance-green' : 'border-slate-2 text-muted'
                  }`}
                >
                  Só do meu concurso
                </button>
              </div>
            </>
          ) : (
            <p className="text-xs text-muted">
              O banco de provas reais deste concurso ainda está sendo alimentado. Enquanto isso, gere questões de treino por
              IA — elas vêm marcadas como geradas, nunca como prova real.
            </p>
          )}
        </div>
      )}

      {/* Opções específicas da geração por IA (modo/dificuldade) */}
      {fonte === 'ia' && (
      <>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setModo('dificuldade')}
          className={`rounded-lg border px-3 py-2 text-sm transition ${
            modo === 'dificuldade' ? 'border-performance-green bg-performance-green/10 text-performance-green' : 'border-slate-2 text-muted'
          }`}
        >
          Por dificuldade
        </button>
        <button
          type="button"
          onClick={() => setModo('conteudo_estudado')}
          className={`rounded-lg border px-3 py-2 text-sm transition ${
            modo === 'conteudo_estudado' ? 'border-performance-green bg-performance-green/10 text-performance-green' : 'border-slate-2 text-muted'
          }`}
        >
          Só conteúdo estudado
        </button>
      </div>

      {materias.length > 0 && (
        <div className="mt-4">
          <span className="mb-1.5 block text-xs text-muted">
            Disciplinas (deixe todas desmarcadas para incluir o edital inteiro)
          </span>
          <div className="flex flex-wrap gap-2">
            {materias.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => alternarDisciplina(m.id)}
                className={`rounded-full border px-3 py-1 text-xs transition ${
                  disciplinaIds.includes(m.id)
                    ? 'border-electric-cyan bg-electric-cyan/10 text-electric-cyan'
                    : 'border-slate-2 text-muted'
                }`}
              >
                {m.nome}
              </button>
            ))}
          </div>
        </div>
      )}

      {modo === 'dificuldade' && (
        <label className="mt-4 block">
          <span className="mb-1.5 block text-xs text-muted">Nível</span>
          <select
            value={dificuldade}
            onChange={(e) => setDificuldade(e.target.value)}
            className="w-full rounded-lg border border-slate-2 bg-obsidian px-3 py-2 text-sm text-offwhite"
          >
            {DIFICULDADES.map((d) => (
              <option key={d.valor} value={d.valor}>
                {d.label}
              </option>
            ))}
          </select>
        </label>
      )}
      </>
      )}

      {/* Quantidade vale para as duas fontes. */}
      <label className="mt-4 block">
        <span className="mb-1.5 block text-xs text-muted">Quantidade de questões</span>
        <input
          type="number"
          min="5"
          max="50"
          value={quantidade}
          onChange={(e) => setQuantidade(e.target.value)}
          className="w-full rounded-lg border border-slate-2 bg-obsidian px-3 py-2 text-sm text-offwhite"
        />
      </label>

      {/* Quando corrigir: questão a questão (treino, erros vão sozinhos ao caderno) ou no fim (prova). */}
      <fieldset className="mt-4">
        <legend className="mb-1.5 block text-xs text-muted">Correção</legend>
        <div className="grid grid-cols-2 gap-2">
          {[
            { valor: 'imediata', titulo: 'A cada questão', texto: 'erros vão ao caderno' },
            { valor: 'final', titulo: 'No fim', texto: 'como no dia da prova' },
          ].map((o) => (
            <button
              key={o.valor}
              type="button"
              aria-pressed={correcao === o.valor}
              onClick={() => setCorrecao(o.valor)}
              className={`rounded-lg border px-3 py-2 text-left text-sm transition ${
                correcao === o.valor ? 'border-performance-green bg-performance-green/10 text-performance-green' : 'border-slate-2 text-muted'
              }`}
            >
              <span className="block font-semibold">{o.titulo}</span>
              <span className="block text-[11px] opacity-80">{o.texto}</span>
            </button>
          ))}
        </div>
      </fieldset>

      {erro && <p className="mt-3 text-sm text-danger">{erro}</p>}

      <button type="submit" disabled={gerando} className="btn-primary mt-4 w-full disabled:opacity-60">
        {gerando
          ? fonte === 'reais'
            ? 'Montando com provas reais...'
            : 'Gerando questões com IA...'
          : fonte === 'reais'
            ? 'Montar simulado com provas reais'
            : `Gerar simulado por IA (${quantidade} créditos)`}
      </button>
    </form>
  )
}
