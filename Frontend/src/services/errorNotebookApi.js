import { api } from './api.js'

export const errorNotebookApi = {
  listar: () => api.get('/error-notebook'),
  insights: () => api.get('/error-notebook/insights'),
  criar: (dados) => api.post('/error-notebook', dados),
  atualizar: (id, dados) => api.put(`/error-notebook/${id}`, dados),
  remover: (id) => api.del(`/error-notebook/${id}`),
}
