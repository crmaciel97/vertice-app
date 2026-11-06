import { api } from './api.js'

export const examCalendarApi = {
  listar: () => api.get('/exam-calendar'),
  criar: (dados) => api.post('/exam-calendar', dados),
  remover: (id) => api.del(`/exam-calendar/${id}`),
  criarItemChecklist: (examCalendarEntryId, descricao, prazo) =>
    api.post('/exam-calendar/checklist', { examCalendarEntryId, descricao, prazo }),
  // concluido e/ou prazo (envie só o que mudou; prazo null limpa a data).
  atualizarItemChecklist: (id, dados) => api.put(`/exam-calendar/checklist/${id}`, dados),
  removerItemChecklist: (id) => api.del(`/exam-calendar/checklist/${id}`),
}
