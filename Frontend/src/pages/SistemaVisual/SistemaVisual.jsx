import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import Input from '../../components/Input.jsx'
import CartaoKPI from '../../components/CartaoKPI.jsx'
import EstadoVazio from '../../components/EstadoVazio.jsx'
import ErroCarregamento from '../../components/ErroCarregamento.jsx'
import Icone from '../../components/Icone.jsx'
import { COR, dica, eixo, grade } from '../../utils/graficoTema.js'

// Referência visual dos componentes base. Só existe em desenvolvimento (ver App.jsx).
const CORES = [
  ['obsidian', 'Fundo', 'bg-obsidian'],
  ['graphite', 'Superfície', 'bg-graphite'],
  ['slate', 'Linha', 'bg-slate'],
  ['slate-2', 'Linha forte', 'bg-slate-2'],
  ['offwhite', 'Texto', 'bg-offwhite'],
  ['muted', 'Texto secundário', 'bg-muted'],
  ['performance-green', 'Ação e progresso', 'bg-performance-green'],
  ['electric-cyan', 'Dado', 'bg-electric-cyan'],
  ['amber', 'Revisão atrasada', 'bg-amber'],
  ['danger', 'Erro', 'bg-danger'],
]

const EXEMPLO_HORAS = [
  { dia: 'seg', horas: 2.5 },
  { dia: 'ter', horas: 1.8 },
  { dia: 'qua', horas: 3.1 },
  { dia: 'qui', horas: 0.9 },
  { dia: 'sex', horas: 2.2 },
  { dia: 'sáb', horas: 4 },
  { dia: 'dom', horas: 1.2 },
]

function Secao({ titulo, children }) {
  return (
    <section className="border-t border-slate py-10">
      <h2 className="eyebrow mb-5">{titulo}</h2>
      {children}
    </section>
  )
}

