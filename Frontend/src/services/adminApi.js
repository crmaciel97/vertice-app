import { api } from './api.js'

export const adminApi = {
  relatorio: () => api.get('/admin/relatorio'),

  listarUsuarios: (filtros = {}) => {
    const params = new URLSearchParams()
    if (filtros.busca) params.set('busca', filtros.busca)
    if (filtros.plano) params.set('plano', filtros.plano)
    const query = params.toString()
    return api.get(`/admin/usuarios${query ? `?${query}` : ''}`)
  },
  criarUsuario: (dados) => api.post('/admin/usuarios', dados),
  editarUsuario: (id, dados) => api.put(`/admin/usuarios/${id}`, dados),
  congelarUsuario: (id, congelar) => api.put(`/admin/usuarios/${id}/congelar`, { congelar }),
  excluirUsuario: (id) => api.del(`/admin/usuarios/${id}`),

  listarCupons: () => api.get('/admin/cupons'),
  criarCupom: (dados) => api.post('/admin/cupons', dados),
  atualizarCupom: (id, ativo) => api.put(`/admin/cupons/${id}`, { ativo }),
  removerCupom: (id) => api.del(`/admin/cupons/${id}`),
  aplicarCupom: (id, userId) => api.post(`/admin/cupons/${id}/aplicar`, { userId }),
}
