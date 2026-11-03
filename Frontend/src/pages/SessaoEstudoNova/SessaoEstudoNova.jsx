import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { studySessionsApi } from '../../services/studySessionsApi.js'
import { Simbolo } from '../../components/Logo.jsx'
import RitualPreEstudo from './RitualPreEstudo.jsx'
import QuadroDosSonhos from './QuadroDosSonhos.jsx'
import SeletorTecnica from './SeletorTecnica.jsx'
import TecnicaEscolhida from './TecnicaEscolhida.jsx'
import PlaylistEmbed from './PlaylistEmbed.jsx'
import CronometroGrande from './CronometroGrande.jsx'
import FormularioFechamento from '../SessaoEstudo/FormularioFechamento.jsx'

const TIPOS = [
  { valor: 'teoria', label: 'Teoria' },
  { valor: 'videoaula', label: 'Videoaula' },
  { valor: 'pdf', label: 'PDF' },
  { valor: 'lei_seca', label: 'Lei seca' },
  { valor: 'questoes', label: 'Questões' },
  { valor: 'revisao', label: 'Revisão' },
  { valor: 'resumo', label: 'Resumo' },
]

const ETAPAS = { RITUAL: 'ritual', CONFIGURAR: 'configurar', CRONOMETRO: 'cronometro', FECHAMENTO: 'fechamento', CONCLUIDO: 'concluido' }

