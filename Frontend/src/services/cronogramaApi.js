import { api } from './api.js'

export const cronogramaApi = {
  listar: () => api.get('/cronograma'),
  criar: (diaSemana, horaInicio, horaFim, categoria, detalhe = {}) =>
    api.post('/cronograma', {
      diaSemana,
      horaInicio,
      horaFim,
      categoria,
      syllabusItemId: detalhe.syllabusItemId,
      syllabusSubjectId: detalhe.syllabusSubjectId,
      tipoAtividade: detalhe.tipoAtividade,
    }),
  remover: (id) => api.del(`/cronograma/${id}`),
}
