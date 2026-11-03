import { api } from './api.js'

export const simuladosIaApi = {
  gerar: (dados) => api.post('/mock-exams/gerar', dados),
  responder: (simuladoId, respostas, targetExamId, tempoTotalSegundos) =>
    api.post(`/mock-exams/${simuladoId}/responder`, { respostas, targetExamId, tempoTotalSegundos }),
  obterDetalhe: (simuladoId) => api.get(`/mock-exams/${simuladoId}/detalhe`),
}
