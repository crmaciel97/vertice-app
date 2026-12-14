import { Router } from 'express'
import { verificarSessao } from '../middlewares/verificarSessao.js'
import { listarSimulados, criarSimulado, removerSimulado } from '../controllers/mockExamsController.js'
import { gerarSimulado, responderSimulado, obterDetalheSimulado, conferirQuestao } from '../controllers/simuladosIaController.js'
import { obterRanking } from '../controllers/mockExamsController.js'

const router = Router()

router.use(verificarSessao)
router.get('/', listarSimulados)
router.get('/ranking', obterRanking)
router.post('/', criarSimulado)
router.delete('/:id', removerSimulado)
router.post('/gerar', gerarSimulado)
router.post('/:id/responder', responderSimulado)
router.post('/:id/conferir', conferirQuestao)
router.get('/:id/detalhe', obterDetalheSimulado)

export default router
