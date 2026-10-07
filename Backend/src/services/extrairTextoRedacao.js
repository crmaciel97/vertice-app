import mammoth from 'mammoth'
import { extrairTextoPdf } from './extrairTextoPdf.js'
import { transcreverImagem } from './ia.js'

const PROMPT_TRANSCRICAO = `Transcreva EXATAMENTE o texto desta redação manuscrita ou digitada, palavra por palavra,
incluindo erros de ortografia/gramática (não corrija nada — a avaliação depende do texto original).
Preserve os parágrafos. Responda SOMENTE com o texto transcrito, sem comentários, sem markdown.`

// Extrai o texto de uma redação enviada em PDF, Word (.docx) ou imagem (PNG/JPG,
// inclusive foto de redação manuscrita, via OCR do GPT-4o Vision) — unifica os três
// formatos numa única função pra quem chama não precisar saber o tipo do arquivo.
export async function extrairTextoRedacao(file) {
  const mimetype = file.mimetype

  if (mimetype === 'application/pdf') {
    const texto = await extrairTextoPdf(file.buffer)
    return { texto, tipo: 'pdf' }
  }

  if (mimetype === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
    const resultado = await mammoth.extractRawText({ buffer: file.buffer })
    return { texto: resultado.value, tipo: 'word' }
  }

  if (mimetype === 'image/png' || mimetype === 'image/jpeg' || mimetype === 'image/jpg') {
    const base64 = file.buffer.toString('base64')
    const { texto } = await transcreverImagem({ base64, mimeType: mimetype, prompt: PROMPT_TRANSCRICAO })
    return { texto, tipo: 'imagem' }
  }

  throw new Error('Formato de arquivo não suportado. Envie PDF, Word (.docx) ou imagem (PNG/JPG).')
}
