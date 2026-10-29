import { supabaseAdmin } from '../config/supabaseClient.js'

// Banco de questões de PROVA REAL (públicas, user_id null) com busca por relevância
// em relação ao concurso-alvo do aluno.
//
// Estratégia de similaridade (pedido do usuário: "puxar os bancos dos concursos mais
// parecidos por nível de dificuldade, mas tendo também as questões antigas do próprio
// concurso"):
//   - Camada 1 (mais relevante): mesmo ÓRGÃO do concurso-alvo → são as "provas antigas
//     do concurso que o aluno vai fazer".
//   - Camada 2: mesma BANCA (estilo de prova idêntico, mesmo que outro órgão).
//   - Camada 3: mesmo NÍVEL de escolaridade (dificuldade comparável).
// Cada questão recebe um score de relevância; o resultado vem ordenado por ele.

function normalizar(texto) {
  return (texto ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim()
}

// Pontua o quão parecida uma questão é com o concurso-alvo.
export function scoreRelevancia(questao, alvo) {
  let score = 0
  const qOrgao = normalizar(questao.orgao)
  const qBanca = normalizar(questao.banca)
  const qNivel = normalizar(questao.nivel)
  const qCargo = normalizar(questao.cargo)

  if (qOrgao && qOrgao === normalizar(alvo.orgao)) score += 100 // prova antiga do próprio concurso
  if (qCargo && qCargo === normalizar(alvo.cargo)) score += 30
  if (qBanca && qBanca === normalizar(alvo.banca)) score += 50 // mesmo estilo de banca
  if (qNivel && qNivel === normalizar(alvo.nivel)) score += 20 // dificuldade comparável
  return score
}

// Rótulo legível da origem da questão em relação ao alvo, para a interface mostrar
// honestamente de onde cada questão veio.
export function rotuloProcedencia(questao, alvo) {
  if (normalizar(questao.orgao) === normalizar(alvo.orgao) && questao.orgao) return 'Prova anterior do seu concurso'
  if (normalizar(questao.banca) === normalizar(alvo.banca) && questao.banca) return `Mesma banca (${questao.banca})`
  if (normalizar(questao.nivel) === normalizar(alvo.nivel) && questao.nivel) return 'Concurso de nível similar'
  return 'Prova real'
}

/**
 * Busca questões reais relevantes para um concurso-alvo.
 * @param {object} alvo - { orgao, banca, nivel, cargo }
 * @param {object} opcoes - { disciplinas?: string[], assuntos?: string[], limite?: number, somenteConcurso?: boolean }
 */
export async function buscarQuestoesReais(alvo, opcoes = {}) {
  const { disciplinas, assuntos, limite = 30, somenteConcurso = false } = opcoes

  let query = supabaseAdmin
    .from('questions')
    .select('id, enunciado, alternativas, resposta_correta, justificativa, banca, orgao, cargo, ano, nivel, disciplina, assunto, dificuldade, prova_origem')
    .is('user_id', null)
    .eq('origem', 'prova_real')

  // "Só o meu concurso" = filtra por órgão do alvo (provas antigas do próprio concurso).
  if (somenteConcurso && alvo.orgao) {
    query = query.ilike('orgao', alvo.orgao)
  } else if (alvo.orgao || alvo.banca || alvo.nivel) {
    // Caso geral: traz do mesmo órgão, mesma banca OU mesmo nível (o score ordena depois).
    // Valores vão entre aspas duplas porque o PostgREST usa vírgula como separador de
    // condições no .or() — um órgão/banca com vírgula ou espaço quebraria a query sem isso.
    const aspas = (v) => `"${String(v).replace(/"/g, '')}"`
    const ors = []
    if (alvo.orgao) ors.push(`orgao.ilike.${aspas(alvo.orgao)}`)
    if (alvo.banca) ors.push(`banca.ilike.${aspas(alvo.banca)}`)
    if (alvo.nivel) ors.push(`nivel.eq.${aspas(normalizar(alvo.nivel))}`)
    if (ors.length) query = query.or(ors.join(','))
  }

  if (Array.isArray(disciplinas) && disciplinas.length) query = query.in('disciplina', disciplinas)
  if (Array.isArray(assuntos) && assuntos.length) query = query.in('assunto', assuntos)

  // Busca um excedente e reordena por relevância no app (o Postgres não computa o score).
  const { data, error } = await query.limit(limite * 4)
  if (error) throw error

  const ordenadas = (data ?? [])
    .map((q) => ({ ...q, _score: scoreRelevancia(q, alvo), procedencia: rotuloProcedencia(q, alvo) }))
    .sort((a, b) => b._score - a._score)
    .slice(0, limite)

  return ordenadas
}

// Quantas questões reais existem para um alvo, quebradas por procedência — serve pra
// interface dizer honestamente "você tem N do seu concurso, M de bancas similares".
export async function contarDisponiveis(alvo) {
  const { data, error } = await supabaseAdmin
    .from('questions')
    .select('orgao, banca, nivel')
    .is('user_id', null)
    .eq('origem', 'prova_real')
    .limit(5000)
  if (error) throw error

  let doConcurso = 0
  let mesmaBanca = 0
  let nivelSimilar = 0
  for (const q of data ?? []) {
    if (normalizar(q.orgao) === normalizar(alvo.orgao) && q.orgao) doConcurso++
    else if (normalizar(q.banca) === normalizar(alvo.banca) && q.banca) mesmaBanca++
    else if (normalizar(q.nivel) === normalizar(alvo.nivel) && q.nivel) nivelSimilar++
  }
  return { doConcurso, mesmaBanca, nivelSimilar, total: (data ?? []).length }
}
