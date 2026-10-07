import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useCronometro } from '../../hooks/useCronometro.js'
import { studySessionsApi } from '../../services/studySessionsApi.js'
import { Simbolo } from '../../components/Logo.jsx'
import FormularioFechamento from './FormularioFechamento.jsx'

const TIPOS = [
  { valor: 'teoria', label: 'Teoria' },
  { valor: 'videoaula', label: 'Videoaula' },
  { valor: 'pdf', label: 'PDF' },
  { valor: 'lei_seca', label: 'Lei seca' },
  { valor: 'questoes', label: 'Questões' },
  { valor: 'revisao', label: 'Revisão' },
  { valor: 'resumo', label: 'Resumo' },
]

// Sessão de Estudo / Focus Mode (seção 8.7): cronômetro de tempo líquido com pausas,
// vinculado (quando vem do Motor Vértice) a um assunto específico do edital. Ao
// finalizar, os dados voltam para o banco e retroalimentam a próxima priorização.
export default function SessaoEstudo() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const syllabusItemId = params.get('itemId')
  const assuntoNome = params.get('assunto')
  const materiaNome = params.get('materia')

  const cronometro = useCronometro()
  const [tipo, setTipo] = useState('teoria')
  const [sessaoId, setSessaoId] = useState(null)
  const [mostrarFormulario, setMostrarFormulario] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [concluida, setConcluida] = useState(false)

  async function iniciar() {
    const sessao = await studySessionsApi.iniciar(syllabusItemId || undefined, tipo)
    setSessaoId(sessao.id)
    cronometro.iniciar()
  }

  async function confirmarFechamento(dados) {
    setEnviando(true)
    try {
      await studySessionsApi.finalizar(sessaoId, { duracaoLiquidaSegundos: cronometro.segundos, ...dados })
      setConcluida(true)
    } finally {
      setEnviando(false)
    }
  }

  if (concluida) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center py-16 text-center">
        <Simbolo size={40} />
        <h1 className="mt-4 font-display text-2xl font-bold">Sessão registrada.</h1>
        <p className="mt-2 text-sm text-muted">Isso já entra no seu progresso e ajusta a próxima priorização.</p>
        <button onClick={() => navigate('/hoje')} className="btn-primary mt-6">
          Voltar para Hoje
        </button>
      </div>
    )
  }

  if (sessaoId) {
    return (
      <div className="mx-auto max-w-md">
        {(assuntoNome || materiaNome) && (
          <div className="mb-6 text-center">
            <p className="eyebrow justify-center flex">ESTUDANDO</p>
            <h1 className="mt-1 font-display text-xl font-bold">{assuntoNome}</h1>
            {materiaNome && <p className="text-sm text-muted">{materiaNome}</p>}
          </div>
        )}

        <div className="card border-slate-2 text-center">
          <p className="font-mono text-5xl font-bold text-performance-green">{cronometro.formatado}</p>
          <div className="mt-6 flex justify-center gap-3">
            {cronometro.rodando ? (
              <button onClick={cronometro.pausar} className="btn-secondary">
                Pausar
              </button>
            ) : (
              <>
                <button onClick={cronometro.iniciar} className="btn-secondary">
                  Retomar
                </button>
                {cronometro.segundos > 0 && (
                  <button onClick={() => setMostrarFormulario(true)} className="btn-primary">
                    Encerrar e registrar
                  </button>
                )}
              </>
            )}
          </div>
        </div>

        {mostrarFormulario && (
          <div className="mt-6">
            <FormularioFechamento tempoFormatado={cronometro.formatado} aoConfirmar={confirmarFechamento} enviando={enviando} />
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-md">
      <p className="eyebrow">SESSÃO DE ESTUDO</p>
      <h1 className="mt-2 font-display text-2xl font-bold">
        {assuntoNome ? `Estudar: ${assuntoNome}` : 'Nova sessão de estudo'}
      </h1>
      {materiaNome && <p className="mt-1 text-sm text-muted">{materiaNome}</p>}

      <div className="card mt-6 border-slate-2">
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

        <button onClick={iniciar} className="btn-primary mt-6 w-full">
          COMEÇAR
        </button>
      </div>
    </div>
  )
}
