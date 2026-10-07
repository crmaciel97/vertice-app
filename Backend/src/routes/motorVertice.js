import { Router } from 'express'
import { verificarSessao } from '../middlewares/verificarSessao.js'
import { obterPriorizacao, obterProjecao, obterVerticeScore } from '../controllers/motorVerticeController.js'

const router = Router()

router.use(verificarSessao)
router.get('/priorizacao', obterPriorizacao)
router.get('/projecao', obterProjecao)
router.get('/score', obterVerticeScore)

export default router
