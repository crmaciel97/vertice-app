import { Router } from 'express'
import { verificarSessao } from '../middlewares/verificarSessao.js'
import { concluirOnboarding } from '../controllers/onboardingController.js'

const router = Router()

router.post('/', verificarSessao, concluirOnboarding)

export default router
