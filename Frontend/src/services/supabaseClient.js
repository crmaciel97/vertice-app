import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn(
    '[supabaseClient] VITE_SUPABASE_URL ou VITE_SUPABASE_ANON_KEY não configurados em Frontend/.env — ' +
      'login, cadastro e qualquer leitura do banco vão falhar até isso ser preenchido.',
  )
}

// Cliente Supabase do Frontend: usa a chave "anon" (pública) — nunca a service_role.
// A segurança real vem do Row Level Security configurado no banco (ver Backend/sql/schema.sql).
//
// O SDK lança exceção síncrona se a URL/chave forem strings vazias, o que quebraria o
// import deste módulo e, com isso, a montagem inteira do React (tela em branco sem
// nenhum erro visível na página). Por isso usamos um placeholder válido como fallback —
// sem credenciais reais, as chamadas ao Supabase falham normalmente (erro de rede), em
// vez de derrubar o app inteiro no boot.
export const supabase = createClient(supabaseUrl || 'https://placeholder.supabase.co', supabaseAnonKey || 'chave-placeholder')
