import { Router } from 'express'
import multer from 'multer'
import { verificarSessao } from '../middlewares/verificarSessao.js'
import { extrairModeloRedacao, obterModeloRedacao } from '../controllers/essayModelController.js'
import { gerarTema, listarTemas } from '../controllers/essayPromptController.js'
import { enviarRedacao, listarRedacoes, obterRedacao, removerRedacao } from '../controllers/essaysController.js'

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 20 * 1024 * 1024 } })

const router = Router()
router.use(verificarSessao)

router.post('/modelo/extrair', upload.single('arquivo'), extrairModeloRedacao)
router.get('/modelo', obterModeloRedacao)

router.post('/temas/gerar', gerarTema)
router.get('/temas', listarTemas)

router.post('/', upload.single('arquivo'), enviarRedacao)
router.get('/', listarRedacoes)
router.get('/:id', obterRedacao)
router.delete('/:id', removerRedacao)

export default router
