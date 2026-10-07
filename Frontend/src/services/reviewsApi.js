import { api } from './api.js'

export const reviewsApi = {
  listar: () => api.get('/reviews'),
  agendar: (syllabusItemId, tipo, diasAPartirDeHoje) =>
    api.post('/reviews', { syllabusItemId, tipo, diasAPartirDeHoje }),
  concluir: (id, desempenho) => api.put(`/reviews/${id}/concluir`, { desempenho }),
}
