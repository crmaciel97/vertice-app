import { Router } from 'express'
import { verificarSessao } from '../middlewares/verificarSessao.js'
import { listarRevisoes, agendarRevisao, concluirRevisao } from '../controllers/reviewsController.js'

const router = Router()
router.use(verificarSessao)

router.get('/', listarRevisoes)
router.post('/', agendarRevisao)
router.put('/:id/concluir', concluirRevisao)

export default router
