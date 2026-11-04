import { supabase } from './supabaseClient.js'

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3333'

const dormir = (ms) => new Promise((r) => setTimeout(r, ms))

// Wrapper único para chamar o Backend: sempre anexa o JWT da sessão Supabase atual
// no header Authorization, para o middleware verificarSessao.js validar do outro lado.
//
// Retry automático em falha de REDE (não em erro HTTP): no plano free do Render o
// backend "dorme" e a primeira requisição depois de um tempo ocioso pode demorar ~30s
// ou falhar enquanto ele acorda. Em vez de deixar o app parecer quebrado, tentamos de
// novo algumas vezes com espera crescente — transparente para o aluno. Erros HTTP
// legítimos (401, 422, 500...) NÃO são repetidos, pois são respostas reais do servidor.
async function requisicao(caminho, opcoes = {}, tentativa = 0) {
  const { data } = await supabase.auth.getSession()
  const token = data.session?.access_token

  let resposta
  try {
    resposta = await fetch(`${API_URL}${caminho}`, {
      ...opcoes,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...opcoes.headers,
      },
    })
  } catch (erroRede) {
    // Falha de rede (inclui backend acordando). Tenta de novo até 3x.
    if (tentativa < 3) {
      await dormir(1500 * (tentativa + 1))
      return requisicao(caminho, opcoes, tentativa + 1)
    }
    throw new Error('Sem conexão com o servidor. Verifique sua internet e tente de novo.')
  }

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
