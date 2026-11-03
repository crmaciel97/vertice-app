import { api } from './api.js'

export const studySessionsApi = {
  iniciar: (syllabusItemId, tipo, tecnica) => api.post('/study-sessions', { syllabusItemId, tipo, tecnica }),
  finalizar: (id, dados) => api.put(`/study-sessions/${id}/finalizar`, dados),
  descartar: (id) => api.del(`/study-sessions/${id}`),
  listarRecentes: () => api.get('/study-sessions'),
  sequencia: () => api.get('/study-sessions/sequencia'),
}
