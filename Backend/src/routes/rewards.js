import { Router } from 'express'
import { verificarSessao } from '../middlewares/verificarSessao.js'
import { listarRecompensas, listarExtrato, criarRecompensa, removerRecompensa, resgatar } from '../controllers/rewardsController.js'

const router = Router()
router.use(verificarSessao)

router.get('/', listarRecompensas)
router.get('/extrato', listarExtrato)
router.post('/', criarRecompensa)
router.delete('/:id', removerRecompensa)
router.post('/:id/resgatar', resgatar)

export default router
