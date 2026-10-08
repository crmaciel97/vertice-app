import { api } from './api.js'

export const bizusApi = {
  listar: (filtros = {}) => {
    const params = new URLSearchParams()
    if (filtros.targetExamId) params.set('targetExamId', filtros.targetExamId)
    if (filtros.disciplina) params.set('disciplina', filtros.disciplina)
    const query = params.toString()
    return api.get(`/bizus${query ? `?${query}` : ''}`)
  },
  criar: (dados) => api.post('/bizus', dados),
  atualizar: (id, dados) => api.put(`/bizus/${id}`, dados),
  remover: (id) => api.del(`/bizus/${id}`),
  sugerir: (dados) => api.post('/bizus/sugerir', dados),
}
