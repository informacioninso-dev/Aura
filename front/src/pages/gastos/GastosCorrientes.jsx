import { useEffect, useState } from 'react'
import { Plus, Pencil, Trash2, GitBranch, Receipt } from 'lucide-react'

import { getApiErrorMessage } from '../../api/errors'
import api from '../../api/client'
import { useAuth } from '../../context/useAuth'
import FeedbackAlert from '../../components/ui/FeedbackAlert'
import ListControls from '../../components/ui/ListControls'
import ListPager from '../../components/ui/ListPager'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import DateQuickActions from '../../components/ui/DateQuickActions'
import Modal from '../../components/ui/Modal'
import MonthNavigator from '../../components/ui/MonthNavigator'
import { useCategorias } from '../../hooks/useCategorias'
import { DATE_INPUT_MAX, DATE_INPUT_MIN } from '../../utils/dateBounds'
import { startOfMonth } from '../../utils/months'
import { formatAmount } from '../../utils/formatters'
import { FRECUENCIAS } from '../../utils/frecuencias'
import '../../components/ui/app.css'

const FRECUENCIA_STORAGE_KEY = 'gastos_corrientes_last_frecuencia'
const CATEGORIA_STORAGE_KEY = 'gastos_corrientes_last_categoria'
const FUTURE_EXPENSE_MESSAGE = '¿Es un gasto que todavía no empieza? Pruébalo primero en el Simulador y desde ahí lo agregas a tus gastos.'

// Copys por tipo: un gasto variable se repite igual que un fijo, pero su monto
// es un estimado que se reemplaza con lo que el usuario realmente paga.
const COPY_POR_TIPO = {
  fijo: {
    titulo: 'Gastos fijos',
    vacioTexto: 'Todavía no tienes gastos fijos',
    vacioSub: 'Agrega lo que pagas igual cada mes: arriendo, internet, gym.',
    icono: '🏠',
    placeholder: 'Ej: Arriendo, Netflix, gym...',
    labelMonto: 'Monto',
    ayudaMonto: '',
  },
  variable: {
    titulo: 'Gastos variables',
    vacioTexto: 'Todavía no tienes gastos variables',
    vacioSub: 'Agrega lo que pagas cada mes pero cambia: luz, agua, comida.',
    icono: '💡',
    placeholder: 'Ej: Luz, agua, súper, gasolina...',
    labelMonto: 'Monto estimado',
    ayudaMonto: 'Lo iremos ajustando con lo que realmente pagues cada mes.',
  },
}

function currentPeriod() {
  const now = new Date()
  return { anio: now.getFullYear(), mes: now.getMonth() + 1 }
}

