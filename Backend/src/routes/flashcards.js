import { Router } from 'express'
import multer from 'multer'
import { verificarSessao } from '../middlewares/verificarSessao.js'
import { gerarFlashcards, listarFlashcards, criarFlashcard, revisarFlashcard, removerFlashcard } from '../controllers/flashcardsController.js'

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 20 * 1024 * 1024 } })

const router = Router()
router.use(verificarSessao)

router.post('/gerar', upload.single('arquivo'), gerarFlashcards)
router.get('/', listarFlashcards)
router.post('/', criarFlashcard)
router.post('/:id/revisar', revisarFlashcard)
router.delete('/:id', removerFlashcard)

export default router
