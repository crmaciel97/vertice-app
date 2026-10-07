import { Router } from 'express'
import { verificarSessao } from '../middlewares/verificarSessao.js'
import {
  listarProvas,
  criarProva,
  removerProva,
  criarItemChecklist,
  atualizarItemChecklist,
  removerItemChecklist,
} from '../controllers/examCalendarController.js'

const router = Router()

router.use(verificarSessao)

router.get('/', listarProvas)
router.post('/', criarProva)
router.delete('/:id', removerProva)
router.post('/checklist', criarItemChecklist)
router.put('/checklist/:id', atualizarItemChecklist)
router.delete('/checklist/:id', removerItemChecklist)

export default router
