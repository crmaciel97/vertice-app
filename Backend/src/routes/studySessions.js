import { Router } from 'express'
import { verificarSessao } from '../middlewares/verificarSessao.js'
import { iniciarSessao, finalizarSessao, descartarSessao, listarSessoesRecentes, obterSequencia } from '../controllers/studySessionsController.js'

const router = Router()

router.use(verificarSessao)
router.get('/', listarSessoesRecentes)
router.get('/sequencia', obterSequencia)
router.post('/', iniciarSessao)
router.put('/:id/finalizar', finalizarSessao)
router.delete('/:id', descartarSessao)

export default router
