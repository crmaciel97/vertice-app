import { supabaseAdmin } from '../config/supabaseClient.js'

export async function listarCadernoErros(req, res) {
  const { data, error } = await supabaseAdmin
    .from('error_notebook')
    .select('*')
    .eq('user_id', req.usuario.id)
    .order('criado_em', { ascending: false })

  if (error) return res.status(500).json({ erro: error.message })
  res.json(data)
}

// Chamado pelo botão "Adicionar ao Caderno de Erros" no Vértice IA e nos Simulados.
export async function criarEntradaCadernoErros(req, res) {
  const { disciplina, assunto, subassunto, banca, motivoErro, questionAttemptId, questao, respostaIa } = req.body
  if (!disciplina) return res.status(400).json({ erro: 'disciplina é obrigatória.' })

  const { data, error } = await supabaseAdmin
    .from('error_notebook')
    .insert({
      user_id: req.usuario.id,
      question_attempt_id: questionAttemptId ?? null,
      disciplina,
      assunto: assunto ?? null,
      subassunto: subassunto ?? null,
      banca: banca ?? null,
      motivo_erro: motivoErro ?? null,
      questao: questao ?? null,
      resposta_ia: respostaIa ?? null,
    })
    .select()
    .single()

  if (error) return res.status(500).json({ erro: error.message })
  res.status(201).json(data)
}

// Permite corrigir o motivo/assunto depois de criado (item 11 do feedback: não pode
// ficar preso no valor escolhido na hora).
export async function atualizarEntradaCadernoErros(req, res) {
  const { disciplina, assunto, motivoErro } = req.body

  const atualizacao = {}
  if (disciplina !== undefined) atualizacao.disciplina = disciplina
  if (assunto !== undefined) atualizacao.assunto = assunto
  if (motivoErro !== undefined) atualizacao.motivo_erro = motivoErro

  const { data, error } = await supabaseAdmin
    .from('error_notebook')
    .update(atualizacao)
    .eq('id', req.params.id)
    .eq('user_id', req.usuario.id)
    .select()
    .single()

  if (error) return res.status(500).json({ erro: error.message })
  res.json(data)
}

export async function removerEntradaCadernoErros(req, res) {
  const { error } = await supabaseAdmin.from('error_notebook').delete().eq('id', req.params.id).eq('user_id', req.usuario.id)
  if (error) return res.status(500).json({ erro: error.message })
  res.status(204).send()
}

// Insights simples do caderno de erros (seção 8.10): "42% dos seus erros em Português
// são de interpretação, não de gramática" — agrupa por disciplina + motivo do erro.
export async function insightsCadernoErros(req, res) {
  const { data } = await supabaseAdmin.from('error_notebook').select('disciplina, motivo_erro').eq('user_id', req.usuario.id)

  if (!data || data.length === 0) return res.json({ semDados: true, porDisciplina: [] })

  const agrupado = {}
  for (const registro of data) {
    if (!agrupado[registro.disciplina]) agrupado[registro.disciplina] = {}
    const motivo = registro.motivo_erro ?? 'nao_informado'
    agrupado[registro.disciplina][motivo] = (agrupado[registro.disciplina][motivo] ?? 0) + 1
  }

  const porDisciplina = Object.entries(agrupado).map(([disciplina, motivos]) => {
    const total = Object.values(motivos).reduce((a, b) => a + b, 0)
    const motivoPrincipal = Object.entries(motivos).sort((a, b) => b[1] - a[1])[0]
    return {
      disciplina,
      totalErros: total,
      motivoPrincipal: motivoPrincipal[0],
      percentualMotivoPrincipal: Math.round((motivoPrincipal[1] / total) * 100),
      distribuicao: motivos,
    }
  })

  res.json({ semDados: false, porDisciplina })
}
