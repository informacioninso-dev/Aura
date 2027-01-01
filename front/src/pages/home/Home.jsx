import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Bell,
  Calculator,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Coffee,
  Grid2x2,
  Home as HomeIcon,
  Layers,
  Mic,
  Repeat,
  ShoppingCart,
  TrendingUp,
  Upload,
  Users,
  Wallet,
} from 'lucide-react'
import { useState, useSyncExternalStore } from 'react'
import { Link } from 'react-router'

import BrandMark from '../../components/brand/BrandMark'
import { useAuth } from '../../context/useAuth'
import { ORGANIZACION, PRECIO_PRO, PREGUNTAS_FRECUENTES } from '../../seo/contenido'
import { usePageMeta } from '../../seo/usePageMeta'
import './Home.css'

const preguntas = [
  {
    title: '¿Cuánto me queda de verdad?',
    desc: 'Aura descuenta fijos, variables, cuotas y lo que le debes a alguien para mostrar el dinero que de verdad tienes este mes.',
  },
  {
    title: '¿Cómo vienen mis próximos meses?',
    desc: 'La proyección usa tu historial y tus gastos fijos para estimar con cuánto cierras cada mes, y te avisa si alguno queda en rojo.',
  },
  {
    title: '¿Qué pasa si hago este gasto?',
    desc: 'Simula una compra, un préstamo o un gasto mensual nuevo y compara tu saldo futuro con y sin esa decisión.',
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
    price: `$${PRECIO_PRO}`,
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
const capitalizar = (texto) => texto.replace(/^./, (c) => c.toUpperCase())

function saludo(hora) {
  if (hora < 12) return 'Buenos días'
  if (hora < 19) return 'Buenas tardes'
  return 'Buenas noches'
}

// La landing llega prerenderizada (scripts/prerender.mjs) con la fecha del
// build en data-prerender. El primer render del navegador tiene que dibujar lo
// mismo que ese HTML, o React lo descarta: se usa el día 15 de ese mes a
// mediodía UTC (mismo mes en cualquier zona horaria) y un saludo neutro. Al
// montar pasa a la fecha y la hora reales del visitante.
function fechaDelPrerender() {
  const iso = (typeof document !== 'undefined' && document.getElementById('root')?.dataset.prerender)
    || globalThis.__AURA_FECHA_PRERENDER__
  if (!iso) return null
  const f = new Date(iso)
  return new Date(Date.UTC(f.getUTCFullYear(), f.getUTCMonth(), 15, 12))
}

const sinSuscripcion = () => () => {}

function useHoy() {
  // false en el prerender y en el primer render de la hidratación; true después.
  const hidratado = useSyncExternalStore(sinSuscripcion, () => true, () => false)
  const [inicial] = useState(fechaDelPrerender)
  const [ahora] = useState(() => new Date())
  if (hidratado || !inicial) return { fecha: ahora, real: true }
  return { fecha: inicial, real: false }
}

/**
 * Pantalla "Mi dinero" de la app móvil, copiada de DashboardScreen.jsx (textos,
 * orden y colores de Aura_mobile/src/theme/theme.js). Los montos son los de la
 * cuenta de prueba (sembrar_cuenta_demo): sueldo 1,200 y gastos 812.40.
 * Si cambia esa pantalla en la app, actualizar esta copia.
 */
function AppPhone({ hoy, horaReal }) {
  const mes = `${capitalizar(MESES[hoy.getMonth()].slice(0, 3))} ${String(hoy.getFullYear()).slice(2)}`
  const mesCierre = MESES[(hoy.getMonth() + 6) % 12]
  return (
    <div className="home-phone" aria-label="Pantalla Mi dinero de la app Aura con datos de ejemplo">
      <div className="home-phone-screen" aria-hidden="true">
        <div className="ap-status"><span>9:41</span><span>5G</span></div>
        <div className="ap-content">
          <div className="ap-header">
            <div>
              <strong className="ap-greeting">{horaReal ? saludo(hoy.getHours()) : 'Hola'}, Andrea</strong>
              <span className="ap-chip"><i className="ap-chip-dot" /><b>74</b><em>Saludable</em></span>
            </div>
            <span className="ap-bell"><Bell size={16} /></span>
          </div>

          <div className="ap-hero">
            <div className="ap-hero-top">
              <span>Te queda este mes</span>
              <span className="ap-month"><ChevronLeft size={14} />{mes}<ChevronRight size={14} /></span>
            </div>
            <strong className="ap-hero-value">$387.60</strong>
            <div className="ap-seg">
              <i style={{ width: '58.5%', background: '#F87171' }} />
              <i style={{ width: '4.2%', background: '#FB923C' }} />
              <i style={{ width: '5%', background: '#FCA5A5' }} />
            </div>
            <div className="ap-legend">
              <span>Entró <b>$1,200.00</b></span>
              <span>Gastaste <b>$812.40</b> (68%)</span>
            </div>
            <div className="ap-hero-foot">
              <span className="ap-pill">Vas bien: ahorras el 32%</span>
              <span className="ap-link">Ver detalle <ChevronDown size={12} /></span>
            </div>
          </div>

          <div className="ap-quick">
            <span><Coffee size={17} />Gasto de hoy</span>
            <span><Repeat size={17} />Gasto fijo</span>
            <span><Activity size={17} />Gasto variable</span>
            <span><Wallet size={17} />Ingreso</span>
          </div>

          <div className="ap-card ap-row">
            <span className="ap-row-icon">🐭</span>
            <div>
              <strong>Cuentas con personas</strong>
              <small>Te deben $25.00 · Debes $15.00</small>
            </div>
            <ChevronRight size={16} className="ap-faint" />
          </div>

          <div className="ap-card">
            <div className="ap-card-head">
              <strong>Si sigues así</strong>
              <span className="ap-link">Ver y simular ›</span>
            </div>
            <div className="ap-proj"><b>$4,180.00</b><small>al cierre de {mesCierre}</small></div>
            <svg viewBox="0 0 300 40" preserveAspectRatio="none" className="ap-spark">
              <path d="M0 34 L43 31 L86 27 L129 23 L171 18 L214 13 L257 9 L300 5" />
            </svg>
          </div>
        </div>

        <div className="ap-tabs">
          <span className="is-on"><HomeIcon size={19} />Mi dinero</span>
          <span><Wallet size={19} />Lo ganado</span>
          <span className="ap-fab-wrap"><i className="ap-fab"><Mic size={20} strokeWidth={2.2} /></i>Dile a Aura</span>
          <span><ShoppingCart size={19} />Lo gastado</span>
          <span><Grid2x2 size={19} />Más</span>
        </div>
      </div>
    </div>
  )
}

export default function Home() {
  const { user } = useAuth()
  usePageMeta()
  const isLoggedIn = Boolean(user)
  const primaryTarget = isLoggedIn ? '/dashboard' : '/registro'
  const primaryLabel = isLoggedIn ? 'Ir a mi dinero' : 'Crear cuenta gratis'
  const accountTarget = isLoggedIn ? '/perfil' : '/login'
  const accountLabel = isLoggedIn ? 'Mi perfil' : 'Ingresar'
  const simulatorTarget = isLoggedIn ? '/simulador' : '/registro'
  const logoTarget = isLoggedIn ? '/dashboard' : '/'
  // Fechas del ejemplo relativas a hoy: un mes fijo escrito a mano envejece.
  const { fecha: hoy, real: horaReal } = useHoy()
  const mesSaldoMasBajo = MESES[(hoy.getMonth() + 4) % 12]

  return (
    <div className="home">
      <nav className="home-nav" aria-label="Principal">
        <div className="home-nav-inner">
          <Link to={logoTarget} className="home-brand">
            <BrandMark className="home-brand-mark" />
            <strong>Aura</strong>
          </Link>

          <div className="home-nav-jumps" aria-label="Contenido de la página">
            <a href="#fortalezas">Qué hace</a>
            <a href="#como-funciona">Cómo funciona</a>
            <a href="#planes">Planes</a>
            <a href="#preguntas">Preguntas</a>
          </div>

          <div className="home-nav-actions">
            <Link to={accountTarget} className="home-btn-quiet">{accountLabel}</Link>
            <Link to={primaryTarget} className="home-btn-primary is-small">
              {isLoggedIn ? 'Abrir Aura' : 'Crear cuenta'}
            </Link>
          </div>
        </div>
      </nav>

      <main>
        <section className="home-hero">
          <div className="home-hero-copy">
            <h1>Antes de gastar, mira si te alcanza.</h1>
            <p className="home-hero-desc">
              Registra tus ingresos, gastos y cuotas, y mira cómo cambia tu plata si tomas esa decisión.
            </p>
            <div className="home-hero-actions">
              <Link to={primaryTarget} className="home-btn-primary">
                {primaryLabel} <ArrowRight size={17} />
              </Link>
              <a href="#como-funciona" className="home-btn-outline">Ver cómo funciona</a>
            </div>
            <p className="home-hero-note"><Check size={14} /> Crear la cuenta es gratis y no pide tarjeta.</p>
          </div>

          <div className="home-hero-visual">
            <div className="home-hero-block" aria-hidden="true" />
            <AppPhone hoy={hoy} horaReal={horaReal} />
          </div>
        </section>

        <section id="fortalezas" className="home-strengths">
          <div className="home-inner">
            <div className="home-heading">
              <h2>Cuidamos tu plata, para que tú vivas tranquilo.</h2>
              <p>Registras lo que entra y lo que sale, y Aura hace las cuentas: lo que te queda, lo que viene y lo que te cuesta cada decisión.</p>
            </div>

            <div className="home-strengths-list">
              {strengths.map((item) => (
                <article key={item.title} className="home-strength">
                  <item.icon size={18} className="home-strength-icon" aria-hidden="true" />
                  <div>
                    <h3>{item.title}</h3>
                    <p>{item.desc}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="como-funciona" className="home-questions">
          <div className="home-inner home-questions-layout">
            <div>
              <h2>Tres preguntas antes de mover tu dinero</h2>
              <ol className="home-questions-list">
                {preguntas.map((item) => (
                  <li key={item.title}>
                    <h3>{item.title}</h3>
                    <p>{item.desc}</p>
                  </li>
                ))}
              </ol>
            </div>

            <aside className="home-sim" aria-label="Ejemplo del simulador">
              <span className="home-sim-kicker">Simulador</span>
              <strong className="home-sim-title">Computadora para trabajar</strong>
              <span className="home-sim-sub">$900.00 en 12 cuotas</span>
              <dl className="home-sim-numbers">
                <div><dt>Te queda sin la compra</dt><dd>$387.60</dd></div>
                <div><dt>Cuota estimada</dt><dd className="is-out">-$82.00</dd></div>
                <div><dt>Te queda con la compra</dt><dd className="is-in">$305.60</dd></div>
              </dl>
              <p className="home-sim-verdict">
                <Check size={16} />
                <span>Te alcanza. Tu saldo más bajo sería $305.60 en {mesSaldoMasBajo}.</span>
              </p>
              <Link to={simulatorTarget} className="home-sim-link">
                Probar el simulador <ArrowRight size={16} />
              </Link>
            </aside>
          </div>
        </section>

        <section id="planes" className="home-pricing">
          <div className="home-inner">
            <div className="home-heading">
              <h2>Primero entiende tu mes. Luego decide si necesitas más.</h2>
              <p>Con Gratis registras todo, usas el simulador y ves cómo cierra el próximo mes. Pro proyecta hasta 40 años y suma el puntaje de salud financiera.</p>
            </div>

            <div className="home-plans">
              {pricingPlans.map((plan) => (
                <article key={plan.name} className={`home-plan${plan.featured ? ' is-featured' : ''}`}>
                  <div className="home-plan-top">
                    <h3>{plan.name}</h3>
                    <p>{plan.desc}</p>
                  </div>
                  <div className="home-plan-price">
                    <strong>{plan.price}</strong>
                    {plan.period && <span>{plan.period}</span>}
                  </div>
                  <ul>
                    {plan.features.map((feature) => (
                      <li key={feature}><Check size={15} /> {feature}</li>
                    ))}
                  </ul>
                  <Link
                    to={isLoggedIn ? '/planes' : '/registro'}
                    className={plan.featured ? 'home-btn-primary' : 'home-btn-outline'}
                  >
                    {plan.cta} <ArrowRight size={15} />
                  </Link>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="preguntas" className="home-faq">
          <div className="home-inner">
            <div className="home-heading">
              <h2>Preguntas frecuentes</h2>
            </div>
            <div className="home-faq-list">
              {PREGUNTAS_FRECUENTES.map((item) => (
                <details key={item.pregunta} className="home-faq-item">
                  <summary>
                    <h3>{item.pregunta}</h3>
                    <ChevronDown size={18} aria-hidden="true" />
                  </summary>
                  <p>{item.respuesta}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="home-footer">
        <div className="home-inner home-footer-inner">
          <Link to={logoTarget} className="home-brand is-footer">
            <BrandMark className="home-brand-mark" />
            <strong>Aura</strong>
          </Link>
          <span>Aura no reemplaza asesoría financiera profesional.</span>
          <span className="home-footer-legal">
            <Link to="/privacidad">Privacidad</Link>
            <Link to="/terminos">Términos</Link>
            <Link to="/eliminar-cuenta">Eliminar cuenta</Link>
          </span>
          <span>
            © {hoy.getFullYear()} Aura · Hecho en Ecuador por <a href={ORGANIZACION.url}>BINNSO</a> ·{' '}
            <a href={`mailto:${ORGANIZACION.correo}`}>{ORGANIZACION.correo}</a>
          </span>
        </div>
      </footer>
    </div>
  )
}
