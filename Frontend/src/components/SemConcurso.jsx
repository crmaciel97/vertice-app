import { Link } from 'react-router-dom'
import EstadoVazio from './EstadoVazio.jsx'
import Icone from './Icone.jsx'

// Estado vazio comum às telas que dependem de um concurso cadastrado.
// `para` explica o que a tela vai mostrar depois que houver concurso.
export default function SemConcurso({ para }) {
  return (
    <EstadoVazio
      icone={<Icone nome="alvo" className="h-6 w-6" />}
      titulo="Cadastre o concurso que você vai prestar"
      descricao={para}
      acao={
        <Link to="/concursos" className="btn-primary">
          Cadastrar concurso
        </Link>
      }
    />
  )
}
