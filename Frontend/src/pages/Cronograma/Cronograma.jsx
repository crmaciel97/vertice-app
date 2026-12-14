import { useEffect, useState } from 'react'
import { cronogramaApi } from '../../services/cronogramaApi.js'
import { customCategoriesApi } from '../../services/customCategoriesApi.js'
import { syllabusApi } from '../../services/syllabusApi.js'
import { modelosEstudoApi } from '../../services/modelosEstudoApi.js'
import { useConcursos } from '../../hooks/useConcursos.js'
import { Simbolo } from '../../components/Logo.jsx'
import PainelModeloEstudo from './PainelModeloEstudo.jsx'
import { corDisciplina } from './coresAgenda.js'

const DIAS = [
  { valor: 1, label: 'Segunda' },
  { valor: 2, label: 'Terça' },
  { valor: 3, label: 'Quarta' },
  { valor: 4, label: 'Quinta' },
  { valor: 5, label: 'Sexta' },
  { valor: 6, label: 'Sábado' },
  { valor: 0, label: 'Domingo' },
]

// Decisão de cor (pedido do usuário): só as DISCIPLINAS ganham cor (cada uma a sua, via
// corDisciplina) — é nelas que o olho deve pousar. As demais atividades da rotina
// (trabalho, sono, refeição, treino, família...) ficam em CINZA CHUMBO neutro, pra não
// competir com o estudo. Quem quiser pode criar uma categoria custom com cor própria
// (custom_categories.cor_hex), que então prevalece sobre o cinza.
const CINZA_CHUMBO = 'bg-slate-2 text-muted'
const CATEGORIAS_PADRAO = {
  estudo: { label: 'Estudo', cor: 'bg-performance-green/20 text-performance-green' },
  trabalho: { label: 'Trabalho', cor: CINZA_CHUMBO },
  sono: { label: 'Sono', cor: CINZA_CHUMBO },
  refeicao: { label: 'Refeição', cor: CINZA_CHUMBO },
  treino: { label: 'Treino', cor: CINZA_CHUMBO },
  familia: { label: 'Família', cor: CINZA_CHUMBO },
  religiao: { label: 'Religião', cor: CINZA_CHUMBO },
  livre: { label: 'Livre', cor: 'bg-transparent text-muted' },
}

const HORAS_DO_DIA = Array.from({ length: 24 }, (_, i) => `${String(i).padStart(2, '0')}:00`)

const TIPOS_ATIVIDADE = [
  { valor: 'teoria', label: 'Teoria' },
  { valor: 'questoes', label: 'Questões' },
  { valor: 'revisao', label: 'Revisão' },
  { valor: 'simulado', label: 'Simulado' },
]

