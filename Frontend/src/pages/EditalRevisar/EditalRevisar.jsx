import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { editalApi } from '../../services/editalApi.js'

// Tela de revisão humana OBRIGATÓRIA (seção 8.4): a IA nunca grava direto no banco.
// O usuário pode renomear, remover ou adicionar disciplinas/assuntos/subassuntos
// antes de confirmar. Cada subassunto vira uma linha própria em syllabus_items ao
// salvar — é lá (na tela Edital, depois de confirmado) que aparece o checkbox de
// Teoria/Questões/Revisão; aqui é só a estrutura de texto, editável antes de existir.
export default function EditalRevisar() {
  const navigate = useNavigate()
  const location = useLocation()
  const { disciplinas: disciplinasIniciais, targetExamId } = location.state ?? {}

  const [disciplinas, setDisciplinas] = useState(disciplinasIniciais ?? [])
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState('')

  if (!disciplinasIniciais || !targetExamId) {
    return (
      <div className="mx-auto max-w-2xl py-16 text-center">
        <p className="text-muted">Nenhuma extração pendente. Faça upload de um edital primeiro.</p>
        <button onClick={() => navigate('/edital')} className="btn-secondary mt-4">
          Voltar para o Edital
        </button>
      </div>
    )
  }

  function atualizarDisciplina(indice, campo, valor) {
    setDisciplinas((prev) => prev.map((d, i) => (i === indice ? { ...d, [campo]: valor } : d)))
  }

  function removerDisciplina(indice) {
    setDisciplinas((prev) => prev.filter((_, i) => i !== indice))
  }

  function adicionarDisciplina() {
    setDisciplinas((prev) => [...prev, { nome: 'Nova disciplina', assuntos: [] }])
  }

  function atualizarAssunto(iDisciplina, iAssunto, campo, valor) {
    setDisciplinas((prev) =>
      prev.map((d, i) =>
        i !== iDisciplina
          ? d
          : { ...d, assuntos: d.assuntos.map((a, j) => (j === iAssunto ? { ...a, [campo]: valor } : a)) },
      ),
    )
  }

  function removerAssunto(iDisciplina, iAssunto) {
    setDisciplinas((prev) =>
      prev.map((d, i) => (i !== iDisciplina ? d : { ...d, assuntos: d.assuntos.filter((_, j) => j !== iAssunto) })),
    )
  }

  function adicionarAssunto(iDisciplina) {
    setDisciplinas((prev) =>
      prev.map((d, i) => (i !== iDisciplina ? d : { ...d, assuntos: [...d.assuntos, { nome: 'Novo assunto', subassuntos: [] }] })),
    )
  }

  function atualizarSubassunto(iDisciplina, iAssunto, iSub, valor) {
    setDisciplinas((prev) =>
      prev.map((d, i) =>
        i !== iDisciplina
          ? d
          : {
              ...d,
              assuntos: d.assuntos.map((a, j) =>
                j !== iAssunto ? a : { ...a, subassuntos: a.subassuntos.map((s, k) => (k === iSub ? valor : s)) },
              ),
            },
      ),
    )
  }

  function removerSubassunto(iDisciplina, iAssunto, iSub) {
    setDisciplinas((prev) =>
      prev.map((d, i) =>
        i !== iDisciplina
          ? d
          : {
              ...d,
              assuntos: d.assuntos.map((a, j) =>
                j !== iAssunto ? a : { ...a, subassuntos: a.subassuntos.filter((_, k) => k !== iSub) },
              ),
            },
      ),
    )
  }

  function adicionarSubassunto(iDisciplina, iAssunto) {
    setDisciplinas((prev) =>
      prev.map((d, i) =>
        i !== iDisciplina
          ? d
          : {
              ...d,
              assuntos: d.assuntos.map((a, j) =>
                j !== iAssunto ? a : { ...a, subassuntos: [...(a.subassuntos ?? []), 'Novo subassunto'] },
              ),
            },
      ),
    )
  }

  async function confirmar() {
    setErro('')
    setSalvando(true)
    try {
      await editalApi.confirmarExtracao(targetExamId, disciplinas)
      navigate('/edital')
    } catch (err) {
      setErro(err.message)
    } finally {
      setSalvando(false)
    }
  }

  const totalAssuntos = disciplinas.reduce((s, d) => s + d.assuntos.length, 0)

  return (
    <div className="mx-auto max-w-3xl pb-24">
      <p className="eyebrow">REVISE O EDITAL EXTRAÍDO</p>
      <h1 className="mt-2 font-display text-3xl font-bold">Confira antes de salvar</h1>
      <p className="mt-2 text-sm text-muted">
        A IA extraiu {disciplinas.length} disciplinas e {totalAssuntos} assuntos. Corrija, remova ou adicione o que
        precisar — nada é gravado até você confirmar. O checklist de Teoria/Questões/Revisão aparece depois, na tela
        Edital.
      </p>

      <div className="mt-6 space-y-4">
        {disciplinas.map((disciplina, iDisciplina) => (
          <div key={iDisciplina} className="card border-slate-2">
            <div className="flex items-center gap-2">
              <input
                value={disciplina.nome}
                onChange={(e) => atualizarDisciplina(iDisciplina, 'nome', e.target.value)}
                className="flex-1 rounded-lg border border-slate-2 bg-obsidian px-3 py-2 font-display font-semibold text-offwhite"
              />
              <button onClick={() => removerDisciplina(iDisciplina)} className="text-xs text-muted hover:text-danger">
                remover disciplina
              </button>
            </div>

            <div className="mt-3 space-y-3 border-t border-slate pt-3">
              {disciplina.assuntos.map((assunto, iAssunto) => (
                <div key={iAssunto} className="rounded-lg border border-slate-2 bg-obsidian/40 p-3">
                  <div className="flex items-center gap-2">
                    <input
                      value={assunto.nome}
                      onChange={(e) => atualizarAssunto(iDisciplina, iAssunto, 'nome', e.target.value)}
                      className="flex-1 rounded-lg border border-slate-2 bg-obsidian px-3 py-1.5 text-sm font-medium text-offwhite"
                    />
                    <button onClick={() => removerAssunto(iDisciplina, iAssunto)} className="text-xs text-muted hover:text-danger">
                      remover assunto
                    </button>
                  </div>

                  {(assunto.subassuntos ?? []).length > 0 && (
                    <div className="mt-2 space-y-1.5 pl-4">
                      {assunto.subassuntos.map((sub, iSub) => (
                        <div key={iSub} className="flex items-center gap-2">
                          <span className="text-muted">—</span>
                          <input
                            value={sub}
                            onChange={(e) => atualizarSubassunto(iDisciplina, iAssunto, iSub, e.target.value)}
                            className="flex-1 rounded-lg border border-slate-2 bg-obsidian px-2.5 py-1 text-xs text-offwhite"
                          />
                          <button
                            onClick={() => removerSubassunto(iDisciplina, iAssunto, iSub)}
                            className="text-[11px] text-muted hover:text-danger"
                          >
                            remover
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  <button
                    onClick={() => adicionarSubassunto(iDisciplina, iAssunto)}
                    className="ml-4 mt-2 text-[11px] text-electric-cyan hover:underline"
                  >
                    + adicionar subassunto
                  </button>
                </div>
              ))}
              <button
                onClick={() => adicionarAssunto(iDisciplina)}
                className="ml-1 text-xs text-electric-cyan hover:underline"
              >
                + adicionar assunto
              </button>
            </div>
          </div>
        ))}

        <button onClick={adicionarDisciplina} className="btn-secondary w-full">
          + Adicionar disciplina
        </button>
      </div>

      {erro && <p className="mt-4 text-sm text-danger">{erro}</p>}

      <div className="fixed inset-x-0 bottom-0 border-t border-slate bg-obsidian/95 p-4 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center justify-between">
          <button onClick={() => navigate('/edital')} className="text-sm text-muted hover:text-offwhite">
            Cancelar
          </button>
          <button onClick={confirmar} disabled={salvando} className="btn-primary disabled:opacity-60">
            {salvando ? 'Salvando...' : `Confirmar e salvar (${disciplinas.length} disciplinas)`}
          </button>
        </div>
      </div>
    </div>
  )
}
