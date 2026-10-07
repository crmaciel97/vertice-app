import { Router } from 'express'
import multer from 'multer'
import { verificarSessao } from '../middlewares/verificarSessao.js'
import { chat, incidenciaProvas, listarHistorico } from '../controllers/verticeIaController.js'

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 20 * 1024 * 1024 } })

const router = Router()
router.use(verificarSessao)

router.get('/historico', listarHistorico)
router.post('/chat', upload.single('arquivo'), chat)
router.post('/incidencia', upload.single('arquivo'), incidenciaProvas)

export default router
