import { supabaseAdmin } from '../config/supabaseClient.js'
import { extrairTextoPdf } from './extrairTextoPdf.js'
import { chamarIaJson } from './ia.js'

// Importador de provas públicas: recebe o PDF de uma prova real aplicada (de banca
// pública) + metadados, extrai o texto, usa a IA para ESTRUTURAR as questões já
// existentes no PDF (não inventa nada — apenas transcreve/organiza o que a prova traz),
// e grava como questões 'prova_real' PÚBLICAS (user_id null), disponíveis a todos.
//
// Importante: aqui a IA atua como PARSER do conteúdo real da prova, não como geradora.
// O gabarito pode vir no próprio PDF ou ser informado à parte.

function montarPromptExtracao(texto) {
  return `Abaixo está o texto extraído de uma PROVA REAL de concurso público. Sua tarefa é APENAS
estruturar as questões de múltipla escolha que JÁ EXISTEM neste texto — não invente, não
reescreva, não crie questões novas. Transcreva fielmente enunciado e alternativas.

Para cada questão identificada, devolva: enunciado, alternativas (array), resposta_correta
(a letra, se o gabarito estiver presente no texto; senão null), disciplina e assunto
(inferidos do conteúdo), e dificuldade ("facil"|"medio"|"dificil", estimada).

Responda SOMENTE em JSON no formato:
{ "questoes": [ { "enunciado": "...", "alternativas": ["...","..."], "resposta_correta": "b"|null,
"disciplina": "...", "assunto": "...", "dificuldade": "medio" } ] }

Se o texto não contiver questões reconhecíveis, devolva { "questoes": [] }.

TEXTO DA PROVA:
"""
${texto.slice(0, 48000)}
"""`
}

/**
 * Importa uma prova a partir do TEXTO (já extraído de PDF, colado pelo admin, etc.)
 * para o banco de questões reais (públicas). Núcleo reusado pelo PDF e pelo lote.
 * @param {string} texto
 * @param {object} meta - { banca, orgao, cargo, ano, nivel, titulo, fonteUrl }
 * @returns {{ importedExamId: string, totalQuestoes: number, semGabarito: number }}
 */
export async function importarProvaTexto(texto, meta) {
  if (!texto || texto.trim().length < 50) {
    throw new Error('Texto muito curto para extrair questões.')
  }

  const { questoes } = await chamarIaJson({ prompt: montarPromptExtracao(texto) })
  const lista = Array.isArray(questoes) ? questoes : []
  if (lista.length === 0) {
    throw new Error('Nenhuma questão reconhecível foi encontrada neste PDF.')
  }

  // Registra a prova no catálogo.
  const prova_origem = [meta.banca, meta.orgao, meta.cargo, meta.ano].filter(Boolean).join(' · ')
  const { data: provaCat, error: erroCat } = await supabaseAdmin
    .from('imported_exams')
    .insert({
      banca: meta.banca ?? null,
      orgao: meta.orgao ?? null,
      cargo: meta.cargo ?? null,
      ano: meta.ano ?? null,
      nivel: meta.nivel ?? null,
      titulo: meta.titulo || prova_origem || 'Prova importada',
      fonte_url: meta.fonteUrl ?? null,
      total_questoes: lista.length,
    })
    .select()
    .single()
  if (erroCat) throw erroCat

  // Insere as questões como públicas (user_id null) e origem prova_real.
  const linhas = lista.map((q) => ({
    user_id: null,
    enunciado: q.enunciado,
    alternativas: q.alternativas ?? null,
    resposta_correta: q.resposta_correta ?? null,
    justificativa: q.justificativa ?? null,
    banca: meta.banca ?? null,
    orgao: meta.orgao ?? null,
    cargo: meta.cargo ?? null,
    ano: meta.ano ?? null,
    nivel: meta.nivel ?? null,
    disciplina: q.disciplina ?? null,
    assunto: q.assunto ?? null,
    dificuldade: ['facil', 'medio', 'dificil'].includes(q.dificuldade) ? q.dificuldade : 'medio',
    origem: 'prova_real',
    prova_origem,
    imported_exam_id: provaCat.id,
  }))

  const { error: erroIns } = await supabaseAdmin.from('questions').insert(linhas)
  if (erroIns) throw erroIns

  const semGabarito = linhas.filter((l) => !l.resposta_correta).length
  return { importedExamId: provaCat.id, totalQuestoes: linhas.length, semGabarito }
}

/**
 * Importa um PDF de prova (extrai o texto e delega para importarProvaTexto).
 */
export async function importarProvaPdf(pdfBuffer, meta) {
  const texto = await extrairTextoPdf(pdfBuffer)
  if (!texto || texto.trim().length < 50) {
    throw new Error('Não foi possível extrair texto do PDF (pode ser um PDF digitalizado/imagem).')
  }
  return importarProvaTexto(texto, meta)
}
