import Icone from '../Icone.jsx'
import { PERGUNTAS_FREQUENTES } from '../../data/perguntasFrequentes.js'

// Lista de perguntas com <details>: abre sem JavaScript e é lida por leitor de tela.
export default function PerguntasFrequentes() {
  return (
    <div className="divide-y divide-slate border-y border-slate">
      {PERGUNTAS_FREQUENTES.map((item) => (
        <details key={item.q} className="group">
          <summary className="flex min-h-[56px] cursor-pointer list-none items-center justify-between gap-4 py-4 font-display font-semibold text-offwhite [&::-webkit-details-marker]:hidden">
            {item.q}
            <Icone nome="mais" className="h-5 w-5 shrink-0 text-muted transition-transform group-open:rotate-45" />
          </summary>
          <p className="max-w-2xl pb-5 text-muted">{item.r}</p>
        </details>
      ))}
    </div>
  )
}
