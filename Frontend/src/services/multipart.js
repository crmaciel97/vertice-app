import { supabase } from './supabaseClient.js'

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3333'

// Upload multipart precisa de fetch cru (o wrapper api.js manda Content-Type json fixo).
export async function requisicaoMultipart(caminho, formData, method = 'POST') {
  const { data } = await supabase.auth.getSession()
  const token = data.session?.access_token

  const resposta = await fetch(`${API_URL}${caminho}`, {
    method,
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: formData,
  })

  const corpo = await resposta.json().catch(() => null)
  if (!resposta.ok) throw new Error(corpo?.erro ?? `Erro na requisição (${resposta.status})`)
  return corpo
}