function getTodayDate() {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

// Ultimo dia del mes ANTERIOR al de la fecha dada. Al versionar cerramos la
// version vieja aqui, para que el mes en que arranca la nueva version cuente
// solo la nueva (un gasto mensual cuenta el mes completo, sin prorrateo por
// dia; si compartieran mes se contaria doble).
function endOfMonthBefore(dateStr) {
  const d = new Date(dateStr + 'T00:00:00')
  const prev = new Date(d.getFullYear(), d.getMonth(), 0)
  const y = prev.getFullYear()
  const m = String(prev.getMonth() + 1).padStart(2, '0')
  const day = String(prev.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function buildEmptyForm(tipoMonto = 'fijo') {
  const savedFreq = typeof window !== 'undefined' ? window.localStorage.getItem(FRECUENCIA_STORAGE_KEY) : null
  const savedCategoria = typeof window !== 'undefined' ? window.localStorage.getItem(CATEGORIA_STORAGE_KEY) : null
  return {
    descripcion: '',
    categoria: savedCategoria || 'otro',
    monto: '',
    tipo_monto: tipoMonto,
    frecuencia: FRECUENCIAS.includes(savedFreq) ? savedFreq : 'mensual',
    fecha_inicio: getTodayDate(),
    fecha_fin: '',
    activo: true,
  }
}

export default function GastosCorrientes({ embedded = false, tipoMonto = 'fijo', autoNew = false }) {
  const { user } = useAuth()
  const { categorias } = useCategorias()
  const maxExpenseDate = getTodayDate()
  const copy = COPY_POR_TIPO[tipoMonto] || COPY_POR_TIPO.fijo
  const esVariable = tipoMonto === 'variable'

  // — lista y paginacion —
  const [items, setItems] = useState([])
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [sortField, setSortField] = useState('fecha_inicio')
  const [sortDir, setSortDir] = useState('desc')
  const [totalItems, setTotalItems] = useState(0)
  const [total, setTotal] = useState(0)

  // — navegador de mes: muestra los gastos activos en el mes elegido —
  const [selectedMonth, setSelectedMonth] = useState(() => startOfMonth(new Date()))
  const anio = selectedMonth.getFullYear()
  const mes = selectedMonth.getMonth() + 1

  // — modal crear/editar —
  const [modal, setModal] = useState(false)
  const [form, setForm] = useState(buildEmptyForm(tipoMonto))
  const [editId, setEditId] = useState(null)
  const [showAdvanced, setShowAdvanced] = useState(false)
  const [loading, setLoading] = useState(false)
  const [converting, setConverting] = useState(false)

  // — eliminar —
  const [deletingId, setDeletingId] = useState(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState(null)

  // — seleccion masiva —
  const [selectedIds, setSelectedIds] = useState(new Set())
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false)
  const [bulkDeleting, setBulkDeleting] = useState(false)

  // — versionado —
  const [versioningItem, setVersioningItem] = useState(null)
  const [versionForm, setVersionForm] = useState({ descripcion: '', categoria: 'otro', monto: '', frecuencia: 'mensual', nuevaFecha: '' })
  const [versionLoading, setVersionLoading] = useState(false)
  const [confirmConvert, setConfirmConvert] = useState(false)

  // — catalogo de sugerencias para el "Agregar" —
  const [catalogo, setCatalogo] = useState([])

  // — monto real del mes (solo gastos variables) —
  const [realItem, setRealItem] = useState(null)
  const [realForm, setRealForm] = useState({ ...currentPeriod(), monto_real: '' })
  const [realLoading, setRealLoading] = useState(false)
  const [realHistory, setRealHistory] = useState([])

  const [feedback, setFeedback] = useState({ type: '', message: '' })

  useEffect(() => {
    const timer = setTimeout(() => { void fetchItems() }, 250)
    return () => clearTimeout(timer)
  }, [tipoMonto, page, pageSize, query, sortField, sortDir, anio, mes])
  useEffect(() => {
    api.get('/finanzas/catalogo/')
      .then(({ data }) => setCatalogo(data[`gasto_${tipoMonto}`] || []))
      .catch(() => {})
  }, [tipoMonto])

  function clampExpenseDate(value) {
    if (!value) return value
    return value > maxExpenseDate ? maxExpenseDate : value
  }

  function setStartDate(value) {
    const nextValue = clampExpenseDate(value)
    setForm((prev) => ({
      ...prev,
      fecha_inicio: nextValue,
      fecha_fin: prev.fecha_fin && prev.fecha_fin < nextValue ? '' : prev.fecha_fin,
    }))
  }

  function setVersionStartDate(value) {
    const nextValue = clampExpenseDate(value)
    setVersionForm((prev) => ({ ...prev, nuevaFecha: nextValue }))
  }

  async function fetchItems() {
    try {
      const { data } = await api.get('/finanzas/gastos-corrientes/', {
        params: {
          tipo_monto: tipoMonto,
          anio,
          mes,
          page,
          page_size: pageSize,
          search: query.trim() || undefined,
          ordering: `${sortDir === 'desc' ? '-' : ''}${sortField}`,
        },
      })
      setItems(data.results || [])
      setTotalItems(data.count || 0)
      setTotal(Number(data.summary?.monthly_total || 0))
    } catch (err) {
      setFeedback({ type: 'error', message: getApiErrorMessage(err, 'No pudimos cargar los gastos. Intenta de nuevo.') })
    }
  }

  // — crear / editar —
  function openNew() {
    setForm(buildEmptyForm(tipoMonto))
    setEditId(null)
    setShowAdvanced(false)
    setModal(true)
  }

  useEffect(() => {
    if (autoNew) openNew()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoNew])

  function openEdit(item) {
    setForm({
      descripcion: item.descripcion,
      categoria: item.categoria,
      monto: item.monto,
      tipo_monto: item.tipo_monto || tipoMonto,
      frecuencia: item.frecuencia,
      fecha_inicio: item.fecha_inicio,
      fecha_fin: item.fecha_fin || '',
      activo: item.activo,
    })
    setEditId(item.id)
    setShowAdvanced(true)
    setModal(true)
  }

  // — monto real del mes (gastos variables) —
  async function openReal(item) {
    setRealItem(item)
    setRealForm({ ...currentPeriod(), monto_real: '' })
    setRealHistory([])
    try {
      const { data } = await api.get(`/finanzas/gastos-corrientes/${item.id}/ejecuciones/`)
      setRealHistory(data)
    } catch {
      // El historial es informativo: si falla igual se puede cargar el monto.
    }
  }

  async function handleSubmitReal(e) {
    e.preventDefault()
    if (realLoading || !realItem) return
    setRealLoading(true)
    setFeedback({ type: '', message: '' })
    try {
      await api.post(`/finanzas/gastos-corrientes/${realItem.id}/ejecuciones/`, {
        anio: Number(realForm.anio),
        mes: Number(realForm.mes),
        monto_real: realForm.monto_real,
      })
      setRealItem(null)
      await fetchItems()
      setFeedback({ type: 'success', message: 'Monto real guardado. Tu proyección ya lo tiene en cuenta.' })
    } catch (err) {
      setFeedback({ type: 'error', message: getApiErrorMessage(err, 'No pudimos guardar el monto real. Intenta de nuevo.') })
    } finally {
      setRealLoading(false)
    }
  }

  async function handleConvertTipoMonto() {
    if (!editId || converting) return
    const destino = esVariable ? 'convertir_a_fijo' : 'convertir_a_variable'
    setConverting(true)
    setFeedback({ type: '', message: '' })
    try {
      await api.post(`/finanzas/gastos-corrientes/${editId}/${destino}/`, {})
      setModal(false)
      await fetchItems()
      setFeedback({
        type: 'success',
        message: esVariable ? 'Listo. Ahora lo verás en Gastos fijos.' : 'Listo. Ahora lo verás en Gastos variables.',
      })
    } catch (err) {
      setFeedback({ type: 'error', message: getApiErrorMessage(err, 'No pudimos cambiar el tipo de gasto. Intenta de nuevo.') })
    } finally {
      setConverting(false)
    }
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (loading) return
    if (form.fecha_inicio > maxExpenseDate) {
      setFeedback({ type: 'error', message: FUTURE_EXPENSE_MESSAGE })
      return
    }
    setLoading(true)
    setFeedback({ type: '', message: '' })
    try {
      const payload = { ...form, fecha_fin: form.fecha_fin || null }
      if (editId) await api.put(`/finanzas/gastos-corrientes/${editId}/`, payload)
      else await api.post('/finanzas/gastos-corrientes/', payload)
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(FRECUENCIA_STORAGE_KEY, payload.frecuencia)
        window.localStorage.setItem(CATEGORIA_STORAGE_KEY, payload.categoria)
      }
      setModal(false)
      await fetchItems()
      setFeedback({ type: 'success', message: editId ? 'Cambios guardados.' : 'Gasto guardado.' })
    } catch (err) {
      setFeedback({ type: 'error', message: getApiErrorMessage(err, 'No pudimos guardar el gasto. Intenta de nuevo.') })
    } finally {
      setLoading(false)
    }
  }

  // — eliminar —
  function openDeleteConfirm(id) {
    if (deletingId) return
    setConfirmDeleteId(id)
  }

  async function handleDelete() {
    const id = confirmDeleteId
    if (!id || deletingId) return
    setConfirmDeleteId(null)
    setDeletingId(id)
    setFeedback({ type: '', message: '' })
    try {
      await api.delete(`/finanzas/gastos-corrientes/${id}/`)
      await fetchItems()
      setFeedback({ type: 'success', message: 'Gasto eliminado.' })
    } catch (err) {
      setFeedback({ type: 'error', message: getApiErrorMessage(err, 'No pudimos eliminar el gasto. Intenta de nuevo.') })
    } finally {
      setDeletingId(null)
    }
  }

  // — versionado —
  function openVersion(item) {
    setVersioningItem(item)
    setVersionForm({
      descripcion: item.descripcion,
      categoria: item.categoria,
      monto: item.monto,
      frecuencia: item.frecuencia,
      nuevaFecha: getTodayDate(),
    })
  }

  async function handleVersion(e) {
    e.preventDefault()
    if (versionLoading) return
    if (versionForm.nuevaFecha > maxExpenseDate) {
      setFeedback({ type: 'error', message: FUTURE_EXPENSE_MESSAGE })
      return
    }
    setVersionLoading(true)
    setFeedback({ type: '', message: '' })
    try {
      await api.patch(`/finanzas/gastos-corrientes/${versioningItem.id}/`, { fecha_fin: endOfMonthBefore(versionForm.nuevaFecha) })
      await api.post('/finanzas/gastos-corrientes/', {
        descripcion: versionForm.descripcion,
        categoria: versionForm.categoria,
        monto: versionForm.monto,
        frecuencia: versionForm.frecuencia,
        fecha_inicio: versionForm.nuevaFecha,
        fecha_fin: null,
        activo: versioningItem.activo,
      })
      setVersioningItem(null)
      await fetchItems()
      setFeedback({ type: 'success', message: 'Nueva versión creada. El historial anterior se conserva.' })
    } catch (err) {
      setFeedback({ type: 'error', message: getApiErrorMessage(err, 'No pudimos crear la nueva versión. Intenta de nuevo.') })
    } finally {
      setVersionLoading(false)
    }
  }

  async function handleConvertToPuntual() {
    if (!editId || converting) return
    setConverting(true)
    setConfirmConvert(false)
    setFeedback({ type: '', message: '' })
    try {
      await api.post(`/finanzas/gastos-corrientes/${editId}/convertir_a_puntual/`, {
        descripcion: form.descripcion,
        categoria: form.categoria,
        monto: form.monto,
        fecha: form.fecha_inicio,
      })
      setModal(false)
      await fetchItems()
      setFeedback({ type: 'success', message: 'Listo. Ahora lo verás en Gastos puntuales.' })
    } catch (err) {
      setFeedback({ type: 'error', message: getApiErrorMessage(err, 'No pudimos convertir el gasto a puntual. Intenta de nuevo.') })
    } finally {
      setConverting(false)
    }
  }

  // — computos derivados —
  const pageCount = Math.max(1, Math.ceil(totalItems / pageSize))
  const safePage = Math.min(page, pageCount)
  const paginatedItems = items
  // — seleccion masiva (necesita paginatedItems) —
  const bulkDeleteMax = user?.feature_access?.bulk_delete_max ?? 10
  const allPageSelected = paginatedItems.length > 0 && paginatedItems.every((i) => selectedIds.has(i.id))

  function toggleSelectAll() {
    if (allPageSelected) {
      setSelectedIds((prev) => { const next = new Set(prev); paginatedItems.forEach((i) => next.delete(i.id)); return next })
    } else {
      setSelectedIds((prev) => {
        const next = new Set(prev)
        let count = next.size
        for (const i of paginatedItems) {
          if (next.has(i.id)) continue
          if (count >= bulkDeleteMax) break
          next.add(i.id)
          count++
        }
        return next
      })
      if (paginatedItems.filter((i) => !selectedIds.has(i.id)).length + selectedIds.size > bulkDeleteMax) {
        setFeedback({ type: 'error', message: `Tu plan permite seleccionar hasta ${bulkDeleteMax} registros a la vez.` })
      }
    }
  }

  function toggleSelect(id) {
    setSelectedIds((prev) => {
      if (prev.has(id)) { const next = new Set(prev); next.delete(id); return next }
      if (prev.size >= bulkDeleteMax) {
        setFeedback({ type: 'error', message: `Tu plan permite seleccionar hasta ${bulkDeleteMax} registros a la vez.` })
        return prev
      }
      const next = new Set(prev); next.add(id); return next
    })
  }

  async function handleBulkDelete() {
    setBulkDeleting(true)
    setConfirmBulkDelete(false)
    setFeedback({ type: '', message: '' })
    const ids = [...selectedIds]
    let errors = 0
    for (const id of ids) {
      try { await api.delete(`/finanzas/gastos-corrientes/${id}/`) } catch { errors++ }
    }
    setSelectedIds(new Set())
    await fetchItems()
    setBulkDeleting(false)
    if (errors === 0) setFeedback({ type: 'success', message: `${ids.length} gasto${ids.length !== 1 ? 's' : ''} eliminado${ids.length !== 1 ? 's' : ''}.` })
    else setFeedback({ type: 'error', message: `Eliminamos ${ids.length - errors} de ${ids.length}. Algunos no se pudieron borrar; intenta de nuevo.` })
  }

  return (
    <div>
      {embedded ? (
        <div className="finance-panel-header">
          <div>
            <h2 className="finance-panel-kicker">{copy.titulo}</h2>
            <p className="finance-panel-kpi">
              {esVariable ? 'Estimado al mes:' : 'Total al mes:'}&nbsp;
              <span style={{ color: 'var(--app-danger)', fontWeight: 700 }}>
                ${formatAmount(total)}
              </span>
            </p>
          </div>
          <button className="btn-add page-primary-action" onClick={openNew}><Plus size={16} /> Agregar</button>
        </div>
      ) : (
        <div className="page-header page-header-actions">
          <div className="page-header-main">
            <h1 className="page-title">{copy.titulo}</h1>
            <p className="page-subtitle">
              {esVariable ? 'Estimado al mes:' : 'Total al mes:'}&nbsp;
              <span style={{ color: 'var(--app-danger)', fontWeight: 700 }}>
                ${formatAmount(total)}
              </span>
            </p>
          </div>
          <button className="btn-add page-primary-action" onClick={openNew}><Plus size={16} /> Agregar</button>
        </div>
      )}

      <div className="gastos-month-nav-row">
        <MonthNavigator
          value={selectedMonth}
          onChange={(nextMonth) => {
            setSelectedMonth(nextMonth)
            setPage(1)
            setSelectedIds(new Set())
          }}
        />
      </div>

      <FeedbackAlert type={feedback.type || 'error'} message={feedback.message} />

      <div className="card" style={{ padding: 0 }}>
        {items.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">{copy.icono}</div>
            <p className="empty-text">{copy.vacioTexto}</p>
            <p className="empty-sub">{copy.vacioSub}</p>
          </div>
        ) : (
          <>
            <ListControls
              query={query}
              onQueryChange={(value) => { setQuery(value); setPage(1); setSelectedIds(new Set()) }}
              placeholder="Buscar por descripción o categoría..."
              page={safePage}
              pageCount={pageCount}
              onPrevPage={() => setPage((p) => Math.max(1, p - 1))}
              onNextPage={() => setPage((p) => Math.min(pageCount, p + 1))}
              pageSize={pageSize}
              onPageSizeChange={(n) => { setPageSize(n); setPage(1) }}
              totalItems={totalItems}
              filteredItems={totalItems}
              showPagination={false}
              sortField={sortField}
              sortDir={sortDir}
              onSortChange={(f, d) => { setSortField(f); setSortDir(d); setPage(1) }}
              sortOptions={[
                { value: 'descripcion', label: 'Nombre' },
                { value: 'monto', label: 'Valor' },
                { value: 'categoria', label: 'Categoría' },
                { value: 'fecha_inicio', label: 'Fecha' },
              ]}
            />

            {selectedIds.size > 0 && (
              <div className="table-bulk-bar">
                <span className="table-bulk-info">{selectedIds.size} seleccionado{selectedIds.size !== 1 ? 's' : ''}</span>
                <div className="table-bulk-actions">
                  <button className="btn-modal-danger table-bulk-danger" disabled={bulkDeleting} onClick={() => setConfirmBulkDelete(true)}>
                    {bulkDeleting ? 'Eliminando...' : 'Eliminar seleccionados'}
                  </button>
                  <button className="btn-modal-cancel table-bulk-cancel" onClick={() => setSelectedIds(new Set())}>
                    Cancelar
                  </button>
                </div>
              </div>
            )}

            <div className="table-wrap" style={{ border: 'none', borderRadius: 20 }}>
              <table className="table">
                <thead>
                  <tr>
                    <th style={{ width: 36, paddingRight: 0 }}>
                      <input type="checkbox" checked={allPageSelected} onChange={toggleSelectAll} style={{ cursor: 'pointer', accentColor: 'var(--app-accent)' }} />
                    </th>
                    {['Nombre', 'Categoría', esVariable ? 'Estimado' : 'Monto', 'Frecuencia', 'Desde', 'Hasta', 'Estado', ''].map((h) => <th key={h}>{h}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {paginatedItems.map((item) => (
                    <tr key={item.id}>
                      <td style={{ width: 36, paddingRight: 0 }}>
                        <input type="checkbox" checked={selectedIds.has(item.id)} onChange={() => toggleSelect(item.id)} style={{ cursor: 'pointer', accentColor: 'var(--app-accent)' }} />
                      </td>
                      <td style={{ fontWeight: 600 }}>
                        {item.descripcion}
                        {item.version_info && (
                          <span className="gasto-version-chip" title={`Versión ${item.version_info.numero} de ${item.version_info.total}`}>
                            v{item.version_info.numero}
                          </span>
                        )}
                      </td>
                      <td><span className="badge badge-gray" style={{ textTransform: 'capitalize' }}>{item.categoria}</span></td>
                      <td className="table-amount negative">${formatAmount(parseFloat(item.monto))}</td>
                      <td><span className="badge badge-gray" style={{ textTransform: 'capitalize' }}>{item.frecuencia}</span></td>
                      <td>{item.fecha_inicio}</td>
                      <td>{item.fecha_fin || '-'}</td>
                      <td><span className={item.activo ? 'badge badge-green' : 'badge badge-gray'}>{item.activo ? 'Activo' : 'Inactivo'}</span></td>
                      <td className="table-actions-cell">
                        <div className="table-actions-row">
                          {esVariable && (
                            <button className="btn-icon" title="Registrar lo que pagaste" style={{ color: '#4ADE80' }} onClick={() => openReal(item)}><Receipt size={15} /></button>
                          )}
                          <button className="btn-icon edit" title="Editar" onClick={() => openEdit(item)}><Pencil size={15} /></button>
                          <button className="btn-icon" title="Nueva versión" style={{ color: '#FBBF24' }} onClick={() => openVersion(item)}><GitBranch size={15} /></button>
                          <button className="btn-icon danger" title="Eliminar" disabled={deletingId === item.id} onClick={() => openDeleteConfirm(item.id)}><Trash2 size={15} /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <ListPager
              page={safePage}
              pageCount={pageCount}
              onPrevPage={() => setPage((p) => Math.max(1, p - 1))}
              onNextPage={() => setPage((p) => Math.min(pageCount, p + 1))}
              pageSize={pageSize}
              onPageSizeChange={(n) => { setPageSize(n); setPage(1) }}
              totalItems={totalItems}
              filteredItems={totalItems}
            />
          </>
        )}
      </div>

      {/* Modal crear / editar */}
      <Modal open={modal} onClose={() => setModal(false)} title={editId ? 'Editar gasto' : '+ Nuevo gasto'}>
        <form onSubmit={handleSubmit}>
          {!editId && (
            <p style={{ marginTop: -8, marginBottom: 14, fontSize: 12, color: 'rgba(var(--app-ink-rgb),0.45)' }}>
              Registro rápido: nombre, categoría y monto.
            </p>
          )}
          {!editId && catalogo.length > 0 && (
            <div className="form-modal-group">
              <label className="form-modal-label">Sugerencias</label>
              <div className="catalogo-grid">
                {catalogo.map((item) => (
                  <button
                    key={item.clave}
                    type="button"
                    className={`catalogo-chip ${form.descripcion === item.label ? 'is-active' : ''}`}
                    onClick={() => setForm((prev) => ({ ...prev, descripcion: item.label, categoria: item.categoria }))}
                  >
                    <span className="catalogo-emoji">{item.emoji}</span>
                    <span>{item.label}</span>
                  </button>
                ))}
              </div>
              <p style={{ marginTop: 6, fontSize: 12, color: 'rgba(var(--app-ink-rgb),0.4)' }}>
                Elige uno o escribe el tuyo abajo.
              </p>
            </div>
          )}

          <div className="form-modal-group">
            <label className="form-modal-label">¿En qué se te va?</label>
            <input className="form-modal-input" required placeholder={copy.placeholder} value={form.descripcion} onChange={(e) => setForm({ ...form, descripcion: e.target.value })} />
          </div>

          <div className="form-modal-row">
            <div className="form-modal-group">
              <label className="form-modal-label">Categoría</label>
              <select className="form-modal-select" value={form.categoria} onChange={(e) => setForm({ ...form, categoria: e.target.value })}>
                {categorias.length > 0
                  ? categorias.map((c) => <option key={c.nombre} value={c.nombre}>{c.icono} {c.nombre}</option>)
                  : <option value="otro">otro</option>}
              </select>
            </div>
            <div className="form-modal-group">
              <label className="form-modal-label">{copy.labelMonto}</label>
              <input className="form-modal-input" type="number" required min="0" step="0.01" placeholder="0" value={form.monto} onChange={(e) => setForm({ ...form, monto: e.target.value })} />
              {copy.ayudaMonto && (
                <p style={{ marginTop: 6, fontSize: 12, color: 'rgba(var(--app-ink-rgb),0.45)', lineHeight: 1.45 }}>
                  {copy.ayudaMonto}
                </p>
              )}
            </div>
          </div>

          <div className="form-modal-group">
            <label className="form-modal-label">Desde <span style={{ color: 'rgba(var(--app-ink-rgb),0.45)', fontSize: 11 }}>— cuenta desde esta fecha en adelante</span></label>
            <div className="date-input-wrap">
              <input className="form-modal-input" type="date" required min={DATE_INPUT_MIN} max={maxExpenseDate} value={form.fecha_inicio} onChange={(e) => setStartDate(e.target.value)} />
            </div>
            <DateQuickActions value={form.fecha_inicio} onChange={setStartDate} disabled={loading} />
            <p style={{ marginTop: 8, fontSize: 12, color: 'rgba(var(--app-ink-rgb),0.45)', lineHeight: 1.45 }}>
              Si este gasto empieza más adelante, pruébalo primero en el Simulador.
            </p>
          </div>

          {!editId && (
            <button type="button" className="btn-modal-cancel" onClick={() => setShowAdvanced((v) => !v)} style={{ width: '100%', marginBottom: 14 }}>
              {showAdvanced ? 'Ocultar opciones' : 'Ver más opciones'}
            </button>
          )}

          {(editId || showAdvanced) && (
            <>
              <div className="form-modal-group">
                <label className="form-modal-label">Frecuencia</label>
                <select className="form-modal-select" value={form.frecuencia} onChange={(e) => setForm({ ...form, frecuencia: e.target.value })}>
                  {FRECUENCIAS.map((f) => <option key={f} value={f}>{f}</option>)}
                </select>
              </div>

              <div className="form-modal-group">
                <label className="form-modal-label">Hasta <span>(opcional)</span></label>
                <div className="date-input-wrap">
                  <input className="form-modal-input" type="date" min={form.fecha_inicio || DATE_INPUT_MIN} max={DATE_INPUT_MAX} value={form.fecha_fin} onChange={(e) => setForm({ ...form, fecha_fin: e.target.value })} />
                </div>
                <DateQuickActions value={form.fecha_fin} onChange={(value) => setForm({ ...form, fecha_fin: value })} allowClear disabled={loading} />
              </div>

              <label className="form-modal-check">
                <input type="checkbox" checked={form.activo} onChange={(e) => setForm({ ...form, activo: e.target.checked })} />
                <span>Gasto activo</span>
              </label>
            </>
          )}

          {editId && (
            <div className="form-modal-convert-block">
              <div className="form-modal-convert-copy">
                <span className="form-modal-convert-title">Cambiar tipo de movimiento</span>
                <span className="form-modal-convert-text">
                  {esVariable
                    ? 'Si en realidad pagas siempre lo mismo, pásalo a fijo (se borran los montos reales que registraste).'
                    : 'Si el monto cambia cada mes, pásalo a variable; si fue una sola vez, pásalo a puntual.'}
                </span>
              </div>
              <div className="form-modal-convert-actions">
                <button
                  type="button"
                  className="btn-modal-convert"
                  onClick={handleConvertTipoMonto}
                  disabled={loading || converting}
                >
                  {converting ? 'Convirtiendo...' : esVariable ? 'Pasar a fijo' : 'Pasar a variable'}
                </button>
                <button
                  type="button"
                  className="btn-modal-convert"
                  onClick={() => setConfirmConvert(true)}
                  disabled={loading || converting}
                >
                  Pasar a puntual
                </button>
              </div>
            </div>
          )}

          <div className="form-modal-actions">
            <button type="button" className="btn-modal-cancel" onClick={() => setModal(false)}>Cancelar</button>
            <button type="submit" className="btn-modal-save" disabled={loading}>
              {loading ? 'Guardando...' : editId ? 'Guardar cambios' : 'Agregar gasto'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal versionar */}
      <Modal open={versioningItem !== null} onClose={() => setVersioningItem(null)} title="Nueva versión">
        {versioningItem && (
          <form onSubmit={handleVersion}>
            <p style={{ marginTop: -8, marginBottom: 16, fontSize: 13, color: 'rgba(var(--app-ink-rgb),0.5)', lineHeight: 1.5 }}>
              La versión nueva cuenta desde el mes que elijas; la anterior se cierra al fin del mes previo, para que ese mes no se cuente dos veces. El historial queda guardado.
            </p>

            <div style={{ marginBottom: 16, padding: '10px 14px', background: 'rgba(var(--app-ink-rgb),0.04)', borderRadius: 10, fontSize: 13, color: 'rgba(var(--app-ink-rgb),0.45)' }}>
              <span style={{ fontWeight: 600, color: 'rgba(var(--app-ink-rgb),0.7)' }}>Actual: </span>
              {versioningItem.descripcion} — ${formatAmount(parseFloat(versioningItem.monto))} {versioningItem.frecuencia}
            </div>

            <div className="form-modal-group">
              <label className="form-modal-label">Nombre</label>
              <input className="form-modal-input" required value={versionForm.descripcion} onChange={(e) => setVersionForm({ ...versionForm, descripcion: e.target.value })} />
            </div>

            <div className="form-modal-row">
              <div className="form-modal-group">
                <label className="form-modal-label">Categoría</label>
                <select className="form-modal-select" value={versionForm.categoria} onChange={(e) => setVersionForm({ ...versionForm, categoria: e.target.value })}>
                  {categorias.length > 0
                    ? categorias.map((c) => <option key={c.nombre} value={c.nombre}>{c.icono} {c.nombre}</option>)
                    : <option value="otro">otro</option>}
                </select>
              </div>
              <div className="form-modal-group">
                <label className="form-modal-label">Nuevo monto</label>
                <input className="form-modal-input" type="number" required min="0" step="0.01" value={versionForm.monto} onChange={(e) => setVersionForm({ ...versionForm, monto: e.target.value })} />
              </div>
            </div>

            <div className="form-modal-row">
              <div className="form-modal-group">
                <label className="form-modal-label">Frecuencia</label>
                <select className="form-modal-select" value={versionForm.frecuencia} onChange={(e) => setVersionForm({ ...versionForm, frecuencia: e.target.value })}>
                  {FRECUENCIAS.map((f) => <option key={f} value={f}>{f}</option>)}
                </select>
              </div>
              <div className="form-modal-group">
                <label className="form-modal-label">Aplica desde</label>
                <div className="date-input-wrap">
                  <input className="form-modal-input" type="date" required min={DATE_INPUT_MIN} max={maxExpenseDate} value={versionForm.nuevaFecha} onChange={(e) => setVersionStartDate(e.target.value)} />
                </div>
                <DateQuickActions value={versionForm.nuevaFecha} onChange={setVersionStartDate} disabled={versionLoading} />
                <p style={{ marginTop: 8, fontSize: 12, color: 'rgba(var(--app-ink-rgb),0.45)', lineHeight: 1.45 }}>
                  Si el nuevo gasto arranca en el futuro, pruébalo primero en el Simulador en vez de versionarlo aquí.
                </p>
              </div>
            </div>

            <div className="form-modal-actions">
              <button type="button" className="btn-modal-cancel" onClick={() => setVersioningItem(null)}>Cancelar</button>
              <button type="submit" className="btn-modal-save" disabled={versionLoading}>
                {versionLoading ? 'Guardando...' : 'Crear nueva versión'}
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Modal monto real del mes (gastos variables) */}
      <Modal open={realItem !== null} onClose={() => setRealItem(null)} title="¿Cuánto pagaste?">
        {realItem && (
          <form onSubmit={handleSubmitReal}>
            <p style={{ marginTop: -8, marginBottom: 16, fontSize: 13, color: 'rgba(var(--app-ink-rgb),0.5)', lineHeight: 1.5 }}>
              Registra lo que realmente pagaste de <strong>{realItem.descripcion}</strong>. Con esto tu proyección
              deja de usar el estimado de ${formatAmount(parseFloat(realItem.monto))}.
            </p>

            <div className="form-modal-row">
              <div className="form-modal-group">
                <label className="form-modal-label">Mes</label>
                <select className="form-modal-select" value={realForm.mes} onChange={(e) => setRealForm({ ...realForm, mes: e.target.value })}>
                  {['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre']
                    .map((nombre, index) => <option key={nombre} value={index + 1}>{nombre}</option>)}
                </select>
              </div>
              <div className="form-modal-group">
                <label className="form-modal-label">Año</label>
                <input className="form-modal-input" type="number" required value={realForm.anio} onChange={(e) => setRealForm({ ...realForm, anio: e.target.value })} />
              </div>
            </div>

            <div className="form-modal-group">
              <label className="form-modal-label">Monto real</label>
              <input className="form-modal-input" type="number" required min="0" step="0.01" placeholder="0" autoFocus value={realForm.monto_real} onChange={(e) => setRealForm({ ...realForm, monto_real: e.target.value })} />
            </div>

            {realHistory.length > 0 && (
              <div style={{ marginBottom: 16, padding: '10px 14px', background: 'rgba(var(--app-ink-rgb),0.04)', borderRadius: 10, fontSize: 13, color: 'rgba(var(--app-ink-rgb),0.45)' }}>
                <span style={{ fontWeight: 600, color: 'rgba(var(--app-ink-rgb),0.7)' }}>Ya registrado: </span>
                {realHistory.slice(0, 4).map((e) => `${e.mes}/${e.anio}: $${formatAmount(parseFloat(e.monto_real))}`).join(' · ')}
              </div>
            )}

            <div className="form-modal-actions">
              <button type="button" className="btn-modal-cancel" onClick={() => setRealItem(null)}>Cancelar</button>
              <button type="submit" className="btn-modal-save" disabled={realLoading}>
                {realLoading ? 'Guardando...' : 'Guardar monto real'}
              </button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmDialog
        open={confirmConvert}
        title="Pasar a gasto puntual"
        message={`Se creará un gasto puntual con la fecha ${form.fecha_inicio || 'actual'} y este gasto fijo se eliminará. Luego podrás ajustarlo si hace falta.`}
        confirmText="Convertir"
        cancelText="Cancelar"
        loading={converting}
        onConfirm={handleConvertToPuntual}
        onClose={() => setConfirmConvert(false)}
      />

      <ConfirmDialog
        open={confirmDeleteId !== null}
        title="Eliminar gasto"
        message="Este gasto se eliminará de tus cálculos y de tu historial."
        confirmText="Eliminar"
        cancelText="Cancelar"
        loading={deletingId !== null}
        onConfirm={handleDelete}
        onClose={() => setConfirmDeleteId(null)}
      />

      <ConfirmDialog
        open={confirmBulkDelete}
        title="Eliminar seleccionados"
        message={`Se eliminarán ${selectedIds.size} gasto${selectedIds.size !== 1 ? 's' : ''}. Esta acción no se puede deshacer.`}
        confirmText="Eliminar todos"
        cancelText="Cancelar"
        loading={bulkDeleting}
        onConfirm={handleBulkDelete}
        onClose={() => setConfirmBulkDelete(false)}
      />
    </div>
  )
}