export default function SistemaVisual() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <h1 className="font-display text-3xl font-bold">Sistema visual do Vértice</h1>
      <p className="mt-2 max-w-2xl text-muted">
        Base escura sóbria: sem gradiente, sem brilho, sem desfoque. Verde só para ação e progresso, ciano só para dado.
      </p>

      <Secao titulo="Cores">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {CORES.map(([nome, papel, classe]) => (
            <div key={nome} className="rounded-xl border border-slate p-3">
              <div className={`h-10 rounded-lg border border-slate-2 ${classe}`} />
              <p className="mt-2 text-sm font-medium">{papel}</p>
              <p className="font-mono text-[11px] text-muted">{nome}</p>
            </div>
          ))}
        </div>
      </Secao>

      <Secao titulo="Tipografia">
        <p className="font-display text-4xl font-extrabold tracking-tight">O ponto onde esforço vira aprovação.</p>
        <p className="mt-3 font-display text-2xl font-bold">Título de seção em Sora</p>
        <p className="mt-3 max-w-prose text-offwhite">
          Texto corrido em Inter. Você enviou o edital do TRT; faltam 42 assuntos e 3 revisões vencem hoje.
        </p>
        <p className="mt-3 text-sm text-muted">Texto secundário para explicações curtas.</p>
        <div className="mt-5 flex flex-wrap items-baseline gap-8">
          <p className="num font-display text-5xl font-bold tracking-tight">
            1h47<span className="text-2xl text-muted">min</span>
          </p>
          <p className="num font-display text-5xl font-bold tracking-tight text-performance-green">68%</p>
          <p className="num font-display text-5xl font-bold tracking-tight">12/20</p>
        </div>
      </Secao>

      <Secao titulo="Botões">
        <div className="flex flex-wrap gap-3">
          <button className="btn-primary">Começar sessão</button>
          <button className="btn-secondary">Ver plano</button>
          <button className="btn-ghost">Pular</button>
          <button className="btn-danger">Excluir concurso</button>
          <button className="btn-primary" disabled>
            Salvando…
          </button>
          <button className="btn-secondary">
            <Icone nome="calendario" className="h-4 w-4" /> Calendário
          </button>
        </div>
      </Secao>

      <Secao titulo="Campos">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="E-mail" type="email" placeholder="voce@exemplo.com" ajuda="Usado para entrar e recuperar a senha." />
          <Input label="Horas por dia" type="number" defaultValue="0" error="Informe pelo menos 1 hora." />
          <div>
            <label htmlFor="sv-banca" className="mb-1.5 block font-display text-sm font-medium">
              Banca
            </label>
            <select id="sv-banca" className="campo">
              <option>FGV</option>
              <option>Cebraspe</option>
              <option>FCC</option>
            </select>
          </div>
          <div>
            <label htmlFor="sv-nota" className="mb-1.5 block font-display text-sm font-medium">
              Anotação
            </label>
            <textarea id="sv-nota" rows={3} className="campo" placeholder="Por que errei esta questão?" />
          </div>
        </div>
      </Secao>

      <Secao titulo="Etiquetas e progresso">
        <div className="flex flex-wrap gap-2">
          <span className="badge-acao">Concluída</span>
          <span className="badge-dado">Prioridade</span>
          <span className="badge-alerta">Atrasada 2 dias</span>
          <span className="badge-erro">Errou 3x</span>
          <span className="badge-neutro">Opcional</span>
        </div>
        <div className="mt-6 max-w-md space-y-3">
          <div className="flex justify-between text-sm">
            <span>Direito Administrativo</span>
            <span className="num text-muted">14 de 22 assuntos</span>
          </div>
          <div className="barra-progresso" role="progressbar" aria-valuenow={64} aria-valuemin={0} aria-valuemax={100}>
            <span style={{ width: '64%' }} />
          </div>
        </div>
      </Secao>

      <Secao titulo="Cartões e números">
        <div className="grid gap-4 sm:grid-cols-3">
          <CartaoKPI eyebrow="HOJE" valor="1h47" legenda="de 3h planejadas" acento="verde" icone="sol" />
          <CartaoKPI eyebrow="QUESTÕES" valor="68%" legenda="acerto nos últimos 7 dias" acento="ciano" icone="grafico" />
          <CartaoKPI eyebrow="REVISÕES" valor="3" legenda="vencem hoje" acento="ambar" icone="repetir" />
        </div>
      </Secao>

      <Secao titulo="Tabela">
        <div className="card overflow-x-auto p-0">
          <table className="tabela">
            <thead>
              <tr>
                <th>Assunto</th>
                <th>Banca</th>
                <th className="text-right">Questões</th>
                <th className="text-right">Acerto</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Atos administrativos</td>
                <td className="text-muted">FGV</td>
                <td className="num text-right">40</td>
                <td className="num text-right text-performance-green">82%</td>
              </tr>
              <tr>
                <td>Crase</td>
                <td className="text-muted">FCC</td>
                <td className="num text-right">25</td>
                <td className="num text-right text-danger">44%</td>
              </tr>
            </tbody>
          </table>
        </div>
      </Secao>

      <Secao titulo="Gráfico">
        <div className="card">
          <p className="mb-4 font-display font-semibold">Horas estudadas na semana</p>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={EXEMPLO_HORAS}>
                <CartesianGrid {...grade} />
                <XAxis dataKey="dia" {...eixo} />
                <YAxis {...eixo} width={28} />
                <Tooltip {...dica} />
                <Bar dataKey="horas" fill={COR.dado} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </Secao>

      <Secao titulo="Estados">
        <div className="grid gap-4 md:grid-cols-2">
          <EstadoVazio
            titulo="Nenhum edital ainda"
            descricao="Envie o PDF do edital e o Vértice monta a lista de matérias e assuntos para você revisar."
            acao={<button className="btn-primary">Enviar edital</button>}
          />
          <ErroCarregamento aoTentarNovamente={() => {}} />
        </div>
        <div className="card mt-4 space-y-3" aria-busy="true">
          <div className="esqueleto h-4 w-1/3" />
          <div className="esqueleto h-10 w-full" />
          <div className="esqueleto h-10 w-full" />
        </div>
      </Secao>
    </main>
  )
}
