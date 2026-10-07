import { api } from './api.js'

export const syllabusApi = {
  obterEdital: (targetExamId) => api.get(`/syllabus?targetExamId=${targetExamId}`),
  criarOuObterSyllabus: (targetExamId) => api.post('/syllabus', { targetExamId }),
  criarMateria: (syllabusId, nome, pesoEdital) => api.post('/syllabus/materias', { syllabusId, nome, pesoEdital }),
  removerMateria: (id) => api.del(`/syllabus/materias/${id}`),
  criarItem: (syllabusSubjectId, assunto, subassunto) =>
    api.post('/syllabus/itens', { syllabusSubjectId, assunto, subassunto }),
  atualizarItem: (id, dados) => api.put(`/syllabus/itens/${id}`, dados),
  removerItem: (id) => api.del(`/syllabus/itens/${id}`),
}
