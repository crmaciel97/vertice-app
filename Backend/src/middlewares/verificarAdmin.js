import { supabaseAdmin } from '../config/supabaseClient.js'

// Roda DEPOIS de verificarSessao (precisa de req.usuario já preenchido). Checa
// profiles.role = 'admin' — não existia nenhum conceito de permissão no projeto antes
// disso (RLS sempre foi "auth.uid() = user_id", sem exceção pra admin). As rotas de
// /admin/* usam supabaseAdmin (service_role, já ignora RLS), então a única barreira
// real contra um usuário comum acessar dados de outros é este middleware.
export async function verificarAdmin(req, res, next) {
  const { data: profile } = await supabaseAdmin.from('profiles').select('role').eq('id', req.usuario.id).maybeSingle()

  if (profile?.role !== 'admin') {
    return res.status(403).json({ erro: 'Acesso restrito a administradores.' })
  }

  next()
}
