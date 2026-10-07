import { Router } from 'express'
import { verificarSessao } from '../middlewares/verificarSessao.js'
import { iniciarSessao, finalizarSessao, descartarSessao, listarSessoesRecentes } from '../controllers/studySessionsController.js'

const router = Router()

router.use(verificarSessao)
router.get('/', listarSessoesRecentes)
router.post('/', iniciarSessao)
router.put('/:id/finalizar', finalizarSessao)
router.delete('/:id', descartarSessao)

export default router