// Nova aba de Sessão de Estudo (item 8/17): ritual pré-estudo → escolha de técnica +
// playlist + Quadro dos Sonhos → cronômetro grande → registro do tempo no banco de horas.
// Toda etapa tem "Voltar" para a anterior; a partir do cronômetro também é possível
// "Descartar sessão" (remove do banco em vez de deixar lixo com duração 0).
export default function SessaoEstudoNova() {
  const navigate = useNavigate()
  // Contexto do assunto priorizado (quando vem do "Hoje" ou do Motor Vértice): vincula
  // a sessão ao syllabus_item certo, para o estudo retroalimentar o motor de priorização.
  const [searchParams] = useSearchParams()
  const itemId = searchParams.get('itemId') || undefined
  const assuntoContexto = searchParams.get('assunto')
  const materiaContexto = searchParams.get('materia')
  const [etapa, setEtapa] = useState(ETAPAS.RITUAL)
  const [tecnica, setTecnica] = useState('pomodoro')
  const [configuracaoTimeboxing, setConfiguracaoTimeboxing] = useState({ focoMinutos: 45, pausaMinutos: 10 })
  const [tipo, setTipo] = useState('teoria')
  const [sessaoId, setSessaoId] = useState(null)
  const [segundosFinais, setSegundosFinais] = useState(0)
  const [enviando, setEnviando] = useState(false)
  const [playlistUrl, setPlaylistUrl] = useState('')
  const [playlistEmbedUrl, setPlaylistEmbedUrl] = useState(null)

  async function iniciarCronometro() {
    // Vincula ao assunto priorizado quando veio contexto (itemId); senão, sessão livre.
    const sessao = await studySessionsApi.iniciar(itemId, tipo, tecnica)
    setSessaoId(sessao.id)
    setEtapa(ETAPAS.CRONOMETRO)
  }

  function aoParar(segundos) {
    setSegundosFinais(segundos)
    setEtapa(ETAPAS.FECHAMENTO)
  }

  async function descartarSessao() {
    if (sessaoId) await studySessionsApi.descartar(sessaoId)
    setSessaoId(null)
    setEtapa(ETAPAS.RITUAL)
  }

  async function confirmarFechamento(dados) {
    setEnviando(true)
    try {
      await studySessionsApi.finalizar(sessaoId, { duracaoLiquidaSegundos: segundosFinais, ...dados })
      setEtapa(ETAPAS.CONCLUIDO)
    } finally {
      setEnviando(false)
    }
  }

  if (etapa === ETAPAS.RITUAL) {
    return (
      <div className="mx-auto max-w-md">
        <div className="flex items-center justify-between">
          <p className="eyebrow">SESSÃO DE ESTUDO</p>
          <button onClick={() => navigate('/hoje')} className="text-xs text-muted hover:text-offwhite">
            ← Voltar
          </button>
        </div>
        <h1 className="mt-2 font-display text-2xl font-bold">Vamos começar</h1>
        <div className="mt-6">
          <RitualPreEstudo aoConcluirRitual={() => setEtapa(ETAPAS.CONFIGURAR)} />
        </div>
      </div>
    )
  }

  if (etapa === ETAPAS.CONFIGURAR) {
    return (
      <div className="mx-auto max-w-md space-y-4">
        <div className="flex items-center justify-between">
          <p className="eyebrow">SESSÃO DE ESTUDO</p>
          <button onClick={() => setEtapa(ETAPAS.RITUAL)} className="text-xs text-muted hover:text-offwhite">
            ← Voltar
          </button>
        </div>
        <h1 className="font-display text-2xl font-bold">Configure sua sessão</h1>

        {assuntoContexto && (
          <div className="rounded-lg border border-performance-green/30 bg-performance-green/5 px-3 py-2.5">
            <p className="font-mono text-[10px] text-muted">ASSUNTO PRIORIZADO PELO MOTOR VÉRTICE</p>
            <p className="mt-0.5 text-sm font-semibold text-performance-green">{assuntoContexto}</p>
            {materiaContexto && <p className="text-xs text-muted">{materiaContexto}</p>}
          </div>
        )}

        <div className="card border-slate-2">
          <p className="mb-2 font-display text-sm font-medium text-offwhite">Tipo de estudo</p>
          <div className="grid grid-cols-2 gap-2">
            {TIPOS.map((t) => (
              <button
                key={t.valor}
                onClick={() => setTipo(t.valor)}
                className={`rounded-lg border px-3 py-2 text-sm transition ${
                  tipo === t.valor ? 'border-performance-green bg-performance-green/10 text-performance-green' : 'border-slate-2 text-muted'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="card border-slate-2">
          <p className="mb-2 font-display text-sm font-medium text-offwhite">Técnica de estudo</p>
          <SeletorTecnica
            valor={tecnica}
            aoMudar={setTecnica}
            configuracaoTimeboxing={configuracaoTimeboxing}
            aoMudarConfiguracaoTimeboxing={setConfiguracaoTimeboxing}
          />
        </div>

        <PlaylistEmbed url={playlistUrl} setUrl={setPlaylistUrl} embedUrl={playlistEmbedUrl} setEmbedUrl={setPlaylistEmbedUrl} />
        <QuadroDosSonhos compacto />

        <button onClick={iniciarCronometro} className="btn-primary w-full">
          COMEÇAR
        </button>
      </div>
    )
  }

  if (etapa === ETAPAS.CRONOMETRO) {
    return (
      <div className="mx-auto max-w-4xl space-y-4">
        <p className="eyebrow">EM ANDAMENTO</p>

        <div className="grid gap-4 lg:grid-cols-2">
          <QuadroDosSonhos compacto />
          <CronometroGrande
            tecnica={tecnica}
            configuracaoTimeboxing={configuracaoTimeboxing}
            aoParar={aoParar}
            aoDescartar={descartarSessao}
          />
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <PlaylistEmbed url={playlistUrl} setUrl={setPlaylistUrl} embedUrl={playlistEmbedUrl} setEmbedUrl={setPlaylistEmbedUrl} />
          <TecnicaEscolhida tecnica={tecnica} configuracaoTimeboxing={configuracaoTimeboxing} />
        </div>
      </div>
    )
  }

  if (etapa === ETAPAS.FECHAMENTO) {
    return (
      <div className="mx-auto max-w-md">
        <div className="mb-4 flex items-center justify-between">
          <p className="eyebrow">SESSÃO DE ESTUDO</p>
          <button onClick={() => setEtapa(ETAPAS.CRONOMETRO)} className="text-xs text-muted hover:text-offwhite">
            ← Voltar ao cronômetro
          </button>
        </div>
        <FormularioFechamento
          tempoFormatado={new Date(segundosFinais * 1000).toISOString().slice(11, 19)}
          aoConfirmar={confirmarFechamento}
          enviando={enviando}
        />
        <button onClick={descartarSessao} className="mt-3 w-full text-center text-xs text-muted hover:text-danger">
          Descartar sessão (não registrar)
        </button>
      </div>
    )
  }

  return (
    <div className="mx-auto flex max-w-md flex-col items-center py-16 text-center">
      <Simbolo size={40} />
      <h1 className="mt-4 font-display text-2xl font-bold">Sessão registrada.</h1>
      <p className="mt-2 text-sm text-muted">Suas horas já entraram no seu banco de horas.</p>
      <div className="mt-6 flex gap-3">
        <button onClick={() => navigate('/hoje')} className="btn-secondary">
          Voltar para Hoje
        </button>
        <button
          onClick={() => {
            setSessaoId(null)
            setSegundosFinais(0)
            setEtapa(ETAPAS.RITUAL)
          }}
          className="btn-primary"
        >
          Nova sessão
        </button>
      </div>
    </div>
  )
}
