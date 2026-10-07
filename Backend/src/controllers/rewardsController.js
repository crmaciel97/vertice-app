import { supabaseAdmin } from '../config/supabaseClient.js'
import { calcularBancoDeHoras } from '../services/bancoDeHoras.js'
import { RECOMPENSAS_MODELO, LABEL_REGRA_CONQUISTA, EXPLICACAO_ANTISSABOTAGEM } from '../services/recompensasModelo.js'

// Progresso atual do usuário em cada tipo de regra de conquista — usado para mostrar
// "você já tem X, falta Y para essa recompensa" em vez de um número solto.
async function calcularProgressoPorRegra(userId) {
  const { horasSemana, totalHoras } = await calcularBancoDeHoras(userId)

  const { count: sessoesFinalizadas } = await supabaseAdmin
    .from('study_sessions')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', userId)
    .not('finalizado_em', 'is', null)

  const { data: tentativas } = await supabaseAdmin.from('question_attempts').select('acertou').eq('user_id', userId)
  const taxaAcerto =
    tentativas && tentativas.length > 0 ? Math.round((tentativas.filter((t) => t.acertou).length / tentativas.length) * 100) : 0

  return {
    horas_estudo: totalHoras,
    atividade_concluida: sessoesFinalizadas ?? 0,
    acerto_simulado: taxaAcerto,
    materia_concluida: 0, // calculado corretamente exigiria checar todos os itens de cada matéria; fica 0 até o módulo de progresso por matéria existir
    manual: null,
  }
}

export async function listarRecompensas(req, res) {
  let { data } = await supabaseAdmin.from('rewards').select('*').eq('user_id', req.usuario.id).order('criado_em', { ascending: false })

  // primeira visita: popula com os modelos prontos (item 15)
  if (!data || data.length === 0) {
    const linhas = RECOMPENSAS_MODELO.map((r) => ({
      user_id: req.usuario.id,
      nome: r.nome,
      custo_vpoints: r.custoVpoints,
      regra_conquista: r.regraConquista,
      meta_conquista: r.metaConquista,
      eh_modelo: true,
    }))
    const { data: criadas, error } = await supabaseAdmin.from('rewards').insert(linhas).select()
    if (error) return res.status(500).json({ erro: error.message })
    data = criadas
  }

  const progresso = await calcularProgressoPorRegra(req.usuario.id)

  res.json({
    recompensas: data.map((r) => ({
      ...r,
      progressoAtual: r.regra_conquista ? progresso[r.regra_conquista] : null,
    })),
    labelRegras: LABEL_REGRA_CONQUISTA,
    explicacaoAntissabotagem: EXPLICACAO_ANTISSABOTAGEM,
  })
}

export async function criarRecompensa(req, res) {
  const { nome, custoVpoints, afetaCronograma, regraConquista, metaConquista } = req.body
  if (!nome || !custoVpoints) return res.status(400).json({ erro: 'nome e custoVpoints são obrigatórios.' })

  const { data, error } = await supabaseAdmin
    .from('rewards')
    .insert({
      user_id: req.usuario.id,
      nome,
      custo_vpoints: custoVpoints,
      afeta_cronograma: !!afetaCronograma,
      regra_conquista: regraConquista ?? 'manual',
      meta_conquista: metaConquista ?? null,
    })
    .select()
    .single()

  if (error) return res.status(500).json({ erro: error.message })
  res.status(201).json(data)
}

export async function removerRecompensa(req, res) {
  const { error } = await supabaseAdmin.from('rewards').delete().eq('id', req.params.id).eq('user_id', req.usuario.id)
  if (error) return res.status(500).json({ erro: error.message })
  res.status(204).send()
}
