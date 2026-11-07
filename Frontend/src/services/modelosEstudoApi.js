import { api } from './api.js'

export const modelosEstudoApi = {
  listar: () => api.get('/modelos-estudo'),
  obterAtual: () => api.get('/modelos-estudo/atual'),
  definir: (modeloEstudo) => api.put('/modelos-estudo/atual', { modeloEstudo }),
  definirProtegido: (blocoId, protegido) => api.put(`/modelos-estudo/protegido/${blocoId}`, { protegido }),
  definirPreferenciasHorario: (preferencias) => api.put('/modelos-estudo/preferencias-horario', preferencias),
  preVisualizar: (targetExamId, horasSemanais) =>
    api.get(`/modelos-estudo/pre-visualizar?targetExamId=${targetExamId}&horasSemanais=${horasSemanais}`),
  gerarAgenda: (targetExamId, horasSemanais) => api.post('/modelos-estudo/gerar-agenda', { targetExamId, horasSemanais }),
  analisarViabilidade: (targetExamId, horasSemana, prazoMeses, modeloEscolhido) =>
    api.post('/modelos-estudo/viabilidade', { targetExamId, horasSemana, prazoMeses, modeloEscolhido }),
  limparAgendaEstudo: () => api.del('/modelos-estudo/agenda-estudo'),
}
