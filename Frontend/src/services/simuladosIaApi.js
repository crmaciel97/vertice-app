import { api } from './api.js'

export const simuladosIaApi = {
  gerar: (dados) => api.post('/mock-exams/gerar', dados),
  responder: (simuladoId, respostas, targetExamId, tempoTotalSegundos, registrarErros = false) =>
    api.post(`/mock-exams/${simuladoId}/responder`, { respostas, targetExamId, tempoTotalSegundos, registrarErros }),
  // Correção imediata de uma questão durante a sessão (não grava nada).
  conferir: (simuladoId, questionId, respostaDada) =>
    api.post(`/mock-exams/${simuladoId}/conferir`, { questionId, respostaDada }),
  obterDetalhe: (simuladoId) => api.get(`/mock-exams/${simuladoId}/detalhe`),
}
