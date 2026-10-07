import { api } from './api.js'

export const rewardsApi = {
  listar: () => api.get('/rewards'),
  criar: (dados) => api.post('/rewards', dados),
  remover: (id) => api.del(`/rewards/${id}`),
}
