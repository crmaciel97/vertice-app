import { useRef, useState } from 'react'
import { verticeIaApi } from '../../services/verticeIaApi.js'
import { Simbolo } from '../../components/Logo.jsx'
import IncidenciaProvas from './IncidenciaProvas.jsx'
import ModalAdicionarErro from './ModalAdicionarErro.jsx'

// "Mostre a solução" (resolve direto) é o padrão — item 10 do feedback: o aluno quer
// a resposta pronta por padrão, não uma dica. Os outros modos continuam disponíveis
// para quem quiser estudar de um jeito mais guiado.
const MODOS = [
  { valor: 'mostrar_solucao', label: 'Resolver' },
  { valor: 'explicar', label: 'Explique' },
  { valor: 'resolver_comigo', label: 'Resolva comigo' },
  { valor: 'dica', label: 'Dê uma dica' },
  { valor: 'ensinar_do_zero', label: 'Ensine do zero' },
]

// Vértice IA (seção 8.9): Tutor de questões com 5 modos fixos + upload de texto/imagem/PDF.
// Cada resposta oferece "Adicionar ao Caderno de Erros" e "Agendar revisão".
export default function VerticeIa() {
  const inputRef = useRef(null)
  const [abaAtiva, setAbaAtiva] = useState('chat')
  const [modo, setModo] = useState('mostrar_solucao')
  const [pergunta, setPergunta] = useState('')
  const [arquivo, setArquivo] = useState(null)
  const [historico, setHistorico] = useState([])
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState('')
  const [interacaoParaErro, setInteracaoParaErro] = useState(null)

  async function enviar(e) {
    e.preventDefault()
    if (!pergunta.trim() && !arquivo) return

    setErro('')
    setEnviando(true)
    const perguntaEnviada = pergunta
    try {
      const resposta = await verticeIaApi.chat(modo, pergunta, arquivo)
      setHistorico((prev) => [...prev, { modo, pergunta: perguntaEnviada || '(anexo)', resposta: resposta.resposta }])
      setPergunta('')
      setArquivo(null)
      if (inputRef.current) inputRef.current.value = ''
    } catch (err) {
      setErro(err.message)
    } finally {
      setEnviando(false)
    }
  }


  return (
    <div className="mx-auto max-w-3xl">
      <p className="eyebrow">VÉRTICE IA</p>
      <h1 className="mt-2 font-display text-3xl font-bold">Tutor de questões</h1>

      <div className="mt-4 flex gap-2 border-b border-slate">
        <button
          onClick={() => setAbaAtiva('chat')}
          className={`px-3 py-2 text-sm font-medium ${abaAtiva === 'chat' ? 'border-b-2 border-performance-green text-performance-green' : 'text-muted'}`}
        >
          Chat
        </button>
        <button
          onClick={() => setAbaAtiva('incidencia')}
          className={`px-3 py-2 text-sm font-medium ${abaAtiva === 'incidencia' ? 'border-b-2 border-performance-green text-performance-green' : 'text-muted'}`}
        >
          Incidência nas provas anteriores
        </button>
      </div>

      {abaAtiva === 'incidencia' ? (
        <IncidenciaProvas />
      ) : (
        <div className="mt-6">
          <div className="flex flex-wrap gap-2">
            {MODOS.map((m) => (
              <button
                key={m.valor}
                onClick={() => setModo(m.valor)}
                className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                  modo === m.valor ? 'border-performance-green bg-performance-green/10 text-performance-green' : 'border-slate-2 text-muted'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <div className="mt-6 space-y-4">
            {historico.map((h, i) => (
              <div key={i} className="space-y-2">
                <div className="ml-auto max-w-[85%] rounded-2xl rounded-tr-sm bg-slate px-4 py-2.5 text-sm">{h.pergunta}</div>
                <div className="max-w-[90%] rounded-2xl rounded-tl-sm border border-slate-2 bg-graphite px-4 py-3 text-sm">
                  <p className="whitespace-pre-wrap">{h.resposta}</p>
                  <div className="mt-3 flex gap-3 border-t border-slate pt-2">
                    <button onClick={() => setInteracaoParaErro(h)} className="text-xs text-electric-cyan hover:underline">
                      + Adicionar ao Caderno de Erros
                    </button>
                  </div>
                </div>
              </div>
            ))}

            {historico.length === 0 && (
              <div className="card border-dashed border-slate-2 py-10 text-center">
                <Simbolo size={28} className="mx-auto opacity-40" />
                <p className="mt-3 text-sm text-muted">
                  Digite uma pergunta ou anexe um PDF/imagem de questão para começar.
                </p>
              </div>
            )}
          </div>

          <form onSubmit={enviar} className="mt-6">
            <div className="card border-slate-2">
              <textarea
                value={pergunta}
                onChange={(e) => setPergunta(e.target.value)}
                placeholder="Cole a questão ou descreva sua dúvida..."
                rows={3}
                className="w-full resize-none bg-transparent text-sm text-offwhite placeholder:text-muted focus:outline-none"
              />
              <div className="mt-3 flex items-center justify-between border-t border-slate pt-3">
                <input
                  ref={inputRef}
                  type="file"
                  accept="application/pdf,image/*"
                  onChange={(e) => setArquivo(e.target.files?.[0] ?? null)}
                  className="text-xs text-muted"
                />
                <button type="submit" disabled={enviando} className="btn-primary px-5 py-2 text-sm disabled:opacity-60">
                  {enviando ? 'Pensando...' : 'Enviar'}
                </button>
              </div>
            </div>
            {erro && <p className="mt-2 text-sm text-danger">{erro}</p>}
          </form>
        </div>
      )}

      <ModalAdicionarErro
        aberto={!!interacaoParaErro}
        aoFechar={() => setInteracaoParaErro(null)}
        interacao={interacaoParaErro}
        aoSalvar={() => {}}
      />
    </div>
  )
}
