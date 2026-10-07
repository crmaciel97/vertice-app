import { api } from './api.js'

export const examCalendarApi = {
  listar: () => api.get('/exam-calendar'),
  criar: (dados) => api.post('/exam-calendar', dados),
  remover: (id) => api.del(`/exam-calendar/${id}`),
  criarItemChecklist: (examCalendarEntryId, descricao, prazo) =>
    api.post('/exam-calendar/checklist', { examCalendarEntryId, descricao, prazo }),
  atualizarItemChecklist: (id, concluido) => api.put(`/exam-calendar/checklist/${id}`, { concluido }),
  removerItemChecklist: (id) => api.del(`/exam-calendar/checklist/${id}`),
}
