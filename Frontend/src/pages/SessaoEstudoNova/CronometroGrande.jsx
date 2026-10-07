import { useEffect } from 'react'
import { useCronometro } from '../../hooks/useCronometro.js'
import { usePomodoro } from '../../hooks/usePomodoro.js'

const LABEL_FASE = { foco: 'FOCO', pausa: 'PAUSA' }

// Cronômetro de tamanho grande (item 17) com iniciar/retomar/pausar/parar/descartar.
// Para Pomodoro/52-17, mostra a fase atual (foco/pausa) por cima do tempo total.
export default function CronometroGrande({ tecnica, configuracaoTimeboxing, aoParar, aoDescartar }) {
  const cronometro = useCronometro()
  const pomodoro = usePomodoro(tecnica, configuracaoTimeboxing)

  useEffect(() => {
    if (!pomodoro.ativo) return
    const id = setInterval(() => pomodoro.tick(cronometro.rodando), 1000)
    return () => clearInterval(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cronometro.rodando, pomodoro.ativo, pomodoro.fase])

  return (
    <div className="card border-slate-2 text-center">
      {pomodoro.ativo && (
        <div className="mb-2">
          <span
            className={`rounded-full px-3 py-1 font-mono text-xs ${
              pomodoro.fase === 'foco' ? 'bg-performance-green/10 text-performance-green' : 'bg-electric-cyan/10 text-electric-cyan'
            }`}
          >
            {LABEL_FASE[pomodoro.fase]} · {pomodoro.formatadoRestante} · ciclo {pomodoro.ciclosCompletos + 1}
          </span>
        </div>
      )}

      <p className="font-mono text-6xl font-bold text-performance-green sm:text-7xl">{cronometro.formatado}</p>
      <p className="mt-1 text-xs text-muted">tempo total líquido</p>

      <div className="mt-6 flex justify-center gap-3">
        {!cronometro.rodando && cronometro.segundos === 0 && (
          <button onClick={cronometro.iniciar} className="btn-primary px-8">
            Iniciar
          </button>
        )}
        {cronometro.rodando && (
          <>
            <button onClick={cronometro.pausar} className="btn-secondary px-8">
              Pausar
            </button>
            <button onClick={() => aoParar(cronometro.segundos)} className="btn-primary px-8">
              Parar e registrar
            </button>
          </>
        )}
        {!cronometro.rodando && cronometro.segundos > 0 && (
          <>
            <button onClick={cronometro.iniciar} className="btn-secondary px-8">
              Retomar
            </button>
            <button onClick={() => aoParar(cronometro.segundos)} className="btn-primary px-8">
              Parar e registrar
            </button>
          </>
        )}
      </div>

      <button onClick={aoDescartar} className="mt-4 text-xs text-muted hover:text-danger">
        Descartar sessão
      </button>
    </div>
  )
}
