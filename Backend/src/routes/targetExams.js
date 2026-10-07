import { Router } from 'express'
import { verificarSessao } from '../middlewares/verificarSessao.js'
import { listarConcursos, criarConcurso, atualizarConcurso, desativarConcurso } from '../controllers/targetExamsController.js'

const router = Router()
router.use(verificarSessao)

router.get('/', listarConcursos)
router.post('/', criarConcurso)
router.put('/:id', atualizarConcurso)
router.delete('/:id', desativarConcurso)

export default router
