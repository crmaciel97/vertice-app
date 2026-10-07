import { Router } from 'express'
import { verificarSessao } from '../middlewares/verificarSessao.js'
import {
  listarCadernoErros,
  criarEntradaCadernoErros,
  atualizarEntradaCadernoErros,
  removerEntradaCadernoErros,
  insightsCadernoErros,
} from '../controllers/errorNotebookController.js'

const router = Router()
router.use(verificarSessao)

router.get('/', listarCadernoErros)
router.get('/insights', insightsCadernoErros)
router.post('/', criarEntradaCadernoErros)
router.put('/:id', atualizarEntradaCadernoErros)
router.delete('/:id', removerEntradaCadernoErros)

export default router
