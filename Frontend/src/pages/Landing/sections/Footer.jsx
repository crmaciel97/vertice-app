import Logo from '../../../components/Logo.jsx'

export default function Footer() {
  return (
    <footer className="border-t border-slate px-6 py-12">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-6 sm:flex-row">
        <Logo size={22} />
        <p className="text-center text-xs text-muted sm:text-left">
          © {new Date().getFullYear()} Vértice. O usuário continua aluno de qualquer cursinho — o Vértice é a central
          de comando independente por cima disso.
        </p>
      </div>
      <div className="mx-auto mt-8 max-w-6xl border-t border-slate pt-6 text-center sm:text-left">
        <p className="font-display text-sm font-semibold text-offwhite">Desenvolvido por Carlos A. Maciel Estrela</p>
        <p className="mt-1 font-mono text-xs text-muted">
          (19) 98388-3652 · carlosamd97@gmail.com
        </p>
      </div>
    </footer>
  )
}
