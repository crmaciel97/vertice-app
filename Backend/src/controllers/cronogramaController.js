import { supabaseAdmin } from '../config/supabaseClient.js'

// Agenda semanal manual (equivalente à aba CRONOGRAMA da planilha de referência):
// o usuário preenche blocos de horário por dia da semana com uma categoria — sem
// nenhuma automação. Reaproveita availability_blocks, já criada no onboarding.
export async function listarBlocos(req, res) {
  const { data, error } = await supabaseAdmin
    .from('availability_blocks')
    .select('*, syllabus_items(assunto, subassunto, syllabus_subjects(nome)), syllabus_subjects(nome)')
    .eq('user_id', req.usuario.id)
    .order('dia_semana', { ascending: true })
    .order('hora_inicio', { ascending: true })

  if (error) return res.status(500).json({ erro: error.message })
  res.json(data)
}

// Bloco "Estudo" pode vir detalhado com o que exatamente vai ser estudado ali —
// matéria/assunto/subassunto do Edital (syllabusItemId) + tipo de atividade (Teoria,
// Questões, Revisão, Simulado) — em vez de ficar só com o rótulo genérico "Estudo".
// syllabusItemId/tipoAtividade são opcionais e não fazem sentido pras demais categorias.
export async function criarBloco(req, res) {
  const { diaSemana, horaInicio, horaFim, categoria, syllabusItemId, tipoAtividade } = req.body
  if (diaSemana === undefined || !horaInicio || !horaFim || !categoria) {
    return res.status(400).json({ erro: 'diaSemana, horaInicio, horaFim e categoria são obrigatórios.' })
  }

  const { data, error } = await supabaseAdmin
    .from('availability_blocks')
    .insert({
      user_id: req.usuario.id,
      dia_semana: diaSemana,
      hora_inicio: horaInicio,
      hora_fim: horaFim,
      categoria,
      syllabus_item_id: syllabusItemId ?? null,
      tipo_atividade: tipoAtividade ?? null,
    })
    .select('*, syllabus_items(assunto, subassunto, syllabus_subjects(nome))')
    .single()

  if (error) return res.status(500).json({ erro: error.message })
  res.status(201).json(data)
}

export async function removerBloco(req, res) {
  const { error } = await supabaseAdmin
    .from('availability_blocks')
    .delete()
    .eq('id', req.params.id)
    .eq('user_id', req.usuario.id)

  if (error) return res.status(500).json({ erro: error.message })
  res.status(204).send()
}
