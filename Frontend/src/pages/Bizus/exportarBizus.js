const LABEL_TIPO = {
  mnemonico: 'Mnemônico',
  formula: 'Fórmula',
  teorema: 'Teorema',
  frase: 'Frase',
  macete: 'Macete',
  outro: 'Outro',
}

// Exportação pra imprimir no dia da prova (pedido do usuário) — abre uma janela nova
// com HTML limpo (sem o app em volta, sem cores de fundo escuras que gastam tinta) e
// chama window.print(), que deixa o aluno escolher "salvar como PDF" ou imprimir direto
// no diálogo nativo do navegador. Não precisa de biblioteca de PDF no bundle.
export function exportarBizusParaImpressao(bizus, tituloConcurso) {
  const porDisciplina = {}
  for (const b of bizus) {
    if (!porDisciplina[b.disciplina]) porDisciplina[b.disciplina] = []
    porDisciplina[b.disciplina].push(b)
  }

  const secoes = Object.entries(porDisciplina)
    .map(
      ([disciplina, itens]) => `
      <section>
        <h2>${disciplina}</h2>
        ${itens
          .map(
            (b) => `
          <div class="bizu">
            <h3>${b.titulo} <span class="tipo">${LABEL_TIPO[b.tipo] ?? b.tipo}</span></h3>
            <p>${b.conteudo.replace(/\n/g, '<br>')}</p>
          </div>`,
          )
          .join('')}
      </section>`,
    )
    .join('')

  const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8">
<title>Bizus e Teoremas${tituloConcurso ? ' — ' + tituloConcurso : ''}</title>
<style>
  body { font-family: Georgia, serif; color: #111; max-width: 800px; margin: 32px auto; padding: 0 16px; }
  h1 { font-size: 20px; border-bottom: 2px solid #111; padding-bottom: 8px; }
  h2 { font-size: 16px; margin-top: 28px; color: #333; text-transform: uppercase; letter-spacing: 0.04em; }
  .bizu { margin-top: 14px; padding-left: 12px; border-left: 3px solid #999; page-break-inside: avoid; }
  .bizu h3 { font-size: 14px; margin: 0 0 4px; }
  .tipo { font-size: 10px; font-weight: normal; color: #666; text-transform: uppercase; }
  .bizu p { font-size: 13px; line-height: 1.5; margin: 0; }
  @media print { body { margin: 0; } }
</style>
</head>
<body>
  <h1>Bizus e Teoremas${tituloConcurso ? ' — ' + tituloConcurso : ''}</h1>
  ${secoes}
</body>
</html>`

  const janela = window.open('', '_blank')
  if (!janela) {
    alert('Permita pop-ups para exportar. Tente novamente.')
    return
  }
  janela.document.write(html)
  janela.document.close()
  janela.onload = () => janela.print()
}
