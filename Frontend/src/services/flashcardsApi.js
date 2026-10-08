import { api } from './api.js'

export const flashcardsApi = {
  gerar: (dados) => api.post('/flashcards/gerar', dados),
  listar: (targetExamId) => api.get(`/flashcards?targetExamId=${targetExamId}`),
  revisar: (id, desempenho) => api.post(`/flashcards/${id}/revisar`, { desempenho }),
  remover: (id) => api.del(`/flashcards/${id}`),
}
