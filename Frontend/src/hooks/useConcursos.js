import { useEffect, useState } from 'react'
import { targetExamsApi } from '../services/targetExamsApi.js'

// Carrega os concursos-alvo ativos do usuário e mantém qual está selecionado —
// usado por toda tela que depende de "qual concurso estou vendo agora"
// (Edital, Cronograma, Simulados, Calendário de Provas).
export function useConcursos() {
  const [concursos, setConcursos] = useState([])
  const [concursoSelecionadoId, setConcursoSelecionadoId] = useState(null)
  const [carregando, setCarregando] = useState(true)

  useEffect(() => {
    targetExamsApi
      .listar()
      .then((lista) => {
        setConcursos(lista)
        if (lista.length > 0) setConcursoSelecionadoId(lista[0].id)
      })
      .finally(() => setCarregando(false))
  }, [])

  const concursoSelecionado = concursos.find((c) => c.id === concursoSelecionadoId) ?? null

  return { concursos, concursoSelecionado, concursoSelecionadoId, setConcursoSelecionadoId, carregando }
}
