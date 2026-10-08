import { Router } from 'express'
import { verificarSessao } from '../middlewares/verificarSessao.js'
import { gerarFlashcards, listarFlashcards, revisarFlashcard, removerFlashcard } from '../controllers/flashcardsController.js'

const router = Router()
router.use(verificarSessao)

router.post('/gerar', gerarFlashcards)
router.get('/', listarFlashcards)
router.post('/:id/revisar', revisarFlashcard)
router.delete('/:id', removerFlashcard)

export default router
