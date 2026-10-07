import { supabaseAdmin } from '../config/supabaseClient.js'
import { chamarIaJson, IaNaoConfiguradaError } from '../services/ia.js'
import { debitarCreditos, LimiteIaAtingidoError } from '../services/creditosIa.js'
import { extrairTextoPdf } from '../services/extrairTextoPdf.js'

const CUSTO_CREDITOS_EXTRACAO = 10

// Editais reais costumam ter o conteúdo programático (disciplina → assunto →
// subassunto) concentrado num Anexo específico, separado das regras gerais do
// concurso (inscrição, cronograma, provas). Um edital de 170 mil caracteres pode ter
// esse anexo começando só depois dos 130 mil — cortar cedo demais descarta exatamente
// a parte que importa. Por isso: se existir um anexo de conteúdo programático,
// priorizamos o texto A PARTIR dele; senão, mandamos o edital inteiro.
const MARCADORES_CONTEUDO_PROGRAMATICO = [
  /anexo\s+[ivxlcdm]+\s*[-–—]?\s*programas?\s+(para|das)/i,
  /conte[uú]do\s+program[aá]tico/i,
  /programa\s+das?\s+disciplinas?/i,
]

// Editais costumam citar o título do anexo duas vezes: uma no sumário/índice (só o
// título, sem conteúdo depois) e outra no corpo de verdade (título seguido do
// conteúdo programático). Por isso pegamos a ÚLTIMA ocorrência do marcador, não a
// primeira — a primeira geralmente é só o índice.
function recortarParteRelevante(textoCompleto) {
  for (const marcador of MARCADORES_CONTEUDO_PROGRAMATICO) {
    const regexGlobal = new RegExp(marcador.source, marcador.flags.includes('g') ? marcador.flags : marcador.flags + 'g')
    let ultimaOcorrencia = null
    let match
    while ((match = regexGlobal.exec(textoCompleto)) !== null) {
      ultimaOcorrencia = match
    }
    if (ultimaOcorrencia) return textoCompleto.slice(ultimaOcorrencia.index)
  }
  return textoCompleto
}

const LIMITE_CARACTERES = 100000

function montarPromptExtracao(textoEdital) {
  const textoRelevante = recortarParteRelevante(textoEdital)

  return `Você recebe o texto de um edital ou conteúdo programático de concurso público. Sua tarefa é extrair TODA a hierarquia disciplina → assunto → subassunto em JSON, EXATAMENTE neste formato:
{
  "disciplinas": [
    {
      "nome": "Direito Administrativo",
      "assuntos": [
        { "nome": "Atos administrativos", "subassuntos": ["Conceito", "Atributos", "Espécies"] },
        { "nome": "Licitações e contratos", "subassuntos": [] }
      ]
    }
  ]
}

REGRAS OBRIGATÓRIAS:
1. Cada disciplina/matéria do edital (ex: "1. DIREITO CONSTITUCIONAL", "MATEMÁTICA") DEVE ter seu array "assuntos" preenchido com TODOS os itens listados sob ela no texto — nunca devolva "assuntos": [] para uma disciplina que tem conteúdo listado no texto original.
2. Itens numerados como "1.1", "1.2" etc., ou tópicos em CAIXA ALTA seguidos de hífen (ex: "ÁLGEBRA - Lógica: ..."), dentro de uma disciplina são os ASSUNTOS dela.
3. Itens mais profundos (ex: "1.1.1", tópicos separados por ponto-e-vírgula dentro de um assunto) viram "subassuntos" daquele assunto.
4. Não invente conteúdo que não está no texto.
5. Não pule nenhuma disciplina nem nenhum assunto listado — extraia o conteúdo programático INTEIRO, mesmo que seja longo. Se o texto contém múltiplas disciplinas (ex: Matemática, Física, Português), processe TODAS, não só a primeira.
6. Ignore seções que não sejam conteúdo programático (regras de inscrição, cronograma, normas do concurso) — foque só na hierarquia disciplina/assunto.
7. Responda SOMENTE com o JSON, sem texto antes ou depois, sem markdown.

TEXTO DO EDITAL:
"""
${textoRelevante.slice(0, LIMITE_CARACTERES)}
"""`
}

