import { Router } from 'express'
import { verificarSessao } from '../middlewares/verificarSessao.js'
import { buscarMeuProfile, atualizarMeuProfile } from '../controllers/profileController.js'

const router = Router()

router.get('/me', verificarSessao, buscarMeuProfile)
router.put('/me', verificarSessao, atualizarMeuProfile)

export default router
