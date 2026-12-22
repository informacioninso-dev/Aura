import { useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { CheckCircle2, XCircle, AlertCircle } from 'lucide-react'
import api from '../../api/client'
import { useAuth } from '../../context/useAuth'
import '../auth/auth.css'

export default function PagoResultado() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { fetchPerfil } = useAuth()
  const [estado, setEstado] = useState('loading')
  const [planNombre, setPlanNombre] = useState('')
  const confirmed = useRef(false)

  useEffect(() => {
    if (confirmed.current) return
    confirmed.current = true

    const id = searchParams.get('id')
    const clientTransactionId = searchParams.get('clientTransactionId')

    if (!id || !clientTransactionId) {
      setEstado('error')
      return
    }

    api.post('/usuarios/pago/confirmar/', { id, clientTransactionId })
      .then(({ data }) => {
        if (data.status === 'approved') {
          setPlanNombre(data.plan)
          setEstado('approved')
          fetchPerfil()
        } else if (data.status === 'cancelled') {
          setEstado('cancelled')
        } else {
          setEstado('error')
        }
      })
      .catch(() => setEstado('error'))
  }, [])

  const estados = {
    approved: {
      Icono: CheckCircle2,
      tono: 'is-ok',
      titulo: 'Pago exitoso',
      texto: <>Tu plan <strong>{planNombre}</strong> ya está activo.</>,
      boton: 'Ir a Mi dinero',
      destino: '/dashboard',
    },
    cancelled: {
      Icono: XCircle,
      tono: 'is-warn',
      titulo: 'Pago cancelado',
      texto: 'No te cobramos nada.',
      boton: 'Ver planes',
      destino: '/planes',
    },
    error: {
      Icono: AlertCircle,
      tono: 'is-error',
      titulo: 'No pudimos verificar tu pago',
      texto: 'Si ya te cobraron, escríbenos a soporte y lo revisamos.',
      boton: 'Volver a planes',
      destino: '/planes',
    },
  }
  const actual = estados[estado]

  // Misma tarjeta clara que el ingreso y el registro (auth.css).
  return (
    <div className="auth-page">
      <div className="auth-box">
        <div className="auth-card pago-card">
          {estado === 'loading' || !actual ? (
            <>
              <div className="pago-spinner" aria-hidden="true" />
              <p className="pago-texto">Verificando pago...</p>
            </>
          ) : (
            <>
              <actual.Icono size={52} strokeWidth={1.6} className={`pago-icono ${actual.tono}`} aria-hidden="true" />
              <h2 className="auth-title pago-titulo">{actual.titulo}</h2>
              <p className="pago-texto">{actual.texto}</p>
              <button type="button" className="btn-submit" onClick={() => navigate(actual.destino)}>
                {actual.boton}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
