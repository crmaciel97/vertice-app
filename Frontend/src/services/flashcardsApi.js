import { api } from './api.js'
import { requisicaoMultipart } from './multipart.js'

export const flashcardsApi = {
  // Sempre manda multipart (mesmo sem arquivo) pra simplificar: o backend aceita
  // req.file ausente normalmente, e assim não precisamos de dois caminhos no controller.
  gerar: ({ targetExamId, disciplinaIds, quantidade, arquivoProvasAnteriores }) => {
    const formData = new FormData()
    formData.append('targetExamId', targetExamId)
    formData.append('quantidade', String(quantidade))
    if (disciplinaIds?.length) formData.append('disciplinaIds', JSON.stringify(disciplinaIds))
    if (arquivoProvasAnteriores) formData.append('arquivo', arquivoProvasAnteriores)
    return requisicaoMultipart('/flashcards/gerar', formData)
  },
  listar: (targetExamId) => api.get(`/flashcards?targetExamId=${targetExamId}`),
  criar: ({ targetExamId, frente, verso, syllabusSubjectId }) =>
    api.post('/flashcards', { targetExamId, frente, verso, syllabusSubjectId }),
  revisar: (id, desempenho) => api.post(`/flashcards/${id}/revisar`, { desempenho }),
  remover: (id) => api.del(`/flashcards/${id}`),
}
