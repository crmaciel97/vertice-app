import Header from './sections/Header.jsx'
import Hero from './sections/Hero.jsx'
import Filosofia from './sections/Filosofia.jsx'
import Modulos from './sections/Modulos.jsx'
import PublicoAlvo from './sections/PublicoAlvo.jsx'
import Planos from './sections/Planos.jsx'
import Footer from './sections/Footer.jsx'

export default function Landing() {
  return (
    <div>
      <Header />
      <main>
        <Hero />
        <Filosofia />
        <Modulos />
        <PublicoAlvo />
        <Planos />
      </main>
      <Footer />
    </div>
  )
}
