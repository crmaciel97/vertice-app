import { Router } from 'express'
import multer from 'multer'
import { verificarSessao } from '../middlewares/verificarSessao.js'
import { uploadEdital, confirmarExtracao } from '../controllers/editalUploadController.js'

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 20 * 1024 * 1024 } })

const router = Router()
router.use(verificarSessao)

router.post('/upload', upload.single('arquivo'), uploadEdital)
router.post('/confirmar-extracao', confirmarExtracao)

export default router
