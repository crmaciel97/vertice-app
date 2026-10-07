import { Router } from 'express'
import { verificarSessao } from '../middlewares/verificarSessao.js'
import { obterBancoDeHoras, obterPlanejadoXRealizado } from '../controllers/bancoDeHorasController.js'

const router = Router()
router.use(verificarSessao)

router.get('/', obterBancoDeHoras)
router.get('/planejado-x-realizado', obterPlanejadoXRealizado)

export default router
