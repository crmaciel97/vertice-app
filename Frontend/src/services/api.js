import { supabase } from './supabaseClient.js'

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3333'

// Wrapper único para chamar o Backend: sempre anexa o JWT da sessão Supabase atual
// no header Authorization, para o middleware verificarSessao.js validar do outro lado.
async function requisicao(caminho, opcoes = {}) {
  const { data } = await supabase.auth.getSession()
  const token = data.session?.access_token

  const resposta = await fetch(`${API_URL}${caminho}`, {
    ...opcoes,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...opcoes.headers,
    },
  })

  const corpo = await resposta.json().catch(() => null)

  if (!resposta.ok) {
    throw new Error(corpo?.erro ?? `Erro na requisição (${resposta.status})`)
  }

  return corpo
}

export const api = {
  get: (caminho) => requisicao(caminho),
  post: (caminho, dados) => requisicao(caminho, { method: 'POST', body: JSON.stringify(dados) }),
  put: (caminho, dados) => requisicao(caminho, { method: 'PUT', body: JSON.stringify(dados) }),
  del: (caminho) => requisicao(caminho, { method: 'DELETE' }),
}
