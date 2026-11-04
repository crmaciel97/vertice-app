import { useEffect, useState } from 'react'
import { desempenhoApi } from '../../services/desempenhoApi.js'
import { useConcursos } from '../../hooks/useConcursos.js'
import { Simbolo } from '../../components/Logo.jsx'
import EstadoVazio from '../../components/EstadoVazio.jsx'
import SeletorConcurso from '../../components/SeletorConcurso.jsx'
import GraficoHorasPorDia from './GraficoHorasPorDia.jsx'
import GraficoHorasPorDisciplina from './GraficoHorasPorDisciplina.jsx'
import PlanejadoXRealizadoReal from './PlanejadoXRealizadoReal.jsx'
import GraficoQuestoesPorHora from './GraficoQuestoesPorHora.jsx'
import GraficoClassificacaoAssuntos from './GraficoClassificacaoAssuntos.jsx'
import PainelSimulados from './PainelSimulados.jsx'
import EficienciaPorTecnica from './EficienciaPorTecnica.jsx'
import RelatorioDesempenho from './RelatorioDesempenho.jsx'

const PERIODOS = [
  { valor: '7d', label: '7 dias' },
  { valor: '30d', label: '30 dias' },
  { valor: '90d', label: '90 dias' },
  { valor: 'tudo', label: 'Tudo' },
]

// Aba Desempenho (item 2 do prompt de correção): métricas reais a partir de
// study_sessions gravadas pelo Focus Mode. Sem sessões registradas, esta tela fica
// vazia de verdade — é um estado vazio legítimo (falta dado, não lógica).
export default function Desempenho() {
  const { concursos, concursoSelecionadoId, setConcursoSelecionadoId, carregando: carregandoConcursos } = useConcursos()
  const [periodo, setPeriodo] = useState('30d')
  const [dados, setDados] = useState(null)
  const [carregando, setCarregando] = useState(true)
  const [mostrarRelatorio, setMostrarRelatorio] = useState(false)
  const concursoSelecionado = concursos.find((c) => c.id === concursoSelecionadoId)
  const periodoLabel = PERIODOS.find((p) => p.valor === periodo)?.label ?? periodo

  useEffect(() => {
    if (carregandoConcursos) return
    setCarregando(true)
    desempenhoApi
      .obter(periodo, concursoSelecionadoId)
      .then((d) => setDados(d))
      .catch(() => setDados(null))
      .finally(() => setCarregando(false))
  }, [periodo, concursoSelecionadoId, carregandoConcursos])

  return (
    <div className="mx-auto max-w-5xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="eyebrow">DESEMPENHO</p>
          <h1 className="mt-2 font-display text-3xl font-bold">Seu desempenho detalhado</h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <SeletorConcurso concursos={concursos} valor={concursoSelecionadoId} aoMudar={setConcursoSelecionadoId} />
          <div className="flex gap-1 rounded-lg border border-slate-2 p-1">
            {PERIODOS.map((p) => (
              <button
                key={p.valor}
                onClick={() => setPeriodo(p.valor)}
                className={`rounded-md px-3 py-1.5 text-sm transition ${
                  periodo === p.valor ? 'bg-performance-green/10 text-performance-green' : 'text-muted hover:text-offwhite'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
          {dados && !dados.semDados && (
            <button onClick={() => setMostrarRelatorio(true)} className="btn-secondary px-3 py-1.5 text-sm">
              Exportar PDF
            </button>
          )}
        </div>
      </div>

      {carregando || carregandoConcursos ? (
        <div className="flex h-64 items-center justify-center">
          <Simbolo size={32} className="animate-pulse" />
        </div>
      ) : dados?.semDados ? (
        <div className="mt-6">
          <EstadoVazio
            titulo="Nenhum dado registrado ainda para este concurso"
            descricao="Use o botão COMEÇAR na tela Hoje para iniciar uma sessão de estudo, ou gere/registre um simulado — esta aba ganha vida assim que você tiver dados reais."
          />
        </div>
      ) : (
        <div className="mt-6 grid gap-4 lg:grid-cols-2">
          <PainelSimulados simulados={dados.simulados} />
          <GraficoHorasPorDia dados={dados.horasPorDia} />
          <GraficoHorasPorDisciplina dados={dados.horasPorDisciplina} />
          <PlanejadoXRealizadoReal />
          <GraficoQuestoesPorHora dados={dados.questoesPorHora} />
          <EficienciaPorTecnica dados={dados.eficienciaPorTecnica} />
          <GraficoClassificacaoAssuntos targetExamId={concursoSelecionadoId} />
        </div>
      )}

      {mostrarRelatorio && (
        <RelatorioDesempenho
          dados={dados}
          concurso={concursoSelecionado}
          periodoLabel={periodoLabel}
          aoFechar={() => setMostrarRelatorio(false)}
        />
      )}
    </div>
  )
}
