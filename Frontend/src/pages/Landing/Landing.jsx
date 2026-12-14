import CabecalhoSite from '../../components/site/CabecalhoSite.jsx'
import RodapeSite from '../../components/site/RodapeSite.jsx'
import Topo from './sections/Topo.jsx'
import ComoFunciona from './sections/ComoFunciona.jsx'
import Recursos from './sections/Recursos.jsx'
import Planos from './sections/Planos.jsx'
import Depoimentos from './sections/Depoimentos.jsx'
import Duvidas from './sections/Duvidas.jsx'

export default function Landing() {
  return (
    <div className="min-h-screen">
      <CabecalhoSite />
      <main>
        <Topo />
        <ComoFunciona />
        <Recursos />
        <Planos />
        <Depoimentos />
        <Duvidas />
      </main>
      <RodapeSite />
    </div>
  )
}
