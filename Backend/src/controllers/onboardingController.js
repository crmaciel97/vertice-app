import { supabaseAdmin } from '../config/supabaseClient.js'

// Recebe as respostas das 8 perguntas do onboarding (seção 6 do documento mestre),
// grava o concurso-alvo, a disponibilidade semanal e marca o profile como concluído.
// A geração do plano de estudos detalhado (Motor Vértice) fica para a Fase 3 —
// aqui garantimos que os dados brutos do onboarding já ficam persistidos e corretos.
export async function concluirOnboarding(req, res) {
  const userId = req.usuario.id
  const {
    concurso, // { nome, cargo, orgao, banca, dataProva }
    horasSemanais,
    modeloEstudo, // 'manual' | 'iniciante' | 'intermediario' | 'avancado' — opcional, default 'manual'
    situacaoTrabalho,
    blocosDisponibilidade, // [{ diaSemana, horaInicio, horaFim, categoria }]
    diasDescanso, // array de dia_semana (0-6) marcados como preferência de descanso
    materiasFortes,
    materiasFracas,
  } = req.body

  if (!concurso?.nome || !horasSemanais || !situacaoTrabalho) {
    return res.status(400).json({ erro: 'Concurso, horas semanais e situação de trabalho são obrigatórios.' })
  }

  // 1) cria o concurso-alvo
  const { data: targetExam, error: erroExam } = await supabaseAdmin
    .from('target_exams')
    .insert({
      user_id: userId,
      nome_concurso: concurso.nome,
      cargo: concurso.cargo ?? null,
      orgao: concurso.orgao ?? null,
      banca: concurso.banca ?? null,
      data_prova: concurso.dataProva || null,
      data_prova_estimada: !concurso.dataProva,
      prioridade: 1,
      materias_fortes: materiasFortes ?? [],
      materias_fracas: materiasFracas ?? [],
    })
    .select()
    .single()

  if (erroExam) {
    return res.status(500).json({ erro: 'Não foi possível salvar o concurso-alvo.', detalhe: erroExam.message })
  }

  // 2) grava os blocos de disponibilidade semanal (agenda: sono, trabalho, estudo, etc)
  if (Array.isArray(blocosDisponibilidade) && blocosDisponibilidade.length > 0) {
    const linhas = blocosDisponibilidade.map((b) => ({
      user_id: userId,
      dia_semana: b.diaSemana,
      hora_inicio: b.horaInicio,
      hora_fim: b.horaFim,
      categoria: b.categoria,
    }))
    const { error: erroBlocos } = await supabaseAdmin.from('availability_blocks').insert(linhas)
    if (erroBlocos) {
      return res.status(500).json({ erro: 'Não foi possível salvar sua disponibilidade.', detalhe: erroBlocos.message })
    }
  }

  // Dias de descanso preferidos também entram como bloco de categoria "livre" o dia inteiro,
  // para o Ciclo Inteligente (Fase 3) respeitar essas folgas.
  if (Array.isArray(diasDescanso) && diasDescanso.length > 0) {
    const linhasDescanso = diasDescanso.map((dia) => ({
      user_id: userId,
      dia_semana: dia,
      hora_inicio: '00:00',
      hora_fim: '23:59',
      categoria: 'livre',
    }))
    await supabaseAdmin.from('availability_blocks').insert(linhasDescanso)
  }

  // 3) atualiza o profile: horas semanais, situação de trabalho e flag de onboarding concluído
  const { error: erroProfile } = await supabaseAdmin
    .from('profiles')
    .update({
      horas_semanais_disponiveis: horasSemanais,
      situacao_trabalho: situacaoTrabalho,
      modelo_estudo: ['manual', 'iniciante', 'intermediario', 'avancado'].includes(modeloEstudo) ? modeloEstudo : 'manual',
      onboarding_concluido: true,
      atualizado_em: new Date().toISOString(),
    })
    .eq('id', userId)

  if (erroProfile) {
    return res.status(500).json({ erro: 'Não foi possível concluir o onboarding.', detalhe: erroProfile.message })
  }

  res.status(201).json({ concursoId: targetExam.id })
}
