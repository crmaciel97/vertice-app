import { api } from './api.js'

export const simuladosIaApi = {
  gerar: (dados) => api.post('/mock-exams/gerar', dados),
  responder: (simuladoId, respostas, targetExamId) =>
    api.post(`/mock-exams/${simuladoId}/responder`, { respostas, targetExamId }),
  obterDetalhe: (simuladoId) => api.get(`/mock-exams/${simuladoId}/detalhe`),
}
