import { useEffect, useState } from 'react'
import { Lightbulb, Plus, Pencil, Trash2 } from 'lucide-react'

import { getApiErrorMessage } from '../../api/errors'
import api from '../../api/client'
import { useAuth } from '../../context/useAuth'
import FeedbackAlert from '../../components/ui/FeedbackAlert'
import ListControls from '../../components/ui/ListControls'
import ListPager from '../../components/ui/ListPager'
import SuggestionsPanel from '../../components/ui/SuggestionsPanel'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import DateQuickActions from '../../components/ui/DateQuickActions'
import Modal from '../../components/ui/Modal'
import { useCategorias } from '../../hooks/useCategorias'
import { DATE_INPUT_MIN } from '../../utils/dateBounds'
import { formatAmount } from '../../utils/formatters'
import '../../components/ui/app.css'

const CATEGORIA_STORAGE_KEY = 'gastos_puntuales_last_categoria'
const FUTURE_EXPENSE_MESSAGE = '¿Es un gasto que todavía no empieza? Pruébalo primero en el Simulador y desde ahí lo agregas a tus gastos.'

function getTodayDate() {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function buildEmptyForm() {
  const savedCategoria = typeof window !== 'undefined' ? window.localStorage.getItem(CATEGORIA_STORAGE_KEY) : null
  return {
    descripcion: '',
    categoria: savedCategoria || 'otro',
    monto: '',
    fecha: getTodayDate(),
    notas: '',
    incluir_en_proyeccion: true,
  }
}

export default function GastosNoCorrientes({ embedded = false, autoNew = false }) {
  const { user } = useAuth()
  const maxExpenseDate = getTodayDate()
  const [items, setItems] = useState([])
  const [modal, setModal] = useState(false)
  const [form, setForm] = useState(buildEmptyForm())
  const [editId, setEditId] = useState(null)
  const [showAdvanced, setShowAdvanced] = useState(false)
  const [loading, setLoading] = useState(false)
  const [converting, setConverting] = useState(false)
  const [deletingId, setDeletingId] = useState(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState(null)
  const [feedback, setFeedback] = useState({ type: '', message: '' })
  const [query, setQuery] = useState('')
  const [sortField, setSortField] = useState('fecha')
  const [sortDir, setSortDir] = useState('desc')
  const [totalItems, setTotalItems] = useState(0)
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [selectedIds, setSelectedIds] = useState(new Set())
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false)
  const [bulkDeleting, setBulkDeleting] = useState(false)
  const [confirmConvert, setConfirmConvert] = useState(false)
  const { categorias } = useCategorias()
  const canCustomizeProjection = Boolean(user?.feature_access?.advanced_projection_enabled)
  // Aviso al escribir un nombre que suele ser gasto variable.
  const [pareceVariable, setPareceVariable] = useState(false)
  // Sugerencias de gastos variables mal cargados como puntuales.
  const [sugerencias, setSugerencias] = useState([])
  const [sugerenciaAplicando, setSugerenciaAplicando] = useState(null)
  const [sugerenciasOcultas, setSugerenciasOcultas] = useState(new Set())

  useEffect(() => {
    const timer = setTimeout(() => { void fetchItems() }, 250)
    return () => clearTimeout(timer)
  }, [page, pageSize, query, sortField, sortDir])
  useEffect(() => { void fetchSugerencias() }, [])
  function clampExpenseDate(value) {
    if (!value) return value
    return value > maxExpenseDate ? maxExpenseDate : value
  }

  async function fetchItems() {
    try {
      const { data } = await api.get('/finanzas/gastos-no-corrientes/', {
        params: {
          page,
          page_size: pageSize,
          search: query.trim() || undefined,
          ordering: `${sortDir === 'desc' ? '-' : ''}${sortField}`,
        },
      })
      setItems(data.results || [])
      setTotalItems(data.count || 0)
      setTotal(Number(data.summary?.total || 0))
    } catch (err) {
      setFeedback({ type: 'error', message: getApiErrorMessage(err, 'No pudimos cargar los gastos puntuales. Intenta de nuevo.') })
    }
  }

  async function checkPareceVariable(descripcion, categoria) {
    if (!descripcion?.trim()) { setPareceVariable(false); return }
    try {
      const { data } = await api.get('/finanzas/gastos-no-corrientes/parece_variable/', {
        params: { descripcion, categoria },
      })
      setPareceVariable(Boolean(data.parece_variable))
    } catch {
      setPareceVariable(false)
    }
  }

  async function crearComoVariable() {
    if (loading) return
    setLoading(true)
    setFeedback({ type: '', message: '' })
    try {
      await api.post('/finanzas/gastos-corrientes/', {
        descripcion: form.descripcion,
        categoria: form.categoria,
        monto: form.monto,
        tipo_monto: 'variable',
        frecuencia: 'mensual',
        fecha_inicio: form.fecha,
        fecha_fin: null,
        activo: true,
      })
      setModal(false)
      setPareceVariable(false)
      setFeedback({ type: 'success', message: 'Creado como gasto variable. Lo verás en la pestaña Variables.' })
    } catch (err) {
      setFeedback({ type: 'error', message: getApiErrorMessage(err, 'No pudimos crear como variable. Intenta de nuevo.') })
    } finally {
      setLoading(false)
    }
  }

  async function fetchSugerencias() {
    try {
      const { data } = await api.get('/finanzas/gastos-no-corrientes/sugerencias_variables/')
      setSugerencias(data)
    } catch {
      // Las sugerencias son un extra: si fallan, la pantalla funciona igual.
    }
  }

  async function aplicarSugerencia(sugerencia) {
    if (sugerenciaAplicando) return
    setSugerenciaAplicando(sugerencia.descripcion)
    setFeedback({ type: '', message: '' })
    try {
      await api.post('/finanzas/gastos-no-corrientes/convertir_grupo_a_variable/', {
        descripcion: sugerencia.descripcion,
        categoria: sugerencia.categoria,
        destino: sugerencia.destino,
        frecuencia_sugerida: sugerencia.frecuencia_sugerida,
      })
      await Promise.all([fetchItems(), fetchSugerencias()])
      setFeedback({
        type: 'success',
        message: sugerencia.destino === 'fijo'
          ? `"${sugerencia.descripcion}" ahora es un gasto fijo ${sugerencia.frecuencia_sugerida}.`
          : `"${sugerencia.descripcion}" ahora es un gasto variable. Tu historial se conservó.`,
      })
    } catch (err) {
      setFeedback({ type: 'error', message: getApiErrorMessage(err, 'No pudimos convertir el grupo. Intenta de nuevo.') })
    } finally {
      setSugerenciaAplicando(null)
    }
  }

  function descartarSugerencia(descripcion) {
    setSugerenciasOcultas((prev) => new Set(prev).add(descripcion))
  }

  function openNew() {
    setForm(buildEmptyForm())
    setEditId(null)
    setShowAdvanced(false)
    setPareceVariable(false)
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
      fecha: item.fecha,
      notas: item.notas || '',
      incluir_en_proyeccion: item.incluir_en_proyeccion !== false,
    })
    setEditId(item.id)
    setShowAdvanced(true)
    setModal(true)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (loading) return
    if (form.fecha > maxExpenseDate) {
      setFeedback({ type: 'error', message: FUTURE_EXPENSE_MESSAGE })
      return
    }
    setLoading(true)
    setFeedback({ type: '', message: '' })
    try {
      if (editId) await api.put(`/finanzas/gastos-no-corrientes/${editId}/`, form)
      else await api.post('/finanzas/gastos-no-corrientes/', form)
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(CATEGORIA_STORAGE_KEY, form.categoria)
      }
      setModal(false)
      await fetchItems()
      setFeedback({ type: 'success', message: editId ? 'Cambios guardados.' : 'Gasto puntual guardado.' })
    } catch (err) {
      setFeedback({ type: 'error', message: getApiErrorMessage(err, 'No pudimos guardar el gasto puntual. Intenta de nuevo.') })
    } finally {
      setLoading(false)
    }
  }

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
      await api.delete(`/finanzas/gastos-no-corrientes/${id}/`)
      await fetchItems()
      setFeedback({ type: 'success', message: 'Gasto puntual eliminado.' })
    } catch (err) {
      setFeedback({ type: 'error', message: getApiErrorMessage(err, 'No pudimos eliminar el gasto puntual. Intenta de nuevo.') })
    } finally {
      setDeletingId(null)
    }
  }

  const pageCount = Math.max(1, Math.ceil(totalItems / pageSize))
  const safePage = Math.min(page, pageCount)
  const paginatedItems = items
  const projectionStatusLabel = (item) => (item.incluir_en_proyeccion === false ? 'Fuera de proyección' : 'En proyección')
  const visibleSuggestions = sugerencias.filter((sugerencia) => !sugerenciasOcultas.has(sugerencia.descripcion))
  const suggestionItems = visibleSuggestions.map((sugerencia) => ({
    summary: `Revisa ${sugerencia.descripcion}`,
    title: sugerencia.motivo,
    description: `${sugerencia.meses_detectados > 1 ? `Entre $${formatAmount(parseFloat(sugerencia.monto_minimo))} y $${formatAmount(parseFloat(sugerencia.monto_maximo))}. ` : ''}${sugerencia.destino === 'fijo' ? `Si lo pasas a gasto fijo ${sugerencia.frecuencia_sugerida}, tu proyección lo esperará en su mes.` : 'Si lo pasas a gasto variable, tu proyección lo tendrá en cuenta cada mes y tu historial se conserva.'}`,
    primaryActionLabel: sugerenciaAplicando === sugerencia.descripcion
      ? 'Convirtiendo...'
      : sugerencia.destino === 'fijo' ? 'Pasar a fijo anual' : 'Pasar a variable',
    onPrimaryAction: () => aplicarSugerencia(sugerencia),
    primaryDisabled: sugerenciaAplicando !== null,
    secondaryActionLabel: 'Ahora no',
    onSecondaryAction: () => descartarSugerencia(sugerencia.descripcion),
    secondaryDisabled: sugerenciaAplicando !== null,
  }))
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
      if (prev.has(id)) {
        const next = new Set(prev); next.delete(id); return next
      }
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
      try { await api.delete(`/finanzas/gastos-no-corrientes/${id}/`) } catch { errors++ }
    }
    setSelectedIds(new Set())
    await fetchItems()
    setBulkDeleting(false)
    if (errors === 0) setFeedback({ type: 'success', message: `${ids.length} gasto${ids.length !== 1 ? 's' : ''} eliminado${ids.length !== 1 ? 's' : ''}.` })
    else setFeedback({ type: 'error', message: `Eliminamos ${ids.length - errors} de ${ids.length}. Algunos no se pudieron borrar; intenta de nuevo.` })
  }

  async function handleConvertToRecurrente(destino) {
    if (!editId || converting) return
    const esVariable = destino === 'variable'
    setConverting(true)
    setConfirmConvert(false)
    setFeedback({ type: '', message: '' })
    try {
      await api.post(
        `/finanzas/gastos-no-corrientes/${editId}/${esVariable ? 'convertir_a_variable' : 'convertir_a_fijo'}/`,
        {
          descripcion: form.descripcion,
          categoria: form.categoria,
          monto: form.monto,
          fecha_inicio: form.fecha,
        },
      )
      setModal(false)
      await Promise.all([fetchItems(), fetchSugerencias()])
      setFeedback({
        type: 'success',
        message: esVariable
          ? 'Listo. Ahora lo verás en Gastos variables, y este monto quedó como el pago real de su mes.'
          : 'Listo. Ahora lo verás en Gastos fijos.',
      })
    } catch (err) {
      setFeedback({ type: 'error', message: getApiErrorMessage(err, 'No pudimos convertir el gasto. Intenta de nuevo.') })
    } finally {
      setConverting(false)
    }
  }

  return (
    <div>
      {embedded ? (
        <div className="finance-panel-header">
          <div>
            <h2 className="finance-panel-kicker">Gastos puntuales</h2>
            <p className="finance-panel-kpi">
              Total registrado:&nbsp;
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
            <h1 className="page-title">Gastos puntuales</h1>
            <p className="page-subtitle">
              Total registrado:&nbsp;
              <span style={{ color: 'var(--app-danger)', fontWeight: 700 }}>
                ${formatAmount(total)}
              </span>
            </p>
          </div>
          <button className="btn-add page-primary-action" onClick={openNew}><Plus size={16} /> Agregar</button>
        </div>
      )}

      <FeedbackAlert type={feedback.type || 'error'} message={feedback.message} />

      <SuggestionsPanel
        title="Sugerencias"
        tone="warning"
        items={suggestionItems}
      />

      <div className="card" style={{ padding: 0 }}>
        {items.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon"><Lightbulb size={20} /></div>
            <p className="empty-text">Todavía no tienes gastos puntuales</p>
            <p className="empty-sub">Agrega compras, salidas o imprevistos que pasan una sola vez.</p>
          </div>
        ) : (
          <>
            <ListControls
              query={query}
              onQueryChange={(value) => { setQuery(value); setPage(1); setSelectedIds(new Set()) }}
              placeholder="Buscar por descripción, categoría o nota..."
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
                { value: 'fecha', label: 'Fecha' },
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
                    {['Nombre', 'Categoría', 'Monto', 'Fecha', 'Notas', ''].map((h) => <th key={h}>{h}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {paginatedItems.map((item) => (
                    <tr key={item.id}>
                      <td style={{ width: 36, paddingRight: 0 }}>
                        <input type="checkbox" checked={selectedIds.has(item.id)} onChange={() => toggleSelect(item.id)} style={{ cursor: 'pointer', accentColor: 'var(--app-accent)' }} />
                      </td>
                      <td>
                        <div className="table-title-stack">
                          <span style={{ fontWeight: 600 }}>{item.descripcion}</span>
                          {item.parece_variable && (
                            <span className="table-row-badge is-suggestion" title="Este gasto suele cambiar de monto cada mes">
                              Suele ser variable
                            </span>
                          )}
                          {canCustomizeProjection && (
                            <span className={`table-row-badge ${item.incluir_en_proyeccion === false ? 'is-muted' : 'is-active'}`}>
                              {projectionStatusLabel(item)}
                            </span>
                          )}
                        </div>
                      </td>
                      <td><span className="badge badge-gray" style={{ textTransform: 'capitalize' }}>{item.categoria}</span></td>
                      <td className="table-amount negative">${formatAmount(parseFloat(item.monto))}</td>
                      <td>{item.fecha}</td>
                      <td style={{ color: 'rgba(var(--app-ink-rgb),0.35)', fontSize: 13 }}>{item.notas || '-'}</td>
                      <td className="table-actions-cell">
                        <div className="table-actions-row">
                          <button className="btn-icon edit" onClick={() => openEdit(item)}><Pencil size={15} /></button>
                          <button className="btn-icon danger" disabled={deletingId === item.id} onClick={() => openDeleteConfirm(item.id)}><Trash2 size={15} /></button>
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

      <Modal open={modal} onClose={() => setModal(false)} title={editId ? 'Editar gasto' : '+ Nuevo gasto puntual'}>
        <form onSubmit={handleSubmit}>
          {!editId && (
            <p style={{ marginTop: -8, marginBottom: 14, fontSize: 12, color: 'rgba(var(--app-ink-rgb),0.45)' }}>
              Registro rápido: nombre, categoría y monto. Lo demás es opcional.
            </p>
          )}
          <div className="form-modal-group">
            <label className="form-modal-label">¿En qué se te fue?</label>
            <input
              className="form-modal-input"
              required
              placeholder="Ej: Reparación auto, médico, ropa..."
              value={form.descripcion}
              onChange={(e) => setForm({ ...form, descripcion: e.target.value })}
              onBlur={(e) => checkPareceVariable(e.target.value, form.categoria)}
            />
            {pareceVariable && !editId && (
              <div className="variable-hint">
                <span className="variable-hint-text">
                  Esto suele cambiar de monto cada mes. Si lo creas como <strong>variable</strong>,
                  tu proyección lo tendrá en cuenta todos los meses.
                </span>
                <div className="variable-hint-actions">
                  <button type="button" className="btn-modal-convert" onClick={crearComoVariable} disabled={loading}>
                    Crear como variable
                  </button>
                  <button type="button" className="btn-modal-cancel" onClick={() => setPareceVariable(false)}>
                    Dejarlo puntual
                  </button>
                </div>
              </div>
            )}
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
              <label className="form-modal-label">Monto</label>
              <input className="form-modal-input" type="number" required min="0" step="0.01" placeholder="0" value={form.monto} onChange={(e) => setForm({ ...form, monto: e.target.value })} />
            </div>
          </div>

          {!editId && (
            <button
              type="button"
              className="btn-modal-cancel"
              onClick={() => setShowAdvanced((v) => !v)}
              style={{ width: '100%', marginBottom: 14 }}
            >
              {showAdvanced ? 'Ocultar opciones' : canCustomizeProjection ? 'Ver fecha, notas y proyección' : 'Ver más opciones'}
            </button>
          )}

          {!editId && !showAdvanced && canCustomizeProjection && (
            <p style={{ marginTop: -4, marginBottom: 14, fontSize: 12, color: 'rgba(var(--app-ink-rgb),0.45)' }}>
              Aquí también puedes decidir si este gasto puntual entra o no en tu proyección conservadora.
            </p>
          )}

          {(editId || showAdvanced) && (
            <>
              <div className="form-modal-group">
                <label className="form-modal-label">Fecha</label>
                <div className="date-input-wrap">
                  <input className="form-modal-input" type="date" required min={DATE_INPUT_MIN} max={maxExpenseDate} value={form.fecha} onChange={(e) => setForm({ ...form, fecha: clampExpenseDate(e.target.value) })} />
                </div>
                <DateQuickActions value={form.fecha} onChange={(value) => setForm({ ...form, fecha: clampExpenseDate(value) })} disabled={loading} />
                <p style={{ marginTop: 8, fontSize: 12, color: 'rgba(var(--app-ink-rgb),0.45)', lineHeight: 1.45 }}>
                  Si este gasto todavía no pasa, pruébalo primero en el Simulador.
                </p>
              </div>
              <div className="form-modal-group">
                <label className="form-modal-label">Notas <span>(opcional)</span></label>
                <textarea className="form-modal-input" rows={2} placeholder="Detalles adicionales..." value={form.notas} onChange={(e) => setForm({ ...form, notas: e.target.value })} style={{ resize: 'none', height: 'auto' }} />
              </div>
              {canCustomizeProjection && (
                <div className="form-modal-group" style={{ marginTop: -2 }}>
                  <label style={{ display: 'flex', alignItems: 'flex-start', gap: 10, cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={form.incluir_en_proyeccion}
                      onChange={(e) => setForm({ ...form, incluir_en_proyeccion: e.target.checked })}
                      style={{ marginTop: 3, accentColor: 'var(--app-accent)' }}
                    />
                    <div>
                      <div className="form-modal-label" style={{ marginBottom: 4 }}>Usar en mi proyección conservadora</div>
                      <div style={{ fontSize: 12, color: 'rgba(var(--app-ink-rgb),0.5)', lineHeight: 1.45 }}>
                        Solo cuenta en el modo Conservadora. Déjalo activo si este gasto podría repetirse; apágalo si fue algo único, como un viaje.
                      </div>
                    </div>
                  </label>
                </div>
              )}
            </>
          )}

          {!editId && !showAdvanced && (
            <p style={{ marginTop: -4, marginBottom: 18, fontSize: 12, color: 'rgba(var(--app-ink-rgb),0.45)' }}>
              Si no cambias nada, queda con fecha de hoy. Si es para más adelante, pruébalo primero en el Simulador.
            </p>
          )}

          {editId && (
            <div className="form-modal-convert-block">
              <div className="form-modal-convert-copy">
                <span className="form-modal-convert-title">Cambiar tipo de movimiento</span>
                <span className="form-modal-convert-text">
                  Si esto se repite todos los meses: pásalo a <strong>fijo</strong> si siempre pagas lo mismo,
                  o a <strong>variable</strong> si el monto cambia (luz, agua, súper).
                </span>
              </div>
              <div className="form-modal-convert-actions">
                <button
                  type="button"
                  className="btn-modal-convert"
                  onClick={() => setConfirmConvert(true)}
                  disabled={loading || converting}
                >
                  {converting ? 'Convirtiendo...' : 'Pasar a fijo'}
                </button>
                <button
                  type="button"
                  className="btn-modal-convert"
                  onClick={() => handleConvertToRecurrente('variable')}
                  disabled={loading || converting}
                >
                  Pasar a variable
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

      <ConfirmDialog
        open={confirmConvert}
        title="Pasar a gasto fijo"
        message={`Se creará como gasto fijo mensual desde ${form.fecha || 'la fecha actual'} y este gasto puntual se eliminará. Luego podrás ajustar la frecuencia si hace falta.`}
        confirmText="Convertir"
        cancelText="Cancelar"
        loading={converting}
        onConfirm={() => handleConvertToRecurrente('fijo')}
        onClose={() => setConfirmConvert(false)}
      />

      <ConfirmDialog
        open={confirmDeleteId !== null}
        title="Eliminar gasto puntual"
        message="Este gasto puntual se eliminará de tus cálculos y de tu historial."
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
