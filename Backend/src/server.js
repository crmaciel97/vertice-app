import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import saudeRoutes from './routes/saude.js'
import profileRoutes from './routes/profile.js'
import onboardingRoutes from './routes/onboarding.js'
import targetExamsRoutes from './routes/targetExams.js'
import syllabusRoutes from './routes/syllabus.js'
import cronogramaRoutes from './routes/cronograma.js'
import examCalendarRoutes from './routes/examCalendar.js'
import mockExamsRoutes from './routes/mockExams.js'
import motorVerticeRoutes from './routes/motorVertice.js'
import studySessionsRoutes from './routes/studySessions.js'
import editalRoutes from './routes/edital.js'
import usoIaRoutes from './routes/usoIa.js'
import desempenhoRoutes from './routes/desempenho.js'
import insightsRoutes from './routes/insights.js'
import verticeIaRoutes from './routes/verticeIa.js'
import errorNotebookRoutes from './routes/errorNotebook.js'
import reviewsRoutes from './routes/reviews.js'
import goalsRoutes from './routes/goals.js'
import rewardsRoutes from './routes/rewards.js'
import customCategoriesRoutes from './routes/customCategories.js'
import ritualRoutes from './routes/ritual.js'
import dreamBoardRoutes from './routes/dreamBoard.js'
import bancoDeHorasRoutes from './routes/bancoDeHoras.js'
import redacaoRoutes from './routes/redacao.js'
import modelosEstudoRoutes from './routes/modelosEstudo.js'
import adminRoutes from './routes/admin.js'
import questoesRoutes from './routes/questoes.js'
import flashcardsRoutes from './routes/flashcards.js'
import bizusRoutes from './routes/bizus.js'
import bancoQuestoesRoutes from './routes/bancoQuestoes.js'
import assinaturaRoutes from './routes/assinatura.js'

const app = express()

// FRONTEND_URL aceita uma ou mais origens separadas por vírgula — útil em produção
// pra liberar tanto o domínio do Render quanto um domínio próprio, sem derrubar o
// dev local caso alguém esqueça de incluir localhost na env var de produção.
const origensPermitidas = (process.env.FRONTEND_URL ?? 'http://localhost:5173')
  .split(',')
  .map((origem) => origem.trim())
  .filter(Boolean)

app.use(cors({ origin: origensPermitidas }))
// Limite de corpo: editais/redações chegam como texto extraído (não o arquivo
// bruto, que vai por multipart), então 2 MB cobre com folga e evita payloads abusivos.
app.use(express.json({ limit: '2mb' }))

// Rotas por módulo — cada nova fase do build adiciona seu próprio arquivo em src/routes/.
app.use('/saude', saudeRoutes)
app.use('/profile', profileRoutes)
app.use('/onboarding', onboardingRoutes)
app.use('/target-exams', targetExamsRoutes)
app.use('/syllabus', syllabusRoutes)
app.use('/cronograma', cronogramaRoutes)
app.use('/exam-calendar', examCalendarRoutes)
app.use('/mock-exams', mockExamsRoutes)
app.use('/motor-vertice', motorVerticeRoutes)
app.use('/study-sessions', studySessionsRoutes)
app.use('/edital', editalRoutes)
app.use('/uso-ia', usoIaRoutes)
app.use('/desempenho', desempenhoRoutes)
app.use('/insights', insightsRoutes)
app.use('/vertice-ia', verticeIaRoutes)
app.use('/error-notebook', errorNotebookRoutes)
app.use('/reviews', reviewsRoutes)
app.use('/goals', goalsRoutes)
app.use('/rewards', rewardsRoutes)
app.use('/custom-categories', customCategoriesRoutes)
app.use('/ritual', ritualRoutes)
app.use('/dream-board', dreamBoardRoutes)
app.use('/banco-de-horas', bancoDeHorasRoutes)
app.use('/redacao', redacaoRoutes)
app.use('/modelos-estudo', modelosEstudoRoutes)
app.use('/admin', adminRoutes)
app.use('/questoes', questoesRoutes)
app.use('/flashcards', flashcardsRoutes)
app.use('/bizus', bizusRoutes)
app.use('/banco-questoes', bancoQuestoesRoutes)
app.use('/assinatura', assinaturaRoutes)

// 404 em JSON para qualquer rota não registrada (antes caía no HTML padrão do Express).
app.use((req, res) => {
  res.status(404).json({ erro: 'Rota não encontrada.' })
})

// Tratador de erros global: garante que qualquer exceção não capturada vire um JSON
// 500 limpo em vez de vazar stack trace ou derrubar a conexão sem resposta.
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error('[vertice-backend] erro não tratado:', err)
  if (res.headersSent) return
  res.status(err.status || 500).json({ erro: 'Erro interno no servidor.' })
})

const porta = process.env.PORT ?? 3333
app.listen(porta, () => {
  console.log(`[vertice-backend] rodando em http://localhost:${porta}`)
})
