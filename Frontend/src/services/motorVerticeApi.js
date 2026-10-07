import { api } from './api.js'

export const motorVerticeApi = {
  priorizacao: (targetExamId, limite) =>
    api.get(`/motor-vertice/priorizacao?targetExamId=${targetExamId}${limite ? `&limite=${limite}` : ''}`),
  projecao: (targetExamId) => api.get(`/motor-vertice/projecao?targetExamId=${targetExamId}`),
  score: (targetExamId) => api.get(`/motor-vertice/score?targetExamId=${targetExamId}`),
}