// Upload de PDF do edital (seção 8.4 + prompt de correção, item 1): extrai o texto,
// manda para a IA extrair a estrutura disciplinas → assuntos → subassuntos, e devolve
// esse rascunho SEM gravar no banco ainda — a gravação só acontece depois da revisão
// humana obrigatória em POST /edital/confirmar-extracao.
export async function uploadEdital(req, res) {
  const { targetExamId } = req.body
  if (!targetExamId) return res.status(400).json({ erro: 'targetExamId é obrigatório.' })
  if (!req.file) return res.status(400).json({ erro: 'Nenhum arquivo PDF enviado.' })

  try {
    const text = await extrairTextoPdf(req.file.buffer)

    if (!text || text.trim().length < 50) {
      return res.status(422).json({
        erro: 'Não foi possível extrair texto deste PDF. Ele pode ser um arquivo escaneado (imagem) — tente um PDF com texto selecionável.',
      })
    }

    await debitarCreditos(req.usuario.id, CUSTO_CREDITOS_EXTRACAO)

    const { json } = await chamarIaJson({ prompt: montarPromptExtracao(text) })

    if (!Array.isArray(json.disciplinas) || json.disciplinas.length === 0) {
      return res.status(502).json({ erro: 'A IA não retornou uma estrutura válida. Tente novamente.' })
    }

    const totalAssuntos = json.disciplinas.reduce((soma, d) => soma + (d.assuntos?.length ?? 0), 0)
    if (totalAssuntos === 0) {
      return res.status(502).json({
        erro:
          'A IA identificou as disciplinas mas não conseguiu extrair os assuntos de dentro delas. ' +
          'Isso pode acontecer com PDFs de formatação incomum — tente novamente ou monte o edital manualmente.',
      })
    }

    res.json({ disciplinas: json.disciplinas, targetExamId })
  } catch (erro) {
    if (erro instanceof LimiteIaAtingidoError) {
      return res.status(402).json({ erro: erro.message, limiteAtingido: true })
    }
    if (erro instanceof IaNaoConfiguradaError) {
      return res.status(503).json({ erro: 'IA não configurada no servidor. Contate o suporte.' })
    }
    console.error('[uploadEdital]', erro)
    res.status(500).json({ erro: 'Falha ao processar o PDF do edital.' })
  }
}

// Grava a estrutura já revisada/editada pelo usuário na tela /edital/revisar.
// Nunca é chamado direto do upload — só depois da confirmação humana (seção 8.4).
export async function confirmarExtracao(req, res) {
  const { targetExamId, disciplinas } = req.body
  if (!targetExamId || !Array.isArray(disciplinas)) {
    return res.status(400).json({ erro: 'targetExamId e disciplinas são obrigatórios.' })
  }

  const { data: syllabusExistente } = await supabaseAdmin
    .from('syllabi')
    .select('id')
    .eq('user_id', req.usuario.id)
    .eq('target_exam_id', targetExamId)
    .maybeSingle()

  let syllabusId = syllabusExistente?.id
  if (!syllabusId) {
    const { data: novoSyllabus, error } = await supabaseAdmin
      .from('syllabi')
      .insert({ user_id: req.usuario.id, target_exam_id: targetExamId, status_extracao: 'confirmado' })
      .select('id')
      .single()
    if (error) return res.status(500).json({ erro: error.message })
    syllabusId = novoSyllabus.id
  } else {
    await supabaseAdmin.from('syllabi').update({ status_extracao: 'confirmado' }).eq('id', syllabusId)
  }

  for (const [ordemMateria, disciplina] of disciplinas.entries()) {
    const { data: materia, error: erroMateria } = await supabaseAdmin
      .from('syllabus_subjects')
      .insert({ user_id: req.usuario.id, syllabus_id: syllabusId, nome: disciplina.nome, ordem: ordemMateria })
      .select('id')
      .single()

    if (erroMateria) return res.status(500).json({ erro: erroMateria.message })

    const itensParaInserir = (disciplina.assuntos ?? []).flatMap((assunto, ordemAssunto) => {
      if (!assunto.subassuntos || assunto.subassuntos.length === 0) {
        return [{ user_id: req.usuario.id, syllabus_subject_id: materia.id, assunto: assunto.nome, ordem: ordemAssunto }]
      }
      return assunto.subassuntos.map((sub, i) => ({
        user_id: req.usuario.id,
        syllabus_subject_id: materia.id,
        assunto: assunto.nome,
        subassunto: sub,
        ordem: ordemAssunto * 100 + i,
      }))
    })

    if (itensParaInserir.length > 0) {
      const { error: erroItens } = await supabaseAdmin.from('syllabus_items').insert(itensParaInserir)
      if (erroItens) return res.status(500).json({ erro: erroItens.message })
    }
  }

  res.status(201).json({ syllabusId })
}
