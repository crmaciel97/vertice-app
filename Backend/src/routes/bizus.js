import { Router } from 'express'
import { verificarSessao } from '../middlewares/verificarSessao.js'
import { listarBizus, criarBizu, atualizarBizu, removerBizu } from '../controllers/bizusController.js'

const router = Router()
router.use(verificarSessao)

router.get('/', listarBizus)
router.post('/', criarBizu)
router.put('/:id', atualizarBizu)
router.delete('/:id', removerBizu)

export default router
