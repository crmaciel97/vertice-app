import { api } from './api.js'

export const bancoQuestoesApi = {
  // Quantas questões reais existem para o concurso do aluno, por procedência.
  disponiveis: (targetExamId) => api.get(`/banco-questoes/disponiveis?targetExamId=${targetExamId}`),
  // Busca questões reais relevantes. somenteConcurso=true restringe às provas antigas
  // do próprio concurso; caso contrário inclui bancas/níveis similares.
  buscar: ({ targetExamId, limite = 30, somenteConcurso = false, disciplinas }) => {
    const p = new URLSearchParams({ targetExamId, limite: String(limite), somenteConcurso: String(somenteConcurso) })
    if (disciplinas?.length) p.set('disciplinas', disciplinas.join(','))
    return api.get(`/banco-questoes/buscar?${p.toString()}`)
  },
  // Monta um simulado a partir de questões reais (mesmo contrato do simulado por IA).
  montarSimulado: ({ targetExamId, quantidade, somenteConcurso, disciplinas }) =>
    api.post('/banco-questoes/montar-simulado', { targetExamId, quantidade, somenteConcurso, disciplinas }),
  // Admin: importar prova como texto colado (sem PDF).
  importarTexto: (dados) => api.post('/banco-questoes/importar-texto', dados),
  // Admin: catálogo de provas importadas e upload de uma nova.
  catalogo: () => api.get('/banco-questoes/catalogo'),
}
