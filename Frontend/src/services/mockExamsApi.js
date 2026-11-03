import { api } from './api.js'

export const mockExamsApi = {
  listar: (targetExamId) => api.get(targetExamId ? `/mock-exams?targetExamId=${targetExamId}` : '/mock-exams'),
  criar: (dados) => api.post('/mock-exams', dados),
  remover: (id) => api.del(`/mock-exams/${id}`),
  ranking: (targetExamId) => api.get(`/mock-exams/ranking?targetExamId=${targetExamId}`),
}
