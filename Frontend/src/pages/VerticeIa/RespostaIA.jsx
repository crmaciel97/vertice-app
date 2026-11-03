import ReactMarkdown from 'react-markdown'
import remarkMath from 'remark-math'
import rehypeKatex from 'rehype-katex'
import 'katex/dist/katex.min.css'
import GraficoFuncao from './GraficoFuncao.jsx'
import DiagramaGeometria from './DiagramaGeometria.jsx'

// Renderiza a resposta do Vértice IA com:
// - Markdown (títulos, listas, negrito)
// - Matemática em LaTeX via KaTeX (remark-math + rehype-katex): $...$ e $$...$$
// - Blocos ```grafico {json}``` viram um gráfico de função plotado de verdade.
export default function RespostaIA({ texto }) {
  return (
    <div className="prose-vertice">
      <ReactMarkdown
        remarkPlugins={[remarkMath]}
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
        {texto}
      </ReactMarkdown>
    </div>
  )
}
