import { api } from './api.js'
import { requisicaoMultipart } from './multipart.js'

export const redacaoApi = {
  obterModelo: (targetExamId) => api.get(`/redacao/modelo?targetExamId=${targetExamId}`),
  extrairModelo: (targetExamId, arquivoPdf) => {
    const formData = new FormData()
    formData.append('targetExamId', targetExamId)
    formData.append('arquivo', arquivoPdf)
    return requisicaoMultipart('/redacao/modelo/extrair', formData)
  },

  gerarTema: (targetExamId) => api.post('/redacao/temas/gerar', { targetExamId }),
  listarTemas: (targetExamId) => api.get(`/redacao/temas?targetExamId=${targetExamId}`),

  enviar: ({ targetExamId, essayPromptId, textoDireto, arquivo }) => {
    const formData = new FormData()
    formData.append('targetExamId', targetExamId)
    if (essayPromptId) formData.append('essayPromptId', essayPromptId)
    if (textoDireto) formData.append('textoDireto', textoDireto)
    if (arquivo) formData.append('arquivo', arquivo)
    return requisicaoMultipart('/redacao', formData)
  },
  listar: (targetExamId) => api.get(`/redacao${targetExamId ? `?targetExamId=${targetExamId}` : ''}`),
  obter: (id) => api.get(`/redacao/${id}`),
  remover: (id) => api.del(`/redacao/${id}`),
}
