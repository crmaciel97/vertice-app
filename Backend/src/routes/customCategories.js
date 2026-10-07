import { Router } from 'express'
import { verificarSessao } from '../middlewares/verificarSessao.js'
import { listarCategorias, criarCategoria, removerCategoria } from '../controllers/customCategoriesController.js'

const router = Router()
router.use(verificarSessao)

router.get('/', listarCategorias)
router.post('/', criarCategoria)
router.delete('/:id', removerCategoria)

export default router
