import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Logo from '../../components/Logo.jsx'
import { api } from '../../services/api.js'
import { useAuth } from '../../context/AuthContext.jsx'

import EtapaConcurso from './etapas/EtapaConcurso.jsx'
import EtapaHorasSemanais from './etapas/EtapaHorasSemanais.jsx'
import EtapaTrabalho from './etapas/EtapaTrabalho.jsx'
import EtapaRotina from './etapas/EtapaRotina.jsx'
import EtapaDescanso from './etapas/EtapaDescanso.jsx'
import EtapaMaterias from './etapas/EtapaMaterias.jsx'
import EtapaResumo from './etapas/EtapaResumo.jsx'

// As 8 perguntas do documento mestre (seção 6) foram agrupadas em 7 telas de wizard
// para não cansar o usuário com uma pergunta por tela — algumas perguntas próximas
// (ex: horário de sono/refeições/exercício) cabem juntas na mesma etapa de rotina.
const TOTAL_ETAPAS = 7

const RESPOSTAS_INICIAIS = {
  concurso: { nome: '', cargo: '', orgao: '', banca: '', dataProva: '' },
  horasSemanais: '',
  situacaoTrabalho: '',
  blocosDisponibilidade: [],
  diasDescanso: [],
  materiasFortes: [],
  materiasFracas: [],
}

export default function Onboarding() {
  const navigate = useNavigate()
  const { recarregarProfile } = useAuth()
  const [etapa, setEtapa] = useState(1)
  const [respostas, setRespostas] = useState(RESPOSTAS_INICIAIS)
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState('')

  function atualizar(campo, valor) {
    setRespostas((prev) => ({ ...prev, [campo]: valor }))
  }

  function avancar() {
    setEtapa((e) => Math.min(e + 1, TOTAL_ETAPAS))
  }

  function voltar() {
    setEtapa((e) => Math.max(e - 1, 1))
  }

  async function finalizar() {
    setErro('')
    setEnviando(true)
    try {
      await api.post('/onboarding', respostas)
      await recarregarProfile()
      navigate('/hoje')
    } catch (e) {
      setErro(e.message)
    } finally {
      setEnviando(false)
    }
  }

  const props = { respostas, atualizar, avancar, voltar }

  return (
    <div className="flex min-h-screen flex-col items-center px-6 py-12">
      <Logo size={28} className="mb-8" />

      <div className="w-full max-w-xl">
        <div className="mb-8">
          <div className="flex items-center justify-between font-mono text-xs text-muted">
            <span>ETAPA {etapa} DE {TOTAL_ETAPAS}</span>
            <span>{Math.round((etapa / TOTAL_ETAPAS) * 100)}%</span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate">
            <div
              className="h-full bg-performance-green transition-all"
              style={{ width: `${(etapa / TOTAL_ETAPAS) * 100}%` }}
            />
          </div>
        </div>

        <div className="card border-slate-2">
          {etapa === 1 && <EtapaConcurso {...props} />}
          {etapa === 2 && <EtapaHorasSemanais {...props} />}
          {etapa === 3 && <EtapaTrabalho {...props} />}
          {etapa === 4 && <EtapaRotina {...props} />}
          {etapa === 5 && <EtapaDescanso {...props} />}
          {etapa === 6 && <EtapaMaterias {...props} />}
          {etapa === 7 && (
            <EtapaResumo respostas={respostas} voltar={voltar} finalizar={finalizar} enviando={enviando} erro={erro} />
          )}
        </div>
      </div>
    </div>
  )
}
