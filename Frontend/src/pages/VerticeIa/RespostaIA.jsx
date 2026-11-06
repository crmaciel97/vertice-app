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
function normalizarMatematica(texto) {
  if (!texto) return ''
  let t = texto

  // \[ ... \] (display) → $$ ... $$   e   \( ... \) (inline) → $ ... $
  // O [\s\S] casa quebras de linha (fórmulas de várias linhas).
  t = t.replace(/\\\[([\s\S]+?)\\\]/g, (_, m) => `\n$$${m.trim()}$$\n`)
  t = t.replace(/\\\(([\s\S]+?)\\\)/g, (_, m) => `$${m.trim()}$`)

  // Alguns modelos devolvem a fórmula de display dentro de colchetes simples [ ... ]
  // numa linha isolada (sem cifrão nenhum), como visto no print. Se a linha é só isso e
  // tem cara de LaTeX (tem barra invertida), vira bloco $$...$$.
  t = t.replace(/^\s*\[\s*([^\][\n]*\\[^\][\n]*)\s*\]\s*$/gm, (_, m) => `$$${m.trim()}$$`)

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
