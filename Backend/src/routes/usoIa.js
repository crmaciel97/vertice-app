import { Router } from 'express'
import { verificarSessao } from '../middlewares/verificarSessao.js'
import { obterUso } from '../controllers/usoIaController.js'

const router = Router()
router.get('/', verificarSessao, obterUso)
export default router
