// Capturas do painel logado SEM conta real: a sessão é falsa (localStorage) e TODA
// requisição ao Supabase e ao backend é respondida aqui com dados de exemplo.
// Nada sai para o servidor de verdade. Uso (com `npm run dev` rodando):
//   node scripts/capturas-painel.mjs
import { chromium } from '@playwright/test'
import { readFileSync, mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const BASE = process.env.BASE_URL ?? 'http://localhost:5173'
const env = Object.fromEntries(
  readFileSync(fileURLToPath(new URL('../.env', import.meta.url)), 'utf8')
    .split(/\r?\n/)
    .filter((l) => l.includes('=') && !l.startsWith('#'))
    .map((l) => [l.slice(0, l.indexOf('=')).trim(), l.slice(l.indexOf('=') + 1).trim()]),
)
const SUPABASE = new URL(env.VITE_SUPABASE_URL)
const API = new URL(env.VITE_API_URL ?? 'http://localhost:3333')
const pasta = fileURLToPath(new URL('../capturas/', import.meta.url))
mkdirSync(pasta, { recursive: true })

// ---------- dados de exemplo ----------
const hoje = new Date()
const dia = (n) => new Date(hoje.getTime() + n * 86400000).toISOString().slice(0, 10)
const USER = {
  id: '00000000-0000-4000-8000-000000000001',
  email: 'exemplo@exemplo.com',
  email_confirmed_at: '2026-01-01T00:00:00Z',
  aud: 'authenticated',
  role: 'authenticated',
  app_metadata: {},
  user_metadata: {},
}
const PROFILE = {
  id: USER.id,
  nome_completo: 'Marina Souza',
  plano: 'performance',
  onboarding_concluido: true,
  trial_expira_em: dia(30),
  tour_concluido: true,
}
const CONCURSO = { id: 'c1', nome_concurso: 'TJ-SP · Escrevente', banca: 'Vunesp', ativo: true, prioridade: 1, data_prova: dia(74) }
const item = (id, assunto) => ({ id, assunto })
const QUESTOES = [
  {
    id: 'q1',
    enunciado:
      'Sobre a anulação e a revogação dos atos administrativos, assinale a alternativa correta.',
    alternativas: [
      'A revogação pode atingir atos vinculados.',
      'A anulação decorre de razões de conveniência e oportunidade.',
      'A Administração pode anular seus próprios atos quando eivados de vícios que os tornem ilegais.',
      'A revogação produz efeitos retroativos (ex tunc).',
      'Somente o Poder Judiciário pode anular atos administrativos.',
    ],
    prova_origem: 'Vunesp · TJ-SP 2023 · Escrevente',
  },
  { id: 'q2', enunciado: 'Assinale a alternativa em que a concordância verbal está correta.', alternativas: ['a', 'b', 'c', 'd', 'e'], origem: 'ia_gerada' },
  { id: 'q3', enunciado: 'Questão 3', alternativas: ['a', 'b', 'c', 'd', 'e'] },
  { id: 'q4', enunciado: 'Questão 4', alternativas: ['a', 'b', 'c', 'd', 'e'] },
  { id: 'q5', enunciado: 'Questão 5', alternativas: ['a', 'b', 'c', 'd', 'e'] },
]

const mat = (nome) => ({ syllabus_subjects: { nome } })
const BLOCOS = [
  ...[1, 2, 3, 4, 5].flatMap((d) => [
    { id: `t${d}`, dia_semana: d, hora_inicio: '08:00:00', hora_fim: '09:00:00', categoria: 'trabalho' },
    { id: `u${d}`, dia_semana: d, hora_inicio: '09:00:00', hora_fim: '10:00:00', categoria: 'trabalho' },
    { id: `a${d}`, dia_semana: d, hora_inicio: '19:00:00', hora_fim: '20:00:00', categoria: 'estudo', tipo_atividade: 'teoria',
      syllabus_subjects: { nome: ['Língua Portuguesa', 'Direito Administrativo', 'Direito Constitucional', 'Matemática', 'Língua Portuguesa'][d - 1] } },
    { id: `b${d}`, dia_semana: d, hora_inicio: '20:00:00', hora_fim: '21:00:00', categoria: 'estudo', tipo_atividade: 'questoes',
      syllabus_subjects: { nome: ['Direito Administrativo', 'Matemática', 'Língua Portuguesa', 'Direito Constitucional', 'Direito Administrativo'][d - 1] } },
  ]),
  { id: 's1', dia_semana: 6, hora_inicio: '09:00:00', hora_fim: '10:00:00', categoria: 'estudo', tipo_atividade: 'simulado', ...mat('Direito Constitucional') },
]

const API_FIXTURES = [
  [/^\/target-exams/, [CONCURSO]],
  [/^\/motor-vertice\/priorizacao/, [
    { item: item('i1', 'Atos administrativos'), materia: { nome: 'Direito Administrativo' }, score: 82, motivos: ['Peso 3 no edital (matéria "Direito Administrativo")', '9 dia(s) sem revisar este assunto'] },
    { item: item('i2', 'Concordância verbal'), materia: { nome: 'Língua Portuguesa' }, score: 71, motivos: [] },
    { item: item('i3', 'Direitos fundamentais'), materia: { nome: 'Direito Constitucional' }, score: 64, motivos: [] },
    { item: item('i4', 'Porcentagem'), materia: { nome: 'Matemática' }, score: 58, motivos: [] },
  ]],
  [/^\/exam-calendar/, [{ id: 'p1', nome_prova: 'TJ-SP · Escrevente', data_prova: dia(74), exam_calendar_checklist_items: [
    { id: 'k1', descricao: 'Inscrição', prazo: dia(-3), concluido: true },
    { id: 'k2', descricao: 'Pagamento da taxa', prazo: dia(5), concluido: false },
    { id: 'k3', descricao: 'Conferir local de prova', prazo: dia(60), concluido: false },
  ] }]],
  [/^\/cronograma/, BLOCOS],
  [/^\/custom-categories/, []],
  [/^\/modelos-estudo$/, []],
  [/^\/study-sessions\/sequencia/, { atual: 12, recorde: 19, estudouHoje: false }],
  [/^\/reviews/, { hoje: [{}, {}, {}], atrasadas: [{}], proximas: [], concluidas: [] }],
  [/^\/flashcards/, { paraRevisarHoje: new Array(18).fill({}), cartoes: [] }],
  [/^\/error-notebook/, new Array(7).fill({ status: 'pendente' })],
  [/^\/modelos-estudo\/atual/, { configuracao: { automatico: true, label: 'Intermediário', questoesPorDiaSugerido: 40, simuladosPorSemana: 2 } }],
  [/^\/questoes\/contagem/, { geral: { total: 22 } }],
  [/^\/mock-exams\/[^/]+\/conferir/, {
    acertou: false,
    respostaCorreta: 'c',
    justificativa:
      'A Administração pode anular seus próprios atos ilegais (Súmula 473 do STF). A revogação atinge atos válidos, por conveniência e oportunidade, e não retroage.',
  }],
  [/^\/mock-exams\/gerar/, { simulado: { id: 's1' }, questoes: QUESTOES }],
  [/^\/banco-questoes\/disponiveis/, { contagem: { total: 0, doConcurso: 0, mesmaBanca: 0, nivelSimilar: 0 } }],
  [/^\/mock-exams\/ranking/, { ranking: [] }],
  [/^\/banco-de-horas\/planejado-x-realizado/, { comparativoPorSemana: [], horasPorTecnica: [], insights: [] }],
  [/^\/mock-exams/, []],
  [/^\/syllabus/, { materias: [] }],
  [/^\/desempenho/, {
    semDados: false,
    horasPorDia: [1, 2, 3, 4, 5, 6, 7].map((n) => ({ data: dia(-n), horas: [2.1, 1.4, 3.2, 0, 2.6, 1.9, 2.4][n - 1] })).reverse(),
    horasPorDisciplina: [
      { disciplina: 'Língua Portuguesa', horas: 9.5 },
      { disciplina: 'Direito Administrativo', horas: 7.2 },
      { disciplina: 'Direito Constitucional', horas: 6.1 },
      { disciplina: 'Matemática', horas: 3.4 },
    ],
    planejadoXRealizado: [],
    questoesPorHora: [],
    eficienciaPorTecnica: [],
    simulados: {
      semDados: false,
      totalSimulados: 5,
      mediaGeral: 63.2,
      historico: [52, 58, 61, 70, 75].map((nota, i) => ({ id: `s${i}`, nome: `Simulado ${i + 1}`, data: dia(-30 + i * 6), nota, totalAcertos: nota / 5, totalQuestoes: 20 })),
      notaPorMateria: [
        { disciplina: 'Matemática', totalQuestoes: 20, totalAcertos: 8, percentualAcerto: 40 },
        { disciplina: 'Direito Administrativo', totalQuestoes: 24, totalAcertos: 13, percentualAcerto: 54 },
        { disciplina: 'Direito Constitucional', totalQuestoes: 26, totalAcertos: 18, percentualAcerto: 69 },
        { disciplina: 'Língua Portuguesa', totalQuestoes: 30, totalAcertos: 23, percentualAcerto: 77 },
      ],
      notaPorBanca: [
        { banca: 'FCC', totalQuestoes: 20, totalAcertos: 10, percentualAcerto: 50 },
        { banca: 'Vunesp', totalQuestoes: 80, totalAcertos: 52, percentualAcerto: 65 },
      ],
    },
  }],
]

function respostaApi(caminho) {
  for (const [re, dado] of API_FIXTURES) if (re.test(caminho)) return dado
  return []
}

function respostaSupabase(url, req) {
  if (url.pathname.includes('/auth/v1/user')) return USER
  if (url.pathname.includes('/auth/v1/')) return {}
  const objeto = (req.headers()['accept'] ?? '').includes('vnd.pgrst.object')
  if (url.pathname.endsWith('/profiles')) return objeto ? PROFILE : [PROFILE]
  if (url.pathname.endsWith('/target_exams')) return objeto ? CONCURSO : [CONCURSO]
  return objeto ? null : []
}

// ---------- sessão falsa ----------
const exp = Math.floor(Date.now() / 1000) + 3600 * 24
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url')
const SESSAO = {
  access_token: `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: USER.id, exp, role: 'authenticated' })}.assinatura`,
  refresh_token: 'falso',
  token_type: 'bearer',
  expires_in: 86400,
  expires_at: exp,
  user: USER,
}
const CHAVE = `sb-${SUPABASE.hostname.split('.')[0]}-auth-token`

async function novaPagina(navegador, largura) {
  const pagina = await navegador.newPage({ viewport: { width: largura, height: 800 }, reducedMotion: 'reduce' })
  await pagina.addInitScript(
    ([chave, sessao]) => {
      localStorage.setItem(chave, JSON.stringify(sessao))
      localStorage.setItem('vertice_tour_visto', '1')
    },
    [CHAVE, SESSAO],
  )
  await pagina.route('**/*', (route) => {
    const req = route.request()
    const url = new URL(req.url())
    if (url.host === SUPABASE.host && url.pathname.startsWith(SUPABASE.pathname.replace(/\/$/, ''))) {
      return route.fulfill({ json: respostaSupabase(url, req) })
    }
    if (url.host === API.host && url.pathname.startsWith(API.pathname.replace(/\/$/, ''))) {
      const caminho = url.pathname.slice(API.pathname.replace(/\/$/, '').length) + url.search
      if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' } })
      return route.fulfill({ json: respostaApi(caminho), headers: { 'access-control-allow-origin': '*' } })
    }
    return route.continue()
  })
  pagina.on('pageerror', (e) => console.log('  erro na página:', e.message))
  return pagina
}

async function capturar(pagina, nome, largura) {
  await pagina.evaluate(() => document.fonts.ready)
  await pagina.waitForTimeout(400)
  const arquivo = `${nome}-${largura}.png`
  await pagina.screenshot({ path: pasta + arquivo, fullPage: true })
  const lateral = await pagina.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)
  console.log(arquivo + (lateral ? '  ⚠ rolagem lateral' : ''))
}

const navegador = await chromium.launch()
for (const largura of [360, 768, 1280]) {
  const pagina = await novaPagina(navegador, largura)

  await pagina.goto(`${BASE}/hoje`, { waitUntil: 'networkidle' })
  await capturar(pagina, 'painel-hoje', largura)

  await pagina.goto(`${BASE}/desempenho`, { waitUntil: 'networkidle' })
  await capturar(pagina, 'painel-desempenho', largura)

  for (const rota of ['cronograma', 'calendario-provas']) {
    await pagina.goto(`${BASE}/${rota}`, { waitUntil: 'networkidle' })
    await capturar(pagina, `painel-${rota}`, largura)
  }

  await pagina.goto(`${BASE}/simulados`, { waitUntil: 'networkidle' })
  await pagina.getByRole('button', { name: /Gerar simulado por IA/ }).click()
  await pagina.getByRole('radio').nth(1).click()
  await capturar(pagina, 'painel-questao-marcada', largura)
  await pagina.getByRole('button', { name: 'Conferir resposta' }).click()
  await pagina.getByText('Errada. A correta é a c).').waitFor()
  await capturar(pagina, 'painel-questao-corrigida', largura)

  await pagina.close()
}
await navegador.close()
