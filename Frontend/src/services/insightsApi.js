import { api } from './api.js'

export const insightsApi = {
  cronograma: () => api.get('/insights/cronograma'),
  aplicarCronograma: (blocoIds) => api.post('/insights/cronograma/aplicar', { blocoIds }),
  desempenho: (targetExamId) => api.get(`/insights/desempenho?targetExamId=${targetExamId}`),
}
