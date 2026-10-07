import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.SUPABASE_URL
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!supabaseUrl || !serviceRoleKey) {
  console.warn(
    '[supabaseClient] SUPABASE_URL ou SUPABASE_SERVICE_ROLE_KEY não configurados. ' +
      'Copie Backend/.env.example para Backend/.env e preencha antes de usar rotas que acessam o banco.',
  )
}

// Cliente com a chave service_role: ignora Row Level Security, então SÓ pode ser
// usado no Backend, nunca exposto ao Frontend. Toda rota que usa esse cliente deve
// validar manualmente o usuário autenticado (ver middlewares/verificarSessao.js)
// e filtrar por user_id nas queries.
//
// O SDK do Supabase lança exceção síncrona se a URL/chave forem vazias, o que derrubaria
// o servidor inteiro no boot. Usamos valores placeholder válidos como URL para o servidor
// subir mesmo sem configuração — rotas que dependem do banco vão falhar normalmente
// (erro de rede/autenticação), em vez de crashar o processo todo.
export const supabaseAdmin = createClient(supabaseUrl || 'https://placeholder.supabase.co', serviceRoleKey || 'chave-placeholder', {
  auth: { autoRefreshToken: false, persistSession: false },
})
