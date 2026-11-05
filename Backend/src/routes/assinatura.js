import { Router } from 'express'
import { verificarSessao } from '../middlewares/verificarSessao.js'
import { iniciarCheckout, status, cancelar, webhook } from '../controllers/assinaturaController.js'

const router = Router()

// Webhook do Asaas: chamado pelo servidor do Asaas, não pelo aluno — fica FORA do
// verificarSessao e se autentica pelo token no header (ver controller). Precisa vir
// antes do router.use(verificarSessao) pra não exigir JWT.
router.post('/webhook', webhook)

router.use(verificarSessao)
router.post('/checkout', iniciarCheckout)
router.get('/status', status)
router.post('/cancelar', cancelar)

export default router
