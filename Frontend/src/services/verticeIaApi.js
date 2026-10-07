import { supabase } from './supabaseClient.js'
import { api } from './api.js'

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3333'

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

export const verticeIaApi = {
  historico: () => api.get('/vertice-ia/historico'),
  chat: (modo, pergunta, arquivo, targetExamId) => {
    const formData = new FormData()
    formData.append('modo', modo)
    if (pergunta) formData.append('pergunta', pergunta)
    if (arquivo) formData.append('arquivo', arquivo)
    if (targetExamId) formData.append('targetExamId', targetExamId)
    return requisicaoMultipart('/vertice-ia/chat', formData)
  },
  incidencia: (targetExamId, disciplina, arquivo) => {
    const formData = new FormData()
    formData.append('targetExamId', targetExamId)
    formData.append('disciplina', disciplina)
    if (arquivo) formData.append('arquivo', arquivo)
    return requisicaoMultipart('/vertice-ia/incidencia', formData)
  },
}
