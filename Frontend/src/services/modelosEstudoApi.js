import { api } from './api.js'

export const modelosEstudoApi = {
  listar: () => api.get('/modelos-estudo'),
  obterAtual: () => api.get('/modelos-estudo/atual'),
  definir: (modeloEstudo) => api.put('/modelos-estudo/atual', { modeloEstudo }),
  definirProtegido: (blocoId, protegido) => api.put(`/modelos-estudo/protegido/${blocoId}`, { protegido }),
  gerarAgenda: (targetExamId) => api.post('/modelos-estudo/gerar-agenda', { targetExamId }),
}
