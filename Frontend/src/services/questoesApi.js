import { api } from './api.js'

export const questoesApi = {
  contagem: (desde) => api.get(`/questoes/contagem${desde ? `?desde=${desde}` : ''}`),
}
