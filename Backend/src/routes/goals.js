import { Router } from 'express'
import { verificarSessao } from '../middlewares/verificarSessao.js'
import { listarMetas, criarMeta, removerMeta } from '../controllers/goalsController.js'

const router = Router()
router.use(verificarSessao)

router.get('/', listarMetas)
router.post('/', criarMeta)
router.delete('/:id', removerMeta)

export default router
