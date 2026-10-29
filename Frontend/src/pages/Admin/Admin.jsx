import { useState } from 'react'
import RelatorioAdmin from './RelatorioAdmin.jsx'
import UsuariosAdmin from './UsuariosAdmin.jsx'
import CuponsAdmin from './CuponsAdmin.jsx'
import BancoProvasAdmin from './BancoProvasAdmin.jsx'

const ABAS = [
  { valor: 'relatorio', label: 'Relatório' },
  { valor: 'usuarios', label: 'Usuários' },
  { valor: 'cupons', label: 'Cupons' },
  { valor: 'banco', label: 'Banco de Provas' },
]

// Área de Admin — uso exclusivo do dono da plataforma (RotaAdmin.jsx barra qualquer
// usuário com profile.role !== 'admin', e o Backend reforça isso de verdade via
// middleware verificarAdmin). Não faz parte do menu lateral comum, acessível só por URL.
export default function Admin() {
  const [aba, setAba] = useState('relatorio')

  return (
    <div className="mx-auto max-w-4xl">
      <p className="eyebrow">ÁREA RESTRITA</p>
      <h1 className="mt-2 font-display text-3xl font-bold">Administração</h1>

      <div className="mt-4 flex gap-2 border-b border-slate">
        {ABAS.map((a) => (
          <button
            key={a.valor}
            onClick={() => setAba(a.valor)}
            className={`px-3 py-2 text-sm font-medium ${aba === a.valor ? 'border-b-2 border-performance-green text-performance-green' : 'text-muted'}`}
          >
            {a.label}
          </button>
        ))}
      </div>

      {aba === 'relatorio' && <RelatorioAdmin />}
      {aba === 'usuarios' && <UsuariosAdmin />}
      {aba === 'cupons' && <CuponsAdmin />}
      {aba === 'banco' && <BancoProvasAdmin />}
    </div>
  )
}
