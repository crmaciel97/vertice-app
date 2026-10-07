import { supabaseAdmin } from '../config/supabaseClient.js'

// Middleware que valida o JWT emitido pelo Supabase Auth em toda rota protegida.
// O Frontend manda o token no header Authorization: Bearer <token>.
// Aqui usamos supabaseAdmin.auth.getUser(token) para checar a assinatura direto com o Supabase,
// e anexamos o usuário autenticado em req.usuario para os controllers usarem.
export async function verificarSessao(req, res, next) {
  const authHeader = req.headers.authorization ?? ''
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null

  if (!token) {
    return res.status(401).json({ erro: 'Token de sessão ausente.' })
  }

  const { data, error } = await supabaseAdmin.auth.getUser(token)

  if (error || !data?.user) {
    return res.status(401).json({ erro: 'Sessão inválida ou expirada.' })
  }

  req.usuario = data.user
  next()
}
