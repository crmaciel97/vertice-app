import { Router } from 'express'
import { verificarSessao } from '../middlewares/verificarSessao.js'
import { verificarAdmin } from '../middlewares/verificarAdmin.js'
import {
  obterRelatorio,
  listarUsuarios,
  criarUsuario,
  editarUsuario,
  congelarUsuario,
  excluirUsuario,
  listarCupons,
  criarCupom,
  atualizarCupom,
  removerCupom,
  aplicarCupom,
} from '../controllers/adminController.js'

const router = Router()
router.use(verificarSessao, verificarAdmin)

router.get('/relatorio', obterRelatorio)

router.get('/usuarios', listarUsuarios)
router.post('/usuarios', criarUsuario)
router.put('/usuarios/:id', editarUsuario)
router.put('/usuarios/:id/congelar', congelarUsuario)
router.delete('/usuarios/:id', excluirUsuario)

router.get('/cupons', listarCupons)
router.post('/cupons', criarCupom)
router.put('/cupons/:id', atualizarCupom)
router.delete('/cupons/:id', removerCupom)
router.post('/cupons/:id/aplicar', aplicarCupom)

export default router
