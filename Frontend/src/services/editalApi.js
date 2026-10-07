import { supabase } from './supabaseClient.js'
import { api } from './api.js'

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3333'

// Upload multipart precisa de fetch cru (o wrapper api.js manda Content-Type json fixo).
async function requisicaoMultipart(caminho, formData) {
  const { data } = await supabase.auth.getSession()
  const token = data.session?.access_token

  const resposta = await fetch(`${API_URL}${caminho}`, {
    method: 'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: formData,
  })

  const corpo = await resposta.json().catch(() => null)
  if (!resposta.ok) throw new Error(corpo?.erro ?? `Erro na requisição (${resposta.status})`)
  return corpo
}

export const editalApi = {
  upload: (targetExamId, arquivo) => {
    const formData = new FormData()
    formData.append('targetExamId', targetExamId)
    formData.append('arquivo', arquivo)
    return requisicaoMultipart('/edital/upload', formData)
  },
  confirmarExtracao: (targetExamId, disciplinas) => api.post('/edital/confirmar-extracao', { targetExamId, disciplinas }),
  metricas: (targetExamId) => api.get(`/syllabus/metricas?targetExamId=${targetExamId}`),
}
