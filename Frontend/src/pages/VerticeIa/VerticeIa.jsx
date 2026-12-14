import { useEffect, useRef, useState } from 'react'
import RespostaIA from './RespostaIA.jsx'
import { verticeIaApi } from '../../services/verticeIaApi.js'
import { useConcursos } from '../../hooks/useConcursos.js'
import { Simbolo } from '../../components/Logo.jsx'
import Icone from '../../components/Icone.jsx'
import SeletorConcurso from '../../components/SeletorConcurso.jsx'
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

const SUGESTOES = [
  'Resolva: "Se 2x + 3y = 12 e x - y = 1, qual o valor de x?"',
  'Explique o princípio da legalidade no Direito Administrativo.',
  'Quais são os erros mais comuns em concordância verbal?',
  'Ensine do zero: controle de constitucionalidade difuso x concentrado.',
]

// Vértice IA (seção 8.9): Tutor de questões com 5 modos fixos + upload de texto/imagem/
// PDF. Histórico persiste no banco (ai_interactions) e é recarregado ao abrir a tela —
// antes só existia em memória e sumia a cada reload. Respostas renderizam Markdown.
// Contexto de concurso (banca/cargo) é enviado junto, pra respostas mais direcionadas.
export default function VerticeIa() {
  const inputRef = useRef(null)
  const listaRef = useRef(null)
  const jaCarregou = useRef(false)
  const { concursos, concursoSelecionadoId, setConcursoSelecionadoId } = useConcursos()
  const [abaAtiva, setAbaAtiva] = useState('chat')
  const [modo, setModo] = useState('mostrar_solucao')
  const [pergunta, setPergunta] = useState('')
  const [arquivo, setArquivo] = useState(null)
  const [historico, setHistorico] = useState([])
  const [carregandoHistorico, setCarregandoHistorico] = useState(true)
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState('')
  const [interacaoParaErro, setInteracaoParaErro] = useState(null)

  useEffect(() => {
    verticeIaApi
      .historico()
      .then((lista) => {
        // histórico vem do mais recente pro mais antigo (ORDER BY criado_em desc) —
        // inverte pra exibir em ordem cronológica, e descarta interações de incidência
        // (essas vivem na própria aba Incidência, não fazem sentido misturadas no chat).
        const doChat = lista.filter((h) => h.modo !== 'incidencia_provas').reverse()
        setHistorico(doChat.map((h) => ({ modo: h.modo, pergunta: h.pergunta, resposta: h.resposta, id: h.id })))
      })
      .finally(() => setCarregandoHistorico(false))
  }, [])

  // Rola APENAS o container do histórico (não a página inteira) até o fim quando chega
  // mensagem nova. O scrollIntoView antigo rolava o documento inteiro no mobile, jogando
  // a tela pra uma área em branco abaixo do conteúdo — o aluno tinha que subir de volta.
  // Além disso, não rola no primeiro carregamento (só quando o aluno manda/recebe algo).
  useEffect(() => {
    if (!jaCarregou.current) {
      jaCarregou.current = true
      return
    }
    const el = listaRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [historico])

  async function enviarTexto(textoPergunta) {
    if (!textoPergunta.trim() && !arquivo) return

    setErro('')
    setEnviando(true)
    try {
      const resposta = await verticeIaApi.chat(modo, textoPergunta, arquivo, concursoSelecionadoId)
      setHistorico((prev) => [...prev, { modo, pergunta: textoPergunta || '(anexo)', resposta: resposta.resposta, id: resposta.interacaoId }])
      setPergunta('')
      setArquivo(null)
      if (inputRef.current) inputRef.current.value = ''
    } catch (err) {
      setErro(err.message)
    } finally {
      setEnviando(false)
    }
  }

  function enviar(e) {
    e.preventDefault()
    enviarTexto(pergunta)
  }

  return (
    // SOLUÇÃO DEFINITIVA do vazio rolável no mobile: a tela do Vértice IA é FIXA
    // (position: fixed), presa exatamente à área visível entre a topbar e a barra
    // inferior. Como um elemento fixed sai do fluxo da página, ele NÃO empurra o
    // documento nem cria espaço rolável embaixo — acaba de vez o "vazio preto" que
    // sobrava abaixo do input. Só o histórico rola, com uma única barra.
    //   - Mobile: top 3.5rem (abaixo da topbar), bottom 3.75rem (acima da barra de navegação).
    //   - Desktop (md): sem topbar/nav; cola no topo/baixo e à direita da sidebar (16rem).
    <div
      className="fixed inset-x-0 bottom-[3.75rem] top-14 z-10 flex flex-col overflow-hidden bg-obsidian px-4 pt-3 sm:px-6 md:bottom-0 md:left-64 md:right-0 md:top-0 md:px-8 md:pt-8"
    >
      <div className="mx-auto flex h-full w-full max-w-3xl flex-col overflow-hidden">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <div>
          <p className="eyebrow">VÉRTICE IA · v6</p>
          <h1 className="mt-1 font-display text-2xl font-bold">Tutor de questões</h1>
        </div>
        {concursos.length > 0 && (
          <SeletorConcurso concursos={concursos} valor={concursoSelecionadoId} aoMudar={setConcursoSelecionadoId} />
        )}
      </div>

      <div className="mt-3 flex shrink-0 gap-2 border-b border-slate">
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
        <div className="min-h-0 flex-1 overflow-y-auto">
          <IncidenciaProvas />
        </div>
      ) : (
        // Só o HISTÓRICO rola (barra de rolagem própria); o input fica colado embaixo.
        <div className="mt-4 flex min-h-0 flex-1 flex-col">
          <div className="flex shrink-0 flex-wrap gap-2">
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

          <div ref={listaRef} className="mt-4 min-h-0 flex-1 space-y-4 overflow-y-auto pr-1">
            {carregandoHistorico ? (
              <div className="flex justify-center py-10">
                <Simbolo size={28} className="animate-pulse opacity-40" />
              </div>
            ) : (
              <>
                {historico.map((h, i) => (
                  <div key={h.id ?? i} className="space-y-2">
                    <div className="ml-auto max-w-[85%] rounded-2xl rounded-tr-sm bg-slate px-4 py-2.5 text-sm">{h.pergunta}</div>
                    <div className="max-w-[90%] rounded-2xl rounded-tl-sm border border-slate-2 bg-graphite px-4 py-3 text-sm">
                      <RespostaIA texto={h.resposta} />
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
                    <p className="mt-3 text-sm text-muted">Digite uma pergunta ou anexe um PDF/imagem de questão para começar.</p>
                    <div className="mx-auto mt-5 max-w-md space-y-2">
                      {SUGESTOES.map((s) => (
                        <button
                          key={s}
                          onClick={() => enviarTexto(s)}
                          className="block w-full rounded-lg border border-slate-2 px-3 py-2 text-left text-xs text-muted transition hover:border-electric-cyan/40 hover:text-offwhite"
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          <form onSubmit={enviar} className="mt-4 shrink-0">
            <div className="card border-slate-2">
              <textarea
                value={pergunta}
                onChange={(e) => setPergunta(e.target.value)}
                placeholder="Cole a questão ou descreva sua dúvida..."
                rows={2}
                className="w-full resize-none bg-transparent text-sm text-offwhite placeholder:text-muted focus:outline-none"
              />
              <div className="mt-3 flex items-center justify-between gap-3 border-t border-slate pt-3">
                <input
                  ref={inputRef}
                  type="file"
                  accept="application/pdf,image/*"
                  onChange={(e) => setArquivo(e.target.files?.[0] ?? null)}
                  className="hidden"
                  id="anexo-vertice-ia"
                />
                <label
                  htmlFor="anexo-vertice-ia"
                  className="flex min-w-0 cursor-pointer items-center gap-2 rounded-lg border border-slate-2 px-3 py-2 text-xs text-muted transition hover:border-electric-cyan/40 hover:text-offwhite"
                >
                  <Icone nome="documento" className="h-4 w-4 shrink-0" />
                  <span className="truncate">{arquivo ? arquivo.name : 'Anexar foto ou PDF da questão'}</span>
                  {arquivo && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault()
                        setArquivo(null)
                        if (inputRef.current) inputRef.current.value = ''
                      }}
                      className="ml-1 shrink-0 text-muted hover:text-danger"
                      aria-label="Remover anexo"
                    >
                      ✕
                    </button>
                  )}
                </label>
                <button type="submit" disabled={enviando} className="btn-primary shrink-0 px-5 py-2 text-sm disabled:opacity-60">
                  {enviando ? 'Pensando...' : 'Enviar'}
                </button>
              </div>
            </div>
            {erro && <p className="mt-2 text-sm text-danger">{erro}</p>}
          </form>
        </div>
      )}
      </div>

      <ModalAdicionarErro
        aberto={!!interacaoParaErro}
        aoFechar={() => setInteracaoParaErro(null)}
        interacao={interacaoParaErro}
        aoSalvar={() => {}}
      />
    </div>
  )
}
