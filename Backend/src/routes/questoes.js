import { Router } from 'express'
import { verificarSessao } from '../middlewares/verificarSessao.js'
import { obterContagem } from '../controllers/contagemQuestoesController.js'

const router = Router()
router.use(verificarSessao)

router.get('/contagem', obterContagem)

export default router
