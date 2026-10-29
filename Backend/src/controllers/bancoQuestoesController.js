import { supabaseAdmin } from '../config/supabaseClient.js'
import { buscarQuestoesReais, contarDisponiveis } from '../services/bancoQuestoes.js'
import { importarProvaPdf } from '../services/importadorProvas.js'

// Resolve os dados do concurso-alvo (órgão/banca/nível/cargo) a partir do target_exam.
async function obterAlvo(userId, targetExamId) {
  const { data } = await supabaseAdmin
    .from('target_exams')
    .select('orgao, banca, nivel, cargo')
    .eq('id', targetExamId)
    .eq('user_id', userId)
    .maybeSingle()
  return data
}

// GET /banco-questoes/disponiveis?targetExamId=... — quantas questões reais existem
// para o concurso do aluno, quebradas por procedência (do concurso / mesma banca /
// nível similar). Serve para a tela de simulado mostrar as fontes honestamente.
export async function disponiveis(req, res) {
  const alvo = await obterAlvo(req.usuario.id, req.query.targetExamId)
  if (!alvo) return res.status(404).json({ erro: 'Concurso-alvo não encontrado.' })
  try {
    const contagem = await contarDisponiveis(alvo)
    res.json({ alvo, contagem })
  } catch (e) {
    res.status(500).json({ erro: e.message })
  }
}

// GET /banco-questoes/buscar?targetExamId=...&limite=...&somenteConcurso=...
export async function buscar(req, res) {
  const alvo = await obterAlvo(req.usuario.id, req.query.targetExamId)
  if (!alvo) return res.status(404).json({ erro: 'Concurso-alvo não encontrado.' })
  try {
    const questoes = await buscarQuestoesReais(alvo, {
      limite: Math.min(Number(req.query.limite) || 30, 100),
      somenteConcurso: req.query.somenteConcurso === 'true',
      disciplinas: req.query.disciplinas ? req.query.disciplinas.split(',') : undefined,
    })
    res.json({ questoes, total: questoes.length })
  } catch (e) {
    res.status(500).json({ erro: e.message })
  }
}

// POST /banco-questoes/montar-simulado — cria um simulado a partir de QUESTÕES REAIS
// (públicas) relevantes ao concurso do aluno. Mesmo contrato de resposta do simulado
// gerado por IA ({ simulado, questoes, tempoMinutos }), para o front reusar a tela de
// execução sem mudança. Não consome créditos de IA (as questões já existem).
export async function montarSimuladoReal(req, res) {
  const { targetExamId, quantidade = 10, somenteConcurso = false, disciplinas } = req.body
  const alvo = await obterAlvo(req.usuario.id, targetExamId)
  if (!alvo) return res.status(404).json({ erro: 'Concurso-alvo não encontrado.' })

  try {
    const encontradas = await buscarQuestoesReais(alvo, {
      // Busca com folga para compensar as que forem descartadas por falta de gabarito.
      limite: Math.min((Number(quantidade) || 10) * 2, 200),
      somenteConcurso: somenteConcurso === true || somenteConcurso === 'true',
      disciplinas,
    })
    // Só entram no simulado questões com gabarito (resposta_correta preenchida) — sem
    // ele não há como corrigir. Questões reais sem gabarito ficam de fora até revisão.
    const questoes = encontradas.filter((q) => q.resposta_correta).slice(0, Math.min(Number(quantidade) || 10, 100))
    if (questoes.length === 0) {
      return res.status(422).json({
        erro: 'Ainda não há questões reais disponíveis para este concurso. Use a geração por IA enquanto o banco é alimentado.',
      })
    }

    const { data: simulado, error: erroSim } = await supabaseAdmin
      .from('mock_exams')
      .insert({
        user_id: req.usuario.id,
        target_exam_id: targetExamId,
        nome: `Simulado com provas reais — ${new Date().toLocaleDateString('pt-BR')}`,
        tipo: 'gerado_sistema',
        modo: 'prova_completa',
      })
      .select()
      .single()
    if (erroSim) return res.status(500).json({ erro: erroSim.message })

    // Vincula as questões reais (públicas) ao simulado do aluno, preservando a ordem.
    const vinculos = questoes.map((q, ordem) => ({
      user_id: req.usuario.id,
      mock_exam_id: simulado.id,
      question_id: q.id,
      ordem,
    }))
    await supabaseAdmin.from('mock_exam_questions').insert(vinculos)

    res.status(201).json({ simulado, questoes, tempoMinutos: questoes.length * 3, fonte: 'prova_real' })
  } catch (e) {
    res.status(500).json({ erro: e.message })
  }
}

// POST /banco-questoes/importar (ADMIN) — ingere um PDF de prova pública no banco real.
export async function importar(req, res) {
  if (!req.file) return res.status(400).json({ erro: 'Envie o PDF da prova no campo "arquivo".' })
  const { banca, orgao, cargo, ano, nivel, titulo, fonteUrl } = req.body
  try {
    const resultado = await importarProvaPdf(req.file.buffer, {
      banca,
      orgao,
      cargo,
      ano: ano ? Number(ano) : null,
      nivel,
      titulo,
      fonteUrl,
    })
    res.status(201).json(resultado)
  } catch (e) {
    res.status(422).json({ erro: e.message })
  }
}

// GET /banco-questoes/catalogo (ADMIN) — provas já importadas.
export async function catalogo(req, res) {
  const { data, error } = await supabaseAdmin
    .from('imported_exams')
    .select('*')
    .order('importado_em', { ascending: false })
  if (error) return res.status(500).json({ erro: error.message })
  res.json(data)
}
