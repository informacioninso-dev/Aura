import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Calculator,
  CalendarRange,
  Check,
  CheckCircle2,
  Layers,
  Mic,
  TrendingUp,
  Upload,
  Users,
  Wallet,
  Zap,
} from 'lucide-react'
import { Link } from 'react-router'

import BrandMark from '../../components/brand/BrandMark'
import { useAuth } from '../../context/useAuth'
import './Home.css'

const valueRows = [
  {
    icon: Wallet,
    step: 'Ahora',
    title: '¿Cuánto me queda de verdad?',
    desc: 'Aura descuenta fijos, variables, cuotas y compromisos para mostrar el dinero realmente disponible.',
    tone: 'green',
  },
  {
    icon: BarChart3,
    step: 'Después',
    title: '¿Cómo vienen mis próximos meses?',
    desc: 'La proyección usa tu historial y tus gastos fijos para estimar con cuánto cierras cada mes.',
    tone: 'lila',
  },
  {
    icon: Calculator,
    step: 'Antes de decidir',
    title: '¿Qué pasa si hago este gasto?',
    desc: 'Simula una compra, un préstamo o un gasto mensual nuevo y compara tu saldo futuro con y sin esa decisión.',
    tone: 'coral',
  },
]

const pricingPlans = [
  {
    name: 'Gratis',
    desc: 'Para ordenar tu mes y probar decisiones sin pagar.',
    price: '$0',
    period: '',
    featured: false,
    features: [
      'Ingresos y gastos fijos, variables y a cuotas',
      'Simulador y Dile a Aura',
      'Proyección del próximo mes',
    ],
    cta: 'Crear cuenta gratis',
  },
  {
    name: 'Pro',
    desc: 'Para ver cómo vienen tus próximos años.',
    price: '$2.99',
    period: '/ mes',
    featured: true,
    features: [
      'Proyección hasta 40 años',
      'Modos de proyección automático y conservador',
      'Puntaje de salud financiera',
    ],
    cta: 'Elegir Pro',
  },
]

const strengths = [
  { icon: TrendingUp, title: 'Hasta dónde llega tu plata', desc: 'La proyección muestra con cuánto cierras cada mes.' },
  { icon: Calculator, title: 'Simula antes de comprar', desc: 'Pago único, préstamo o un gasto mensual nuevo, contra tu saldo futuro.' },
  { icon: AlertTriangle, title: 'Aviso de meses en rojo', desc: 'Si un mes proyectado cierra en negativo, lo ves con tiempo.' },
  { icon: Layers, title: 'Cada gasto en su lugar', desc: 'Fijos, variables, puntuales y a cuotas, y puedes revisar cualquier mes.' },
  { icon: Mic, title: 'Dile a Aura', desc: 'Escribe o dicta “gasté 12 en almuerzo y 3 en taxi” y se registran los dos.' },
  { icon: Upload, title: 'Importa tu historial', desc: 'Sube tu estado de cuenta o tu planilla en Excel o CSV.' },
  { icon: Users, title: 'Cuentas con personas', desc: 'Quién te debe, a quién le debes y cuánto falta.' },
  { icon: Activity, title: 'Salud financiera (Pro)', desc: 'Un puntaje con lo que lo sube, lo que lo baja y consejos.' },
]

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']

