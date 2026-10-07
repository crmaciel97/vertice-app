import { api } from './api.js'

export const desempenhoApi = {
  obter: (periodo = '30d', targetExamId) =>
    api.get(`/desempenho?periodo=${periodo}${targetExamId ? `&targetExamId=${targetExamId}` : ''}`),
}
