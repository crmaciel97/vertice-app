import { api } from './api.js'
import { requisicaoMultipart } from './multipart.js'

export const dreamBoardApi = {
  obter: () => api.get('/dream-board'),
  atualizarLayout: (layout) => api.put('/dream-board/layout', { layout }),
  uploadFoto: (arquivo, legenda) => {
    const formData = new FormData()
    formData.append('foto', arquivo)
    if (legenda) formData.append('legenda', legenda)
    return requisicaoMultipart('/dream-board/fotos', formData)
  },
  removerFoto: (id) => api.del(`/dream-board/fotos/${id}`),
}
