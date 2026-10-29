// Traduz erros do Supabase/rede para mensagens claras em português.
//
// Caso mais comum e mais confuso: quando o projeto Supabase está PAUSADO (free-tier
// pausa após ~7 dias de inatividade), o host "<ref>.supabase.co" para de resolver no
// DNS. O fetch do SDK então rejeita com "Failed to fetch" / "TypeError: NetworkError"
// — mensagem crua que não diz nada ao usuário. Aqui transformamos isso num texto
// acionável, para ninguém mais ficar preso no "Failed to fetch" sem saber a causa.
export function mensagemErroSupabase(error) {
  if (!error) return 'Ocorreu um erro inesperado.'

  const msg = (error.message ?? String(error)).toLowerCase()

  const pareceRede =
    msg.includes('failed to fetch') ||
    msg.includes('networkerror') ||
    msg.includes('network request failed') ||
    msg.includes('load failed') ||
    msg.includes('fetch')

  if (pareceRede) {
    return (
      'Não foi possível conectar ao servidor de autenticação. ' +
      'Verifique sua conexão — e, se o problema persistir, o projeto Supabase pode ' +
      'estar pausado (free-tier pausa por inatividade). Entre no painel do Supabase e ' +
      'clique em "Restore project".'
    )
  }

  if (msg.includes('invalid login credentials')) return 'E-mail ou senha incorretos.'
  if (msg.includes('email not confirmed')) return 'Confirme seu e-mail antes de entrar.'

  return error.message ?? 'Ocorreu um erro inesperado.'
}
