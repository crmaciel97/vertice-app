import { api } from './api.js'

export const goalsApi = {
  listar: () => api.get('/goals'),
  criar: (dados) => api.post('/goals', dados),
  remover: (id) => api.del(`/goals/${id}`),
}
