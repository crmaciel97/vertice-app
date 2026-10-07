import { api } from './api.js'

export const customCategoriesApi = {
  listar: () => api.get('/custom-categories'),
  criar: (label, corHex) => api.post('/custom-categories', { label, corHex }),
  remover: (id) => api.del(`/custom-categories/${id}`),
}
