import { Suspense, lazy } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router'

import { AuthProvider } from './context/AuthContext'
import Home from './pages/home/Home'
import { getPreferredTheme } from './utils/theme'

const AppLayout = lazy(() => import('./components/layout/AppLayout'))
const SuperAdminLayout = lazy(() => import('./components/layout/SuperAdminLayout'))
const Login = lazy(() => import('./pages/auth/Login'))
const Registro = lazy(() => import('./pages/auth/Registro'))
const ForgotPassword = lazy(() => import('./pages/auth/ForgotPassword'))
const ResetPassword = lazy(() => import('./pages/auth/ResetPassword'))
const Dashboard = lazy(() => import('./pages/dashboard/Dashboard'))
const LoQueGanas = lazy(() => import('./pages/ingresos/LoQueGanas'))
const LoQueGastas = lazy(() => import('./pages/gastos/LoQueGastas'))
const CuentasPersonas = lazy(() => import('./pages/cobros/CuentasPersonas'))
const Diferidos = lazy(() => import('./pages/diferidos/Diferidos'))
const Simulador = lazy(() => import('./pages/simulador/Simulador'))
const Perfil = lazy(() => import('./pages/perfil/Perfil'))
const Presupuesto = lazy(() => import('./pages/presupuesto/Presupuesto'))
const Importar = lazy(() => import('./pages/importar/Importar'))
const SuperAdmin = lazy(() => import('./pages/superadmin/SuperAdmin'))
const Planes = lazy(() => import('./pages/planes/Planes'))
const PagoResultado = lazy(() => import('./pages/pago/PagoResultado'))
const PrivacyNotice = lazy(() => import('./pages/legal/PrivacyNotice'))
const TermsOfUse = lazy(() => import('./pages/legal/TermsOfUse'))
const DeleteAccount = lazy(() => import('./pages/legal/DeleteAccount'))

// Páginas públicas: siempre claras, como la landing. Dentro de la app, el tema elegido.
const RUTAS_PUBLICAS = ['/', '/login', '/registro', '/forgot-password', '/reset-password', '/privacidad', '/terminos', '/eliminar-cuenta', '/pago/resultado']

function AppBootFallback() {
  // En el prerender (Node) no hay window: ahí solo se arman páginas públicas, que son claras.
  const claro = typeof window === 'undefined'
    || RUTAS_PUBLICAS.includes(window.location.pathname)
    || getPreferredTheme() === 'light'
  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'grid',
        placeItems: 'center',
        padding: 24,
        background: claro ? '#F3F6F5' : '#06182C',
      }}
    >
      <div style={{ textAlign: 'center' }}>
        <div
          style={{
            width: 36,
            height: 36,
            borderRadius: '50%',
            border: `3px solid ${claro ? '#DDE5E2' : 'rgba(255,255,255,0.16)'}`,
            borderTopColor: claro ? '#007480' : '#5FD3B5',
            margin: '0 auto 10px',
            animation: 'app-loader-spin 0.8s linear infinite',
          }}
        />
        <p style={{ color: claro ? '#4A5B6E' : 'rgba(255,255,255,0.70)', fontSize: 14 }}>Cargando Aura...</p>
      </div>
    </div>
  )
}

// Rutas sin el router: el navegador usa BrowserRouter (App) y el prerender del
// build (entry-server.jsx) usa StaticRouter con este mismo árbol, para que el
// HTML estático y el de React coincidan al hidratar.
export function AppRoutes() {
  return (
    <AuthProvider>
      <Suspense fallback={<AppBootFallback />}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/registro" element={<Registro />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/privacidad" element={<PrivacyNotice />} />
          <Route path="/terminos" element={<TermsOfUse />} />
          <Route path="/eliminar-cuenta" element={<DeleteAccount />} />
          <Route element={<AppLayout />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/ingresos" element={<LoQueGanas />} />
            <Route path="/cuentas-personas" element={<CuentasPersonas />} />
            <Route path="/lo-que-me-deben" element={<Navigate to="/cuentas-personas?tab=me_deben" replace />} />
            <Route path="/ingresos-puntuales" element={<Navigate to="/ingresos?tab=puntuales" replace />} />
            <Route path="/gastos" element={<LoQueGastas />} />
            <Route path="/gastos-corrientes" element={<Navigate to="/gastos?tab=fijos" replace />} />
            <Route path="/gastos-no-corrientes" element={<Navigate to="/gastos?tab=puntuales" replace />} />
            <Route path="/diferidos" element={<Diferidos />} />
            <Route path="/simulador" element={<Simulador />} />
            <Route path="/presupuesto" element={<Presupuesto />} />
            <Route path="/importar" element={<Importar />} />
            <Route path="/perfil" element={<Perfil />} />
            <Route path="/planes" element={<Planes />} />
          </Route>
          <Route element={<SuperAdminLayout />}>
            <Route path="/superadmin" element={<SuperAdmin />} />
          </Route>
          <Route path="/pago/resultado" element={<PagoResultado />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </AuthProvider>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  )
}