export default function Home() {
  const { user } = useAuth()
  const isLoggedIn = Boolean(user)
  const primaryTarget = isLoggedIn ? '/dashboard' : '/registro'
  const primaryLabel = isLoggedIn ? 'Ir a mi dinero' : 'Crear cuenta gratis'
  const accountTarget = isLoggedIn ? '/perfil' : '/login'
  const accountLabel = isLoggedIn ? 'Mi perfil' : 'Ingresar'
  const simulatorTarget = isLoggedIn ? '/simulador' : '/registro'
  const logoTarget = isLoggedIn ? '/dashboard' : '/'
  // Fechas del ejemplo relativas a hoy: un mes fijo escrito a mano envejece.
  const hoy = new Date()
  const mesEjemplo = `${MESES[hoy.getMonth()].replace(/^./, (c) => c.toUpperCase())} ${hoy.getFullYear()}`
  const mesAjustado = MESES[(hoy.getMonth() + 3) % 12]

  return (
    <div className="home">
      <nav className="home-nav" aria-label="Principal">
        <div className="home-nav-inner">
          <Link to={logoTarget} className="home-brand">
            <BrandMark className="home-brand-mark" />
            <span className="home-brand-copy">
              <strong>AURA</strong>
              <small>Tu plata más clara</small>
            </span>
          </Link>

          <div className="home-nav-jumps" aria-label="Contenido de la página">
            <a href="#fortalezas">Qué hace</a>
            <a href="#como-funciona">Cómo funciona</a>
            <a href="#planes">Planes</a>
          </div>

          <div className="home-nav-actions">
            <Link to={accountTarget} className="home-btn-quiet">{accountLabel}</Link>
            <Link to={primaryTarget} className="home-btn-nav">
              {isLoggedIn ? 'Abrir Aura' : 'Crear cuenta'}
            </Link>
          </div>
        </div>
      </nav>

      <main>
        <section className="home-hero-wrap">
          <div className="home-hero">
            <div className="home-hero-copy">
              <h1>
                Antes de gastar,
                <em> mira si te alcanza.</em>
              </h1>
              <p className="home-hero-desc">
                Organiza ingresos, gastos y cuotas, y mira cómo cambia tu plata si tomas esa decisión.
              </p>

              <div className="home-hero-actions">
                <Link to={primaryTarget} className="home-btn-primary">
                  {primaryLabel} <ArrowRight size={17} />
                </Link>
                <a href="#como-funciona" className="home-btn-text">
                  Ver cómo funciona
                </a>
              </div>

              <p className="home-proof-line">
                <span><Check size={14} /> Crear la cuenta es gratis y no pide tarjeta.</span>
              </p>
            </div>

            <div className="home-money-window" aria-label="Ejemplo del panorama financiero en Aura">
              <div className="home-money-head">
                <div>
                  <span className="home-money-kicker">Tu mes</span>
                  <strong>{mesEjemplo}</strong>
                </div>
              </div>

              <div className="home-balance">
                <div>
                  <span>Te queda este mes</span>
                  <strong>$245.00</strong>
                  <small>Después de cubrir gastos y cuotas del mes</small>
                </div>
                <span className="home-health">Saludable</span>
              </div>

              <div className="home-chart-head">
                <div>
                  <span className="home-chart-dot is-green" />
                  Sin hacer la compra
                </div>
                <div>
                  <span className="home-chart-dot is-lila" />
                  Incluyendo la compra
                </div>
              </div>

              <div className="home-chart" aria-hidden="true">
                <svg viewBox="0 0 520 150" preserveAspectRatio="none">
                  <path className="home-chart-grid" d="M0 25H520M0 75H520M0 125H520M104 0V150M208 0V150M312 0V150M416 0V150" />
                  <path className="home-chart-area" d="M0 121 C75 109 118 88 175 77 S290 58 350 38 S450 22 520 8 V150 H0 Z" />
                  <path className="home-chart-line is-base" d="M0 121 C75 109 118 88 175 77 S290 58 350 38 S450 22 520 8" />
                  <path className="home-chart-line is-decision" d="M0 121 C75 115 118 108 175 105 S290 95 350 86 S450 81 520 70" />
                  <circle className="home-chart-point" cx="175" cy="105" r="4" />
                </svg>
                <span className="home-chart-label is-first">Hoy</span>
                <span className="home-chart-label is-last">En 12 meses</span>
              </div>

              <div className="home-decision">
                <div className="home-decision-icon"><CalendarRange size={18} /></div>
                <div>
                  <span>Si compras algo de $360 en 6 cuotas</span>
                  <strong>Sigues en positivo, aunque en {mesAjustado} quedas justo.</strong>
                </div>
              </div>
            </div>
          </div>

        </section>

        <section id="fortalezas" className="home-strengths">
          <div className="home-strengths-inner">
            <div className="home-section-heading">
              <div>
                <h2>Cuidamos tu plata, para que tú vivas tranquilo.</h2>
              </div>
              <p>Registras lo que entra y lo que sale, y Aura hace las cuentas: lo que te queda, lo que viene y lo que te cuesta cada decisión.</p>
            </div>

            <div className="home-strengths-grid">
              {strengths.map((item) => (
                <article key={item.title} className="home-strength">
                  <div className="home-strength-icon"><item.icon size={18} /></div>
                  <div className="home-strength-copy">
                    <h3>{item.title}</h3>
                    <p>{item.desc}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="como-funciona" className="home-value-section">
          <div className="home-section-heading">
            <div>
              <h2>Tres preguntas antes de mover tu dinero</h2>
            </div>
            <p>Aura las responde con lo que ya registraste.</p>
          </div>

          <div className="home-value-layout">
            <div className="home-value-list">
              {valueRows.map((item) => (
                <article key={item.title} className={`home-value-row is-${item.tone}`}>
                  <div className="home-value-icon"><item.icon size={21} /></div>
                  <div>
                    <span>{item.step}</span>
                    <h3>{item.title}</h3>
                    <p>{item.desc}</p>
                  </div>
                  <ArrowRight className="home-value-arrow" size={18} />
                </article>
              ))}
            </div>

            <aside className="home-simulator-sheet">
              <div className="home-sheet-head">
                <span>Simulador</span>
                <strong>¿Me alcanza para esto?</strong>
              </div>
              <div className="home-sheet-choice">
                <span>Decisión</span>
                <strong>Computadora para trabajar</strong>
                <small>$900.00 a 12 meses</small>
              </div>
              <dl className="home-sheet-numbers">
                <div>
                  <dt>Sin la compra</dt>
                  <dd>$245.00</dd>
                </div>
                <div>
                  <dt>Con la compra</dt>
                  <dd>$160.00</dd>
                </div>
                <div>
                  <dt>Cuota estimada</dt>
                  <dd>-$85.00</dd>
                </div>
              </dl>
              <div className="home-sheet-verdict">
                <Check size={16} />
                <div>
                  <strong>Cabe, con margen ajustado</strong>
                  <span>Mantienes saldo positivo durante los 12 meses.</span>
                </div>
              </div>
              <Link to={simulatorTarget} className="home-sheet-link">
                Probar el simulador <ArrowRight size={16} />
              </Link>
            </aside>
          </div>
        </section>

        <section id="planes" className="home-pricing-section">
          <div className="home-pricing-inner">
            <div className="home-section-heading is-pricing">
              <div>
                <h2>Primero entiende tu mes. Luego decide si necesitas más.</h2>
              </div>
              <p>Con Gratis registras todo, usas el simulador y ves cómo cierra el próximo mes. Pro proyecta hasta 40 años y suma el puntaje de salud financiera.</p>
            </div>

            <div className="home-plan-list">
              {pricingPlans.map((plan) => (
                <article key={plan.name} className={`home-plan-row${plan.featured ? ' is-featured' : ''}`}>
                  <div className="home-plan-name">
                    <div>
                      {plan.featured && <Zap size={15} />}
                      <h3>{plan.name}</h3>
                    </div>
                    <p>{plan.desc}</p>
                  </div>
                  <div className="home-plan-price">
                    <strong>{plan.price}</strong>
                    {plan.period && <span>{plan.period}</span>}
                  </div>
                  <ul>
                    {plan.features.map((feature) => (
                      <li key={feature}><CheckCircle2 size={14} /> {feature}</li>
                    ))}
                  </ul>
                  <Link to={isLoggedIn ? '/planes' : '/registro'} className={plan.featured ? 'home-plan-cta is-featured' : 'home-plan-cta'}>
                    {plan.cta} <ArrowRight size={15} />
                  </Link>
                </article>
              ))}
            </div>

          </div>
        </section>
      </main>

      <footer className="home-footer">
        <div className="home-footer-inner">
          <Link to={logoTarget} className="home-brand is-footer">
            <BrandMark className="home-brand-mark" />
            <span className="home-brand-copy"><strong>AURA</strong></span>
          </Link>
          <span>Aura no reemplaza asesoría financiera profesional.</span>
          <span className="home-footer-legal">
            <Link to="/privacidad">Privacidad</Link>
            <Link to="/terminos">Términos</Link>
            <Link to="/eliminar-cuenta">Eliminar cuenta</Link>
          </span>
          <span>© {hoy.getFullYear()} Aura · BINNSO</span>
        </div>
      </footer>
    </div>
  )
}
