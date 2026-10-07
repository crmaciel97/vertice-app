import { api } from './api.js'

export const targetExamsApi = {
  listar: () => api.get('/target-exams'),
  criar: (dados) => api.post('/target-exams', dados),
  atualizar: (id, dados) => api.put(`/target-exams/${id}`, dados),
  desativar: (id) => api.del(`/target-exams/${id}`),
}