// Agenda semanal manual, igual à aba CRONOGRAMA da planilha de referência: uma grade de
// dia × hora onde cada célula recebe uma categoria — as 8 padrão ou uma criada pelo
// próprio usuário (custom_categories). Sem geração automática de horário.
export default function Cronograma() {
  const { concursoSelecionadoId } = useConcursos()
  const [blocos, setBlocos] = useState([])
  const [categoriasCustom, setCategoriasCustom] = useState([])
  const [materias, setMaterias] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [celulaAberta, setCelulaAberta] = useState(null) // `${dia}-${hora}`
  const [detalheEstudo, setDetalheEstudo] = useState(null) // { dia, hora } — abre o sub-form de matéria/assunto
  const [criandoCategoria, setCriandoCategoria] = useState(false)
  const [novaCategoriaNome, setNovaCategoriaNome] = useState('')
  const [mostrarMadrugada, setMostrarMadrugada] = useState(false)

  useEffect(() => {
    Promise.all([cronogramaApi.listar(), customCategoriesApi.listar()])
      .then(([listaBlocos, listaCategorias]) => {
        setBlocos(listaBlocos)
        setCategoriasCustom(listaCategorias)
      })
      .catch(() => {})
      .finally(() => setCarregando(false))
  }, [])

  function recarregarBlocos() {
    cronogramaApi.listar().then(setBlocos)
  }

  const [limpando, setLimpando] = useState(false)
  async function limparEstudo() {
    if (!window.confirm('Isso vai apagar TODOS os blocos de Estudo da sua agenda (as outras atividades, como sono e trabalho, são mantidas). Deseja continuar?')) return
    setLimpando(true)
    try {
      await modelosEstudoApi.limparAgendaEstudo()
      // Remove localmente na hora e recarrega do servidor pra garantir consistência.
      setBlocos((prev) => prev.filter((b) => b.categoria !== 'estudo'))
      recarregarBlocos()
    } finally {
      setLimpando(false)
    }
  }

  const temBlocoEstudo = blocos.some((b) => b.categoria === 'estudo')

  async function alternarProtegido(bloco) {
    const atualizado = await modelosEstudoApi.definirProtegido(bloco.id, !bloco.protegido)
    setBlocos((prev) => prev.map((b) => (b.id === bloco.id ? { ...b, ...atualizado } : b)))
    setCelulaAberta(null)
  }

  useEffect(() => {
    if (!concursoSelecionadoId) return
    syllabusApi.obterEdital(concursoSelecionadoId).then(({ materias }) => setMaterias(materias ?? []))
  }, [concursoSelecionadoId])

  const categorias = {
    ...CATEGORIAS_PADRAO,
    ...Object.fromEntries(categoriasCustom.map((c) => [c.chave, { label: c.label, cor: 'text-offwhite', corHex: c.cor_hex }])),
  }

  function infoCategoria(chave) {
    return categorias[chave] ?? { label: chave, cor: 'bg-slate-2 text-muted' }
  }

  function encontrarBloco(dia, hora) {
    return blocos.find((b) => b.dia_semana === dia && b.hora_inicio.slice(0, 5) === hora)
  }

  // Nome da disciplina de um bloco de estudo (ou null), para colorir a célula por matéria.
  function materiaDoBloco(bloco) {
    if (!bloco || bloco.categoria !== 'estudo') return null
    return bloco.syllabus_items?.syllabus_subjects?.nome ?? bloco.syllabus_subjects?.nome ?? null
  }

  function labelBloco(bloco) {
    if (!bloco) return null
    if (bloco.categoria === 'estudo' && (bloco.syllabus_items || bloco.syllabus_subjects || bloco.tipo_atividade)) {
      const materia = materiaDoBloco(bloco)
      const tipo = TIPOS_ATIVIDADE.find((t) => t.valor === bloco.tipo_atividade)?.label
      return [materia, tipo].filter(Boolean).join(' · ') || infoCategoria(bloco.categoria).label
    }
    return infoCategoria(bloco.categoria).label
  }

  async function salvarBloco(dia, hora, categoria, detalhe = {}) {
    const existente = encontrarBloco(dia, hora)
    if (existente) {
      await cronogramaApi.remover(existente.id)
      setBlocos((prev) => prev.filter((b) => b.id !== existente.id))
    }
    if (categoria) {
      const [h, m] = hora.split(':').map(Number)
      const fim = `${String((h + 1) % 24).padStart(2, '0')}:${String(m).padStart(2, '0')}`
      const novo = await cronogramaApi.criar(dia, hora, fim, categoria, detalhe)
      setBlocos((prev) => [...prev, novo])
    }
    setCelulaAberta(null)
    setDetalheEstudo(null)
  }

  function definirCategoria(dia, hora, categoria) {
    if (categoria === 'estudo') {
      setDetalheEstudo({ dia, hora })
      return
    }
    salvarBloco(dia, hora, categoria)
  }

  async function criarCategoria(e) {
    e.preventDefault()
    if (!novaCategoriaNome.trim()) return
    const cor = `hsl(${Math.floor(Math.random() * 360)}, 70%, 60%)`
    const nova = await customCategoriesApi.criar(novaCategoriaNome.trim(), cor)
    setCategoriasCustom((prev) => [...prev, nova])
    setNovaCategoriaNome('')
    setCriandoCategoria(false)
  }

  async function removerCategoriaCustom(id) {
    await customCategoriesApi.remover(id)
    setCategoriasCustom((prev) => prev.filter((c) => c.id !== id))
  }

  if (carregando) {
    return (
      <div className="flex h-full items-center justify-center">
        <Simbolo size={32} className="animate-pulse" />
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-6xl">
      <p className="eyebrow">PLANO DE ESTUDOS · CRONOGRAMA</p>
      <h1 className="mt-2 font-display text-3xl font-bold">Sua agenda semanal</h1>
      <p className="mt-2 max-w-2xl text-sm text-muted">
        Clique numa célula para marcar o que acontece naquele horário. Isso vira o “tempo protegido” da sua semana —
        preenchimento 100% manual, sem sugestão automática.
      </p>

      <div className="mt-6">
        <PainelModeloEstudo targetExamId={concursoSelecionadoId} aoAgendaGerada={recarregarBlocos} />
      </div>

      {temBlocoEstudo && (
        <div className="mt-3 flex justify-end">
          <button
            onClick={limparEstudo}
            disabled={limpando}
            className="rounded-lg border border-danger/40 px-3 py-1.5 text-xs text-danger transition hover:bg-danger/10 disabled:opacity-60"
          >
            {limpando ? 'Limpando...' : 'Limpar agenda de estudos'}
          </button>
        </div>
      )}

      <div className="mt-6 flex flex-wrap items-center gap-2">
        {Object.entries(CATEGORIAS_PADRAO).map(([chave, { label, cor }]) => (
          <span key={chave} className={`rounded-full px-2.5 py-1 font-mono text-[10px] ${cor}`}>
            {label}
          </span>
        ))}
        {categoriasCustom.map((c) => (
          <span
            key={c.id}
            className="group flex items-center gap-1.5 rounded-full px-2.5 py-1 font-mono text-[10px] text-offwhite"
            style={{ backgroundColor: `${c.cor_hex}33` }}
          >
            {c.label}
            <button onClick={() => removerCategoriaCustom(c.id)} className="hidden text-danger group-hover:inline">
              ×
            </button>
          </span>
        ))}

        {criandoCategoria ? (
          <form onSubmit={criarCategoria} className="flex items-center gap-1.5">
            <input
              autoFocus
              value={novaCategoriaNome}
              onChange={(e) => setNovaCategoriaNome(e.target.value)}
              onBlur={() => !novaCategoriaNome && setCriandoCategoria(false)}
              placeholder="Nome da categoria"
              className="rounded-full border border-slate-2 bg-obsidian px-3 py-1 font-mono text-[10px] text-offwhite placeholder:text-muted focus:outline-none"
            />
          </form>
        ) : (
          <button
            onClick={() => setCriandoCategoria(true)}
            className="rounded-full border border-dashed border-slate-2 px-2.5 py-1 font-mono text-[10px] text-muted hover:text-offwhite"
          >
            + nova categoria
          </button>
        )}
      </div>

      {(() => {
        // Legenda: uma cor por matéria presente na grade.
        const nomes = [...new Set(blocos.map((b) => materiaDoBloco(b)).filter(Boolean))]
        return (
          <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
            {nomes.length === 0 ? (
              <span className="text-muted">Cada matéria ganha uma cor. As outras atividades ficam em cinza.</span>
            ) : (
              nomes.map((n) => {
                const c = corDisciplina(n)
                return (
                  <span key={n} className="inline-flex items-center gap-1.5 rounded-md border px-2 py-1" style={{ borderColor: c.borderColor, color: c.color }}>
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: c.color }} />
                    {n}
                  </span>
                )
              })
            )}
            <button
              type="button"
              onClick={() => setMostrarMadrugada((v) => !v)}
              className="ml-auto text-xs text-muted underline-offset-2 hover:text-offwhite hover:underline"
            >
              {mostrarMadrugada ? 'Esconder madrugada' : 'Mostrar madrugada (00h–05h e 23h)'}
            </button>
          </div>
        )
      })()}

      <div className="mt-4 overflow-x-auto rounded-xl border border-slate">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr>
              <th className="sticky left-0 z-10 border-b border-r border-slate bg-graphite p-2 text-left font-mono text-muted">
                HORA
              </th>
              {DIAS.map((d) => {
                const ehHoje = new Date().getDay() === d.valor
                return (
                  <th
                    key={d.valor}
                    scope="col"
                    aria-current={ehHoje ? 'date' : undefined}
                    className={`border-b bg-graphite p-2 font-display font-semibold ${
                      ehHoje ? 'border-b-2 border-performance-green text-offwhite' : 'border-slate text-muted'
                    }`}
                  >
                    {d.label}
                    {ehHoje && <span className="block font-mono text-[10px] font-normal uppercase text-performance-green">hoje</span>}
                  </th>
                )
              })}
            </tr>
          </thead>
          <tbody>
            {HORAS_DO_DIA.filter(
              (h) =>
                mostrarMadrugada ||
                (h >= '06:00' && h <= '22:00') ||
                blocos.some((b) => b.hora_inicio.slice(0, 5) === h),
            ).map((hora) => (
              <tr key={hora}>
                <td className="num sticky left-0 z-10 border-b border-r border-slate bg-graphite p-2 font-mono text-xs text-muted">
                  {hora}
                </td>
                {DIAS.map((d) => {
                  const bloco = encontrarBloco(d.valor, hora)
                  const chaveCel = `${d.valor}-${hora}`
                  const categoriaInfo = bloco ? infoCategoria(bloco.categoria) : null
                  const estaDetalhando = detalheEstudo?.dia === d.valor && detalheEstudo?.hora === hora
                  const label = bloco ? labelBloco(bloco) : ''

                  // Bloco de estudo com disciplina: cor própria por matéria (em vez do
                  // verde uniforme). Sem emoji — só a cor diferencia (pedido do usuário).
                  const materia = materiaDoBloco(bloco)
                  const corMateria = materia ? corDisciplina(materia) : null

                  // Estilo final da célula: cor da disciplina quando houver; senão, a cor
                  // da categoria custom (corHex); senão, a classe da categoria padrão.
                  const estiloInline = corMateria
                    ? { backgroundColor: corMateria.backgroundColor, borderColor: corMateria.borderColor, color: corMateria.color }
                    : categoriaInfo?.corHex
                      ? { backgroundColor: `${categoriaInfo.corHex}33` }
                      : undefined
                  const classeCategoria = corMateria ? 'border' : (categoriaInfo?.cor ?? 'hover:bg-slate/40')

                  return (
                    <td key={chaveCel} className="relative border-b border-slate p-0.5">
                      <button
                        onClick={() => setCelulaAberta(celulaAberta === chaveCel ? null : chaveCel)}
                        title={bloco?.protegido ? `${label} (protegido)` : label || undefined}
                        className={`flex h-10 w-28 flex-col items-center justify-center gap-0.5 rounded px-1.5 text-center text-[11px] font-medium leading-tight transition ${classeCategoria} ${bloco?.protegido ? 'ring-1 ring-amber' : ''}`}
                        style={estiloInline}
                      >
                        <span className="line-clamp-2 break-words">{label}</span>
                      </button>

                      {celulaAberta === chaveCel && (
                        <div className="absolute left-0 top-full z-20 mt-1 max-h-64 w-40 overflow-y-auto rounded-lg border border-slate-2 bg-graphite p-1 shadow-xl">
                          {Object.entries(categorias).map(([chave, { label }]) => (
                            <button
                              key={chave}
                              onClick={() => definirCategoria(d.valor, hora, chave)}
                              className="block w-full rounded px-2 py-1.5 text-left text-xs text-offwhite hover:bg-slate"
                            >
                              {label}
                            </button>
                          ))}
                          <button
                            onClick={() => definirCategoria(d.valor, hora, null)}
                            className="block w-full rounded px-2 py-1.5 text-left text-xs text-danger hover:bg-slate"
                          >
                            Limpar
                          </button>
                          {bloco && (
                            <button
                              onClick={() => alternarProtegido(bloco)}
                              className="block w-full rounded px-2 py-1.5 text-left text-xs text-amber hover:bg-slate"
                            >
                              {bloco.protegido ? 'Remover proteção' : 'Marcar como protegido'}
                            </button>
                          )}
                        </div>
                      )}

                      {estaDetalhando && (
                        <DetalheEstudoForm
                          materias={materias}
                          aoSalvar={(detalhe) => salvarBloco(d.valor, hora, 'estudo', detalhe)}
                          aoCancelar={() => setDetalheEstudo(null)}
                        />
                      )}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

// Sub-form que abre quando a célula recebe a categoria "Estudo": em vez de só marcar o
// bloco como genérico, o aluno escolhe matéria → assunto/subassunto do Edital do concurso
// selecionado e o tipo de atividade (Teoria/Questões/Revisão/Simulado). Tudo opcional —
// "Salvar sem detalhar" mantém o comportamento antigo pra quem não quiser especificar.
function DetalheEstudoForm({ materias, aoSalvar, aoCancelar }) {
  const [materiaId, setMateriaId] = useState('')
  const [itemId, setItemId] = useState('')
  const [tipoAtividade, setTipoAtividade] = useState('')

  const materiaSelecionada = materias.find((m) => m.id === materiaId)
  const itens = materiaSelecionada?.syllabus_items ?? []

  function salvar() {
    aoSalvar({
      syllabusItemId: itemId || undefined,
      syllabusSubjectId: materiaId || undefined,
      tipoAtividade: tipoAtividade || undefined,
    })
  }

  return (
    <div className="absolute left-0 top-full z-30 mt-1 w-64 rounded-lg border border-slate-2 bg-graphite p-3 shadow-xl">
      <p className="font-mono text-[10px] text-muted">O QUE VAI ESTUDAR?</p>

      {materias.length === 0 ? (
        <p className="mt-2 text-xs text-muted">Nenhuma matéria cadastrada no Edital deste concurso ainda.</p>
      ) : (
        <>
          <select
            value={materiaId}
            onChange={(e) => {
              setMateriaId(e.target.value)
              setItemId('')
            }}
            className="mt-2 w-full rounded-lg border border-slate-2 bg-obsidian px-2 py-1.5 text-xs text-offwhite"
          >
            <option value="">Escolha a matéria</option>
            {materias.map((m) => (
              <option key={m.id} value={m.id}>
                {m.nome}
              </option>
            ))}
          </select>

          {materiaId && itens.length > 0 && (
            <select
              value={itemId}
              onChange={(e) => setItemId(e.target.value)}
              className="mt-2 w-full rounded-lg border border-slate-2 bg-obsidian px-2 py-1.5 text-xs text-offwhite"
            >
              <option value="">Assunto (opcional)</option>
              {itens.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.subassunto ? `${i.assunto} — ${i.subassunto}` : i.assunto}
                </option>
              ))}
            </select>
          )}
        </>
      )}

      <select
        value={tipoAtividade}
        onChange={(e) => setTipoAtividade(e.target.value)}
        className="mt-2 w-full rounded-lg border border-slate-2 bg-obsidian px-2 py-1.5 text-xs text-offwhite"
      >
        <option value="">Atividade (opcional)</option>
        {TIPOS_ATIVIDADE.map((t) => (
          <option key={t.valor} value={t.valor}>
            {t.label}
          </option>
        ))}
      </select>

      <div className="mt-3 flex items-center justify-between gap-2">
        <button onClick={aoCancelar} className="text-xs text-muted hover:text-offwhite">
          Cancelar
        </button>
        <button onClick={salvar} className="btn-primary px-3 py-1.5 text-xs">
          Salvar
        </button>
      </div>
    </div>
  )
}
