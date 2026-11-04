import { Router } from 'express'
import multer from 'multer'
import { verificarSessao } from '../middlewares/verificarSessao.js'
import { verificarAdmin } from '../middlewares/verificarAdmin.js'
import { disponiveis, buscar, montarSimuladoReal, importar, importarLote, importarTexto, catalogo } from '../controllers/bancoQuestoesController.js'

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 20 * 1024 * 1024 } })

const router = Router()
router.use(verificarSessao)

// Aluno: consulta o banco de questões reais relevantes ao seu concurso.
router.get('/disponiveis', disponiveis)
router.get('/buscar', buscar)
router.post('/montar-simulado', montarSimuladoReal)

// Admin: curadoria do banco público (importa provas, lista catálogo).
router.post('/importar', verificarAdmin, upload.single('arquivo'), importar)
router.post('/importar-lote', verificarAdmin, upload.array('arquivos', 20), importarLote)
router.post('/importar-texto', verificarAdmin, importarTexto)
router.get('/catalogo', verificarAdmin, catalogo)

export default router
