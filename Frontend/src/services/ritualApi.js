import { api } from './api.js'

export const ritualApi = {
  listar: () => api.get('/ritual'),
  criar: (descricao) => api.post('/ritual', { descricao }),
  remover: (id) => api.del(`/ritual/${id}`),
  concluir: (ritualItemId, studySessionId) => api.post('/ritual/concluir', { ritualItemId, studySessionId }),
}
