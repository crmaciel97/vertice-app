import { Router } from 'express'
import { verificarSessao } from '../middlewares/verificarSessao.js'
import { listarRitual, criarItemRitual, removerItemRitual, marcarConclusaoRitual } from '../controllers/ritualController.js'

const router = Router()
router.use(verificarSessao)

router.get('/', listarRitual)
router.post('/', criarItemRitual)
router.delete('/:id', removerItemRitual)
router.post('/concluir', marcarConclusaoRitual)

export default router
