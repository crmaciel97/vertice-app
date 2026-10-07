import { Router } from 'express'

const router = Router()

// Rota simples para checar se o Backend está de pé — útil durante o desenvolvimento
// e para health checks de deploy nas fases futuras.
router.get('/', (req, res) => {
  res.json({ status: 'ok', servico: 'vertice-backend' })
})

export default router
