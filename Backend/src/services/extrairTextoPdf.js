import { PDFParse } from 'pdf-parse'

// Wrapper isolado sobre pdf-parse v2 (API baseada em classe, diferente da v1 que era
// uma função simples) — se a lib mudar de novo, só este arquivo precisa mudar.
export async function extrairTextoPdf(buffer) {
  const parser = new PDFParse({ data: buffer })
  const resultado = await parser.getText()
  return resultado.text
}
