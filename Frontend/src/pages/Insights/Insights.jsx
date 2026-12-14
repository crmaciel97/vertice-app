import { useEffect, useState } from 'react'
import { insightsApi } from '../../services/insightsApi.js'
import { motorVerticeApi } from '../../services/motorVerticeApi.js'
import { useConcursos } from '../../hooks/useConcursos.js'
import { Simbolo } from '../../components/Logo.jsx'
import EstadoVazio from '../../components/EstadoVazio.jsx'
import SeletorConcurso from '../../components/SeletorConcurso.jsx'
import InsightsDesempenho from './InsightsDesempenho.jsx'
import SinteseOrientador from './SinteseOrientador.jsx'
import { Link } from 'react-router-dom'

const DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado']
const CATEGORIA_LABEL = { livre: 'Livre', refeicao: 'Refeição', treino: 'Treino' }

// Item 3 do prompt de correção: sugestão de reduzir blocos flexíveis quando a meta
// semanal está em risco. Nunca aplica sozinho — o usuário escolhe quais blocos aceitar.
export default function Insights() {
  const { concursos, concursoSelecionadoId, setConcursoSelecionadoId } = useConcursos()
  const [insight, setInsight] = useState(null)
  const [carregando, setCarregando] = useState(true)
  const [selecionados, setSelecionados] = useState([])
  const [aplicando, setAplicando] = useState(false)
  const [aplicado, setAplicado] = useState(false)
  const [projecao, setProjecao] = useState(null)
  const [dadosDesempenho, setDadosDesempenho] = useState(null)

  useEffect(() => {
    insightsApi
      .cronograma()
      .then((i) => {
        setInsight(i)
        setSelecionados((i.blocosSugeridos ?? []).map((b) => b.id))
      })
      .catch(() => setInsight(null))
      .finally(() => setCarregando(false))
  }, [])

  useEffect(() => {
    if (concursoSelecionadoId) motorVerticeApi.projecao(concursoSelecionadoId).then(setProjecao)
  }, [concursoSelecionadoId])

  function alternar(id) {
    setSelecionados((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  }

  async function aplicar() {
    setAplicando(true)
    try {
      await insightsApi.aplicarCronograma(selecionados)
      setAplicado(true)
    } finally {
      setAplicando(false)
    }
  }

  if (carregando) {
    return (
      <div className="flex h-full items-center justify-center">
        <Simbolo size={32} className="animate-pulse" />
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-2xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="eyebrow">INSIGHTS</p>
          <h1 className="mt-2 font-display text-3xl font-bold">Otimização do seu estudo</h1>
        </div>
        <SeletorConcurso concursos={concursos} valor={concursoSelecionadoId} aoMudar={setConcursoSelecionadoId} />
      </div>

      <div className="mt-6">
        <SinteseOrientador
          projecao={projecao}
          materiasParaPriorizar={dadosDesempenho?.materiasParaPriorizar ?? []}
          assuntosParados={dadosDesempenho?.assuntosParados ?? []}
          ritmoAbaixoDoPlanejado={projecao?.ritmoAbaixoDoPlanejado ?? false}
        />
      </div>

      {insight.semMeta && (
        <div className="mt-6">
          <EstadoVazio
            titulo="Defina sua meta semanal de horas primeiro"
            descricao="Os insights comparam as horas que você planejou com as que estudou. Ao gerar a agenda no plano de estudos, você informa quantas horas tem por semana."
            acao={
              <Link to="/cronograma" className="btn-secondary">
                Gerar agenda no plano de estudos
              </Link>
            }
          />
        </div>
      )}

      {insight.emRisco === false && (
        <div className="card mt-6 border-performance-green/30 bg-performance-green/5">
          <p className="font-display font-semibold text-performance-green">Você está em dia com sua meta semanal.</p>
          <p className="mt-1 text-sm text-muted">
            {insight.horasEstudadas}h estudadas de {insight.metaSemanal}h planejadas essa semana.
          </p>
        </div>
      )}

      {insight.emRisco && !aplicado && (
        <div className="card mt-6 border-amber/30 bg-amber/5">
          <p className="eyebrow text-amber">META EM RISCO</p>
          <p className="mt-2 text-sm text-offwhite">{insight.mensagem}</p>

          {insight.blocosSugeridos.length > 0 && (
            <>
              <div className="mt-4 space-y-2">
                {insight.blocosSugeridos.map((b) => (
                  <label key={b.id} className="flex items-center gap-2.5 rounded-lg border border-slate-2 px-3 py-2 text-sm">
                    <input
                      type="checkbox"
                      checked={selecionados.includes(b.id)}
                      onChange={() => alternar(b.id)}
                      className="h-4 w-4 rounded accent-performance-green"
                    />
                    <span>
                      {CATEGORIA_LABEL[b.categoria]} · {DIAS[b.diaSemana]} · {b.horaInicio.slice(0, 5)}–{b.horaFim.slice(0, 5)} (
                      {b.duracaoHoras}h)
                    </span>
                  </label>
                ))}
              </div>

              <button
                onClick={aplicar}
                disabled={aplicando || selecionados.length === 0}
                className="btn-primary mt-4 w-full disabled:opacity-60"
              >
                {aplicando ? 'Aplicando...' : `Aplicar sugestão (mover ${selecionados.length} bloco(s) para estudo)`}
              </button>
            </>
          )}
        </div>
      )}

      {aplicado && (
        <div className="card mt-6 border-performance-green/30 bg-performance-green/5 text-center">
          <p className="text-sm text-performance-green">
            Blocos movidos para “Estudo” no seu cronograma. Nada em Trabalho, Sono, Família ou Religião foi tocado.
          </p>
        </div>
      )}

      <InsightsDesempenho targetExamId={concursoSelecionadoId} aoCarregar={setDadosDesempenho} />
    </div>
  )
}
