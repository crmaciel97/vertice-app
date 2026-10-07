import { api } from './api.js'

export const bancoDeHorasApi = {
  obter: () => api.get('/banco-de-horas'),
  planejadoXRealizado: () => api.get('/banco-de-horas/planejado-x-realizado'),
}
