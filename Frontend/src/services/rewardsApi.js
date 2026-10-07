import { api } from './api.js'

export const rewardsApi = {
  listar: () => api.get('/rewards'),
  extrato: () => api.get('/rewards/extrato'),
  criar: (dados) => api.post('/rewards', dados),
  remover: (id) => api.del(`/rewards/${id}`),
  resgatar: (id) => api.post(`/rewards/${id}/resgatar`, {}),
}
