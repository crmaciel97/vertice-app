import { Router } from 'express'
import { verificarSessao } from '../middlewares/verificarSessao.js'
import {
  listarEdital,
  obterMetricas,
  criarOuObterSyllabus,
  criarMateria,
  removerMateria,
  criarItem,
  atualizarItem,
  removerItem,
} from '../controllers/syllabusController.js'

const router = Router()

router.use(verificarSessao)

router.get('/', listarEdital)
router.get('/metricas', obterMetricas)
router.post('/', criarOuObterSyllabus)
router.post('/materias', criarMateria)
router.delete('/materias/:id', removerMateria)
router.post('/itens', criarItem)
router.put('/itens/:id', atualizarItem)
router.delete('/itens/:id', removerItem)

export default router
