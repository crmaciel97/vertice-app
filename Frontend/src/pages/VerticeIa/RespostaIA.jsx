import ReactMarkdown from 'react-markdown'
import remarkMath from 'remark-math'
import remarkGfm from 'remark-gfm'
import rehypeKatex from 'rehype-katex'
import 'katex/dist/katex.min.css'
import GraficoFuncao from './GraficoFuncao.jsx'
import DiagramaGeometria from './DiagramaGeometria.jsx'

// Normaliza a matemática que a IA devolve para o formato que o remark-math entende ($...$
// e $$...$$). Mesmo instruída, a IA frequentemente usa os delimitadores clássicos do
// LaTeX \( ... \) e \[ ... \], que o remark-math NÃO reconhece — e então a fórmula
// aparecia como texto cru ("\int \sqrt{x^2+1}\,dx", "\frac{x^2}{2}"), deixando a resposta
// ilegível (era exatamente o problema relatado). Convertendo os delimitadores antes de
// renderizar, o KaTeX desenha a fórmula bonita independentemente de como a IA escreveu.
// Detecta um comando LaTeX dentro de um trecho — usado só pra decidir se vale a pena
// envolver um grupo entre parênteses/colchetes em $...$.
const TEM_MACRO_LATEX = /\\[A-Za-z]+|\^\{|_\{|\^[0-9A-Za-z]/

function envolverParentesesComLatex(trecho) {
  // (…) ou […] que contenham LaTeX viram $…$ (o conteúdo, sem os parênteses externos).
  // Foi o erro do print: "a) (3(\sqrt{3}+2))", "A derivada (\cos(x))" apareciam crus.
  // Só mexe quando o grupo tem macro LaTeX — parênteses normais de texto ficam intactos.
  return trecho
    .replace(/\(([^()\n]*(?:\([^()\n]*\)[^()\n]*)*)\)/g, (todo, dentro) =>
      TEM_MACRO_LATEX.test(dentro) ? `$${dentro.trim()}$` : todo,
    )
    .replace(/\[([^\][\n]*)\]/g, (todo, dentro) => (TEM_MACRO_LATEX.test(dentro) ? `$${dentro.trim()}$` : todo))
}

function normalizarMatematica(texto) {
  if (!texto) return ''
  let t = texto

  // \[ ... \] (display) → $$ ... $$   e   \( ... \) (inline) → $ ... $
  // O [\s\S] casa quebras de linha (fórmulas de várias linhas).
  t = t.replace(/\\\[([\s\S]+?)\\\]/g, (_, m) => `\n$$${m.trim()}$$\n`)
  t = t.replace(/\\\(([\s\S]+?)\\\)/g, (_, m) => `$${m.trim()}$`)

  // LaTeX solto dentro de parênteses/colchetes (sem cifrão): converte só os grupos que
  // têm comando LaTeX dentro, percorrendo apenas os trechos QUE JÁ NÃO ESTÃO entre $...$
  // (pra não estragar fórmulas já corretas).
  const partes = t.split(/(\$\$[\s\S]*?\$\$|\$[^$\n]*?\$)/g)
  t = partes.map((p, i) => (i % 2 === 1 ? p : envolverParentesesComLatex(p))).join('')

  return t
}

// Renderiza a resposta do Vértice IA com:
// - Markdown + GFM (títulos, listas, **negrito**, *itálico*, ~~tachado~~, tabelas)
// - Matemática em LaTeX via KaTeX (remark-math + rehype-katex): $...$ e $$...$$
// - Blocos ```grafico {json}``` e ```geometria {json}``` viram desenhos de verdade.
export default function RespostaIA({ texto }) {
  return (
    <div className="prose-vertice">
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[rehypeKatex]}
        components={{
          code({ inline, className, children, ...props }) {
            const lang = /language-(\w+)/.exec(className || '')?.[1]
            if (!inline && (lang === 'grafico' || lang === 'geometria')) {
              try {
                const config = JSON.parse(String(children).trim())
                return lang === 'grafico' ? <GraficoFuncao config={config} /> : <DiagramaGeometria config={config} />
              } catch {
                // Se o JSON vier malformado, mostra o código cru em vez de quebrar.
                return (
                  <pre>
                    <code {...props}>{children}</code>
                  </pre>
                )
              }
            }
            return (
              <code className={className} {...props}>
                {children}
              </code>
            )
          },
        }}
      >
        {normalizarMatematica(texto)}
      </ReactMarkdown>
    </div>
  )
}
