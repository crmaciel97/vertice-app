import { useState } from 'react'
import Icone from './Icone.jsx'

const PASSOS = [
  {
    icone: 'sol',
    titulo: 'Comece pelo "Hoje"',
    texto: 'Todo dia, o Motor Vértice te diz exatamente o que estudar agora e por quê — além das revisões, flashcards e erros pendentes. Sem decidir no escuro.',
  },
  {
    icone: 'faisca',
    titulo: 'Tire dúvidas com a Vértice IA',
    texto: 'Mande uma questão (ou foto dela) e receba a resolução passo a passo, com fórmulas e gráficos desenhados. Seu tutor particular, 24h.',
  },
  {
    icone: 'alvo',
    titulo: 'Treine com provas reais',
    texto: 'Monte simulados com questões de provas anteriores do seu concurso e de bancas parecidas — cronometrados, com ranking entre estudantes.',
  },
  {
    icone: 'presente',
    titulo: 'Estude. Conquiste. Aproveite.',
    texto: 'Cada hora de estudo vira esforço acumulado que você troca por benefícios da vida real: praia, cinema, jogo. Você merece quando cumpre.',
  },
]

const CHAVE = 'vertice_tour_visto'

// Tour de boas-vindas no primeiro acesso: apresenta os recursos principais para o
// aluno recém-chegado não se perder. Dispensável e salvo em localStorage (só aparece
// uma vez). Falha graciosamente se o localStorage não estiver disponível.
export default function TourBoasVindas() {
  const [visivel, setVisivel] = useState(() => {
    try {
      return localStorage.getItem(CHAVE) !== '1'
    } catch {
      return false
    }
  })
  const [passo, setPasso] = useState(0)

  function fechar() {
    try {
      localStorage.setItem(CHAVE, '1')
    } catch {
      // sem localStorage: fecha mesmo assim (aparecerá de novo no próximo acesso)
    }
    setVisivel(false)
  }

  if (!visivel) return null
  const p = PASSOS[passo]
  const ultimo = passo === PASSOS.length - 1

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
      <div className="absolute inset-0 animate-fade-in bg-obsidian/85" onClick={fechar} />
      <div className="card relative w-full max-w-md animate-fade-up border-slate-2 text-center shadow-2xl ring-1 ring-performance-green/30">
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl border border-performance-green/30 bg-performance-green/5 text-performance-green">
          <Icone nome={p.icone} className="h-7 w-7" />
        </div>
        <h2 className="mt-4 font-display text-xl font-bold text-offwhite">{p.titulo}</h2>
        <p className="mx-auto mt-2 max-w-sm text-sm text-muted">{p.texto}</p>

        {/* progresso em pontos */}
        <div className="mt-5 flex justify-center gap-1.5">
          {PASSOS.map((_, i) => (
            <span
              key={i}
              className={`h-1.5 rounded-full transition-all ${i === passo ? 'w-5 bg-performance-green' : 'w-1.5 bg-slate-2'}`}
            />
          ))}
        </div>

        <div className="mt-6 flex items-center justify-between">
          <button onClick={fechar} className="text-xs text-muted transition hover:text-offwhite">
            Pular
          </button>
          <button
            onClick={() => (ultimo ? fechar() : setPasso((s) => s + 1))}
            className="btn-primary px-5 py-2 text-sm"
          >
            {ultimo ? 'Começar a estudar' : 'Próximo'}
          </button>
        </div>
      </div>
    </div>
  )
}
