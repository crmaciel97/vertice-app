import { Router } from 'express'
import multer from 'multer'
import { verificarSessao } from '../middlewares/verificarSessao.js'
import { obterQuadro, atualizarLayout, uploadFoto, removerFoto } from '../controllers/dreamBoardController.js'

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 8 * 1024 * 1024 } })

const router = Router()
router.use(verificarSessao)

router.get('/', obterQuadro)
router.put('/layout', atualizarLayout)
router.post('/fotos', upload.single('foto'), uploadFoto)
router.delete('/fotos/:id', removerFoto)

export default router
