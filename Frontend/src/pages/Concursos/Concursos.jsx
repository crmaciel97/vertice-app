import { useEffect, useState } from 'react'
import { targetExamsApi } from '../../services/targetExamsApi.js'
import { Simbolo } from '../../components/Logo.jsx'
import EstadoVazio from '../../components/EstadoVazio.jsx'
import CardConcurso from './CardConcurso.jsx'
import NovoConcursoForm from './NovoConcursoForm.jsx'

// Múltiplos concursos (seção 8.16): cada um com seu próprio edital, isolado por
// target_exam_id — as disciplinas de um concurso nunca aparecem misturadas com as de
// outro. O onboarding cria o primeiro; aqui o usuário adiciona os demais.
export default function Concursos() {
  const [concursos, setConcursos] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [criando, setCriando] = useState(false)

  useEffect(() => {
    targetExamsApi.listar().then((lista) => {
      setConcursos(lista)
      setCarregando(false)
    })
  }, [])

  function aoCriar(novo) {
    setConcursos((prev) => [...prev, novo])
    setCriando(false)
  }

  function aoDesativar(id) {
    setConcursos((prev) => prev.filter((c) => c.id !== id))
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
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="eyebrow">CONCURSOS</p>
          <h1 className="mt-2 font-display text-3xl font-bold">Seus concursos ativos</h1>
        </div>
        {!criando && (
          <button onClick={() => setCriando(true)} className="btn-primary">
            + Novo concurso
          </button>
        )}
      </div>

      {criando && (
        <div className="mt-6">
          <NovoConcursoForm aoCriar={aoCriar} aoCancelar={() => setCriando(false)} />
        </div>
      )}

      <div className="mt-6 space-y-4">
        {concursos.map((c) => (
          <CardConcurso key={c.id} concurso={c} aoDesativar={aoDesativar} />
        ))}
      </div>

      {concursos.length === 0 && !criando && (
        <div className="mt-6">
          <EstadoVazio
            titulo="Nenhum concurso cadastrado ainda"
            descricao="Adicione um concurso-alvo para começar a montar o edital, cronograma e simulados dele."
            acao={
              <button onClick={() => setCriando(true)} className="btn-primary">
                + Novo concurso
              </button>
            }
          />
        </div>
      )}
    </div>
  )
}
