import { Router } from 'express'
import { verificarSessao } from '../middlewares/verificarSessao.js'
import { listarRecompensas, criarRecompensa, removerRecompensa } from '../controllers/rewardsController.js'

const router = Router()
router.use(verificarSessao)

router.get('/', listarRecompensas)
router.post('/', criarRecompensa)
router.delete('/:id', removerRecompensa)

export default router
