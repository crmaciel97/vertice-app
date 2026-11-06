import { supabaseAdmin } from '../config/supabaseClient.js'

// Calendário de Provas: datas de prova + checklist (ler edital, inscrever-se, pagar taxa,
// imprimir comprovante, separar materiais). O checklist padrão é gerado automaticamente
// por um trigger no banco (gerar_checklist_padrao_prova, ver schema.sql) assim que a
// entrada é criada — aqui só listamos e deixamos o usuário marcar/editar/adicionar itens.
export async function listarProvas(req, res) {
  const { data, error } = await supabaseAdmin
    .from('exam_calendar_entries')
    .select('*, exam_calendar_checklist_items(*)')
    .eq('user_id', req.usuario.id)
    .order('data_prova', { ascending: true })

  if (error) return res.status(500).json({ erro: error.message })

  const provas = (data ?? []).map((p) => ({
    ...p,
    exam_calendar_checklist_items: (p.exam_calendar_checklist_items ?? []).sort((a, b) => a.ordem - b.ordem),
  }))

  res.json(provas)
}

export async function criarProva(req, res) {
  const { nomeProva, orgao, banca, dataProva, localProva, horarioApresentacao, observacoes, targetExamId } = req.body

  if (!nomeProva || !dataProva) {
    return res.status(400).json({ erro: 'nomeProva e dataProva são obrigatórios.' })
  }

  const { data, error } = await supabaseAdmin
    .from('exam_calendar_entries')
    .insert({
      user_id: req.usuario.id,
      target_exam_id: targetExamId ?? null,
      nome_prova: nomeProva,
      orgao: orgao ?? null,
      banca: banca ?? null,
      data_prova: dataProva,
      local_prova: localProva ?? null,
      horario_apresentacao: horarioApresentacao || null,
      observacoes: observacoes ?? null,
    })
    .select('*, exam_calendar_checklist_items(*)')
    .single()

  if (error) return res.status(500).json({ erro: error.message })
  res.status(201).json(data)
}

export async function removerProva(req, res) {
  const { error } = await supabaseAdmin
    .from('exam_calendar_entries')
    .delete()
    .eq('id', req.params.id)
    .eq('user_id', req.usuario.id)

  if (error) return res.status(500).json({ erro: error.message })
  res.status(204).send()
}

export async function criarItemChecklist(req, res) {
  const { examCalendarEntryId, descricao, prazo } = req.body
  if (!examCalendarEntryId || !descricao) {
    return res.status(400).json({ erro: 'examCalendarEntryId e descricao são obrigatórios.' })
  }

  const { count } = await supabaseAdmin
    .from('exam_calendar_checklist_items')
    .select('*', { count: 'exact', head: true })
    .eq('exam_calendar_entry_id', examCalendarEntryId)

  const { data, error } = await supabaseAdmin
    .from('exam_calendar_checklist_items')
    .insert({
      user_id: req.usuario.id,
      exam_calendar_entry_id: examCalendarEntryId,
      descricao,
      tipo_padrao: 'livre',
      prazo: prazo || null,
      ordem: count ?? 0,
    })
    .select()
    .single()

  if (error) return res.status(500).json({ erro: error.message })
  res.status(201).json(data)
}

export async function atualizarItemChecklist(req, res) {
  const { concluido, prazo } = req.body

  // Atualiza só os campos enviados: o front manda `concluido` ao marcar o item, e `prazo`
  // ao definir/limpar a data daquela tarefa (prazo === null limpa). Montar o objeto
  // dinamicamente evita sobrescrever um com o outro quando só um deles vem na requisição.
  const atualizacao = {}
  if (concluido !== undefined) atualizacao.concluido = concluido
  if (prazo !== undefined) atualizacao.prazo = prazo || null

  if (Object.keys(atualizacao).length === 0) {
    return res.status(400).json({ erro: 'Nada para atualizar (envie concluido e/ou prazo).' })
  }

  const { data, error } = await supabaseAdmin
    .from('exam_calendar_checklist_items')
    .update(atualizacao)
    .eq('id', req.params.id)
    .eq('user_id', req.usuario.id)
    .select()
    .single()

  if (error) return res.status(500).json({ erro: error.message })
  res.json(data)
}

export async function removerItemChecklist(req, res) {
  const { error } = await supabaseAdmin
    .from('exam_calendar_checklist_items')
    .delete()
    .eq('id', req.params.id)
    .eq('user_id', req.usuario.id)

  if (error) return res.status(500).json({ erro: error.message })
  res.status(204).send()
}
