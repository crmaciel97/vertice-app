import { Router } from 'express'
import { verificarSessao } from '../middlewares/verificarSessao.js'
import { obterInsightCronograma, aplicarInsightCronograma, obterInsightDesempenho } from '../controllers/insightsController.js'

const router = Router()
router.use(verificarSessao)

router.get('/cronograma', obterInsightCronograma)
router.post('/cronograma/aplicar', aplicarInsightCronograma)
router.get('/desempenho', obterInsightDesempenho)

export default router
