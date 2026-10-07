import { useEffect, useState } from 'react'
import { examCalendarApi } from '../../services/examCalendarApi.js'
import { Simbolo } from '../../components/Logo.jsx'
import EstadoVazio from '../../components/EstadoVazio.jsx'
import CardProva from './CardProva.jsx'
import NovaProvaForm from './NovaProvaForm.jsx'

// Calendário de Provas: datas + checklist (ler edital, inscrever-se, pagar taxa,
// imprimir comprovante, separar materiais) — o checklist padrão é gerado automaticamente
// pelo banco assim que a prova é criada, e o usuário marca cada item manualmente.
export default function CalendarioProvas() {
  const [provas, setProvas] = useState([])
  const [carregando, setCarregando] = useState(true)

  useEffect(() => {
    examCalendarApi.listar().then((lista) => {
      setProvas(lista)
      setCarregando(false)
    })
  }, [])

  function aoCriarProva(nova) {
    setProvas((prev) => [...prev, nova].sort((a, b) => a.data_prova.localeCompare(b.data_prova)))
  }

  function aoMudarProva(atualizada) {
    setProvas((prev) => prev.map((p) => (p.id === atualizada.id ? atualizada : p)))
  }

  async function removerProva(id) {
    await examCalendarApi.remover(id)
    setProvas((prev) => prev.filter((p) => p.id !== id))
  }

  if (carregando) {
    return (
      <div className="flex h-full items-center justify-center">
        <Simbolo size={32} className="animate-pulse" />
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-3xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="eyebrow">CALENDÁRIO DE PROVAS</p>
          <h1 className="mt-2 font-display text-3xl font-bold">Suas próximas provas</h1>
        </div>
        {provas.length > 0 && <NovaProvaForm aoCriar={aoCriarProva} />}
      </div>

      <div className="mt-6 space-y-4">
        {provas.map((prova) => (
          <CardProva key={prova.id} prova={prova} aoMudar={aoMudarProva} aoRemover={removerProva} />
        ))}
      </div>

      {provas.length === 0 && (
        <div className="mt-6">
          <EstadoVazio
            titulo="Nenhuma prova cadastrada ainda"
            descricao='Cadastre a data da sua próxima prova e o Vértice já cria o checklist: ler edital, inscrever-se, pagar taxa, imprimir comprovante e separar materiais.'
            acao={<NovaProvaForm aoCriar={aoCriarProva} />}
          />
        </div>
      )}
    </div>
  )
}
