import { Router } from 'express'
import { verificarSessao } from '../middlewares/verificarSessao.js'
import { listarBlocos, criarBloco, removerBloco } from '../controllers/cronogramaController.js'

const router = Router()

router.use(verificarSessao)
router.get('/', listarBlocos)
router.post('/', criarBloco)
router.delete('/:id', removerBloco)

export default router
