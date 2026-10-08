import { Router } from 'express'
import { verificarSessao } from '../middlewares/verificarSessao.js'
import {
  listarModelos,
  obterModeloAtual,
  definirModelo,
  definirProtegido,
  definirPreferenciasHorario,
  preVisualizarAgenda,
  gerarAgenda,
} from '../controllers/modelosEstudoController.js'

const router = Router()
router.use(verificarSessao)

router.get('/', listarModelos)
router.get('/atual', obterModeloAtual)
router.put('/atual', definirModelo)
router.put('/protegido/:id', definirProtegido)
router.put('/preferencias-horario', definirPreferenciasHorario)
router.get('/pre-visualizar', preVisualizarAgenda)
router.post('/gerar-agenda', gerarAgenda)

export default router
