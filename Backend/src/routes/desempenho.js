import { Router } from 'express'
import { verificarSessao } from '../middlewares/verificarSessao.js'
import { obterDesempenho } from '../controllers/desempenhoController.js'

const router = Router()
router.get('/', verificarSessao, obterDesempenho)
export default router
