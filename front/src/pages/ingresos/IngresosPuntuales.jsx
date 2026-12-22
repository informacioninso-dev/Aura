import { useEffect, useState } from 'react'
import { Plus, Pencil, Trash2 } from 'lucide-react'

import { getApiErrorMessage } from '../../api/errors'
import api from '../../api/client'
import FeedbackAlert from '../../components/ui/FeedbackAlert'
import ListControls from '../../components/ui/ListControls'
import ListPager from '../../components/ui/ListPager'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import DateQuickActions from '../../components/ui/DateQuickActions'
import Modal from '../../components/ui/Modal'
import { useAuth } from '../../context/useAuth'
import { DATE_INPUT_MAX, DATE_INPUT_MIN } from '../../utils/dateBounds'
import { formatAmount } from '../../utils/formatters'
import '../../components/ui/app.css'

function getTodayDate() {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function buildEmptyForm() {
  return {
    descripcion: '',
    monto: '',
    fecha: getTodayDate(),
    notas: '',
    incluir_en_proyeccion: true,
  }
}

export default function IngresosPuntuales({ embedded = false }) {
  const { user } = useAuth()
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
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [sortField, setSortField] = useState('fecha')
  const [sortDir, setSortDir] = useState('desc')
  const [totalItems, setTotalItems] = useState(0)
  const [total, setTotal] = useState(0)
  const [selectedIds, setSelectedIds] = useState(new Set())
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false)
  const [bulkDeleting, setBulkDeleting] = useState(false)
  const [confirmConvert, setConfirmConvert] = useState(false)
  const canCustomizeProjection = Boolean(user?.feature_access?.advanced_projection_enabled)
  const bulkDeleteMax = user?.feature_access?.bulk_delete_max ?? 10

  useEffect(() => {
    const timer = setTimeout(() => { void fetchItems() }, 250)
    return () => clearTimeout(timer)
  }, [page, pageSize, query, sortField, sortDir])

  async function fetchItems() {
    try {
      const { data } = await api.get('/finanzas/ingresos-puntuales/', {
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
      setFeedback({ type: 'error', message: getApiErrorMessage(err, 'No pudimos cargar tus ingresos puntuales. Intenta de nuevo.') })
    }
  }

  function openNew() {
    setForm(buildEmptyForm())
    setEditId(null)
    setShowAdvanced(false)
    setModal(true)
  }

  function openEdit(item) {
    setForm({
      descripcion: item.descripcion,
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
    setLoading(true)
    setFeedback({ type: '', message: '' })
    try {
      if (editId) await api.put(`/finanzas/ingresos-puntuales/${editId}/`, form)
      else await api.post('/finanzas/ingresos-puntuales/', form)
      setModal(false)
      await fetchItems()
      setFeedback({
        type: 'success',
        message: editId ? 'Cambios guardados.' : 'Ingreso puntual guardado.',
      })
    } catch (err) {
      setFeedback({ type: 'error', message: getApiErrorMessage(err, 'No pudimos guardar el ingreso puntual. Intenta de nuevo.') })
    } finally {
      setLoading(false)
    }
  }

  function askDelete(id) {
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
      await api.delete(`/finanzas/ingresos-puntuales/${id}/`)
      await fetchItems()
      setFeedback({ type: 'success', message: 'Ingreso puntual eliminado.' })
      setSelectedIds((prev) => {
        const next = new Set(prev)
        next.delete(id)
        return next
      })
    } catch (err) {
      setFeedback({ type: 'error', message: getApiErrorMessage(err, 'No pudimos eliminar el ingreso puntual. Intenta de nuevo.') })
    } finally {
      setDeletingId(null)
    }
  }

  function toggleSelect(id) {
    setSelectedIds((prev) => {
      if (prev.has(id)) {
        const next = new Set(prev)
        next.delete(id)
        return next
      }
      if (prev.size >= bulkDeleteMax) {
        setFeedback({ type: 'error', message: `Tu plan permite seleccionar hasta ${bulkDeleteMax} registros a la vez.` })
        return prev
      }
      const next = new Set(prev)
      next.add(id)
      return next
    })
  }

  function toggleSelectAll() {
    const currentIds = paginated.map((item) => item.id)
    const allSelected = currentIds.every((id) => selectedIds.has(id))
    setSelectedIds((prev) => {
      const next = new Set(prev)
      let count = next.size
      currentIds.forEach((id) => {
        if (allSelected) {
          next.delete(id)
          return
        }
        if (next.has(id) || count >= bulkDeleteMax) return
        next.add(id)
        count += 1
      })
      return next
    })
    if (!allSelected && currentIds.filter((id) => !selectedIds.has(id)).length + selectedIds.size > bulkDeleteMax) {
      setFeedback({ type: 'error', message: `Tu plan permite seleccionar hasta ${bulkDeleteMax} registros a la vez.` })
    }
  }

  async function handleBulkDelete() {
    if (bulkDeleting) return
    setBulkDeleting(true)
    const ids = [...selectedIds]
    let errors = 0
    for (const id of ids) {
      try { await api.delete(`/finanzas/ingresos-puntuales/${id}/`) } catch { errors++ }
    }
    setSelectedIds(new Set())
    await fetchItems()
    setBulkDeleting(false)
    if (errors === 0) setFeedback({ type: 'success', message: `${ids.length} ingreso${ids.length !== 1 ? 's' : ''} eliminado${ids.length !== 1 ? 's' : ''}.` })
    else setFeedback({ type: 'error', message: `Eliminamos ${ids.length - errors} de ${ids.length}. Algunos no se pudieron borrar; intenta de nuevo.` })
  }

  async function handleConvertToFijo() {
    if (!editId || converting) return
    setConverting(true)
    setConfirmConvert(false)
    setFeedback({ type: '', message: '' })
    try {
      await api.post(`/finanzas/ingresos-puntuales/${editId}/convertir_a_fijo/`, {
        descripcion: form.descripcion,
        monto: form.monto,
        fecha_inicio: form.fecha,
      })
      setModal(false)
      await fetchItems()
      setFeedback({ type: 'success', message: 'Listo. Ahora lo verás en Ingresos fijos.' })
    } catch (err) {
      setFeedback({ type: 'error', message: getApiErrorMessage(err, 'No pudimos pasarlo a fijo. Intenta de nuevo.') })
    } finally {
      setConverting(false)
    }
  }

  const pageCount = Math.max(1, Math.ceil(totalItems / pageSize))
  const safePage = Math.min(page, pageCount)
  const paginated = items
  const pageAllSelected = paginated.length > 0 && paginated.every((item) => selectedIds.has(item.id))
  const projectionStatusLabel = (item) => (item.incluir_en_proyeccion === false ? 'Fuera de proyección' : 'En proyección')

  return (
    <div>
      {embedded ? (
        <div className="finance-panel-header">
          <div>
            <h2 className="finance-panel-kicker">Ingresos puntuales</h2>
            <p className="finance-panel-kpi">
              Total registrado:&nbsp;
              <span style={{ color: 'var(--app-green)', fontWeight: 700 }}>
                ${formatAmount(total)}
              </span>
            </p>
          </div>
          <button className="btn-add page-primary-action" onClick={openNew}><Plus size={16} /> Agregar</button>
        </div>
      ) : (
        <div className="page-header page-header-actions">
          <div className="page-header-main">
            <h1 className="page-title">Ingresos puntuales</h1>
            <p className="page-subtitle">
              Total registrado:&nbsp;
              <span style={{ color: 'var(--app-green)', fontWeight: 700 }}>
                ${formatAmount(total)}
              </span>
            </p>
          </div>
          <button className="btn-add page-primary-action" onClick={openNew}><Plus size={16} /> Agregar</button>
        </div>
      )}

      <FeedbackAlert type={feedback.type || 'error'} message={feedback.message} />

      <div className="card" style={{ padding: 0 }}>
        {items.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">$</div>
            <p className="empty-text">Todavía no tienes ingresos puntuales</p>
            <p className="empty-sub">Agrega bonos, ventas o cualquier plata extra que llegue una sola vez.</p>
          </div>
        ) : (
          <>
            <ListControls
              query={query}
              onQueryChange={(value) => { setQuery(value); setPage(1); setSelectedIds(new Set()) }}
              placeholder="Buscar por descripción, fecha o nota..."
              page={safePage}
              pageCount={pageCount}
              onPrevPage={() => setPage((p) => Math.max(1, p - 1))}
              onNextPage={() => setPage((p) => Math.min(pageCount, p + 1))}
              pageSize={pageSize}
              onPageSizeChange={(size) => { setPageSize(size); setPage(1); setSelectedIds(new Set()) }}
              totalItems={totalItems}
              filteredItems={totalItems}
              showPagination={false}
              sortField={sortField}
              sortDir={sortDir}
              onSortChange={(f, d) => { setSortField(f); setSortDir(d); setPage(1) }}
              sortOptions={[
                { value: 'descripcion', label: 'Nombre' },
                { value: 'monto', label: 'Valor' },
                { value: 'fecha', label: 'Fecha' },
              ]}
            />

            {selectedIds.size > 0 && (
              <div className="table-bulk-bar">
                <span className="table-bulk-info">{selectedIds.size} seleccionado{selectedIds.size !== 1 ? 's' : ''}</span>
                <div className="table-bulk-actions">
                  <button className="btn-modal-danger table-bulk-danger" type="button" onClick={() => setConfirmBulkDelete(true)}>
                    {bulkDeleting ? 'Eliminando...' : 'Eliminar seleccionados'}
                  </button>
                  <button className="btn-modal-cancel table-bulk-cancel" type="button" onClick={() => setSelectedIds(new Set())}>
                    Cancelar
                  </button>
                </div>
              </div>
            )}

            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th style={{ width: 42 }}>
                      <input type="checkbox" checked={pageAllSelected} onChange={toggleSelectAll} />
                    </th>
                    <th>Nombre</th>
                    <th>Fecha</th>
                    <th>Notas</th>
                    <th style={{ textAlign: 'right' }}>Monto</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {paginated.map((item) => (
                    <tr key={item.id}>
                      <td>
                        <input type="checkbox" checked={selectedIds.has(item.id)} onChange={() => toggleSelect(item.id)} />
                      </td>
                      <td>
                        <div className="table-title-stack">
                          <span style={{ fontWeight: 600 }}>{item.descripcion}</span>
                          {canCustomizeProjection && (
                            <span className={`table-row-badge ${item.incluir_en_proyeccion === false ? 'is-muted' : 'is-active'}`}>
                              {projectionStatusLabel(item)}
                            </span>
                          )}
                        </div>
                      </td>
                      <td>{item.fecha}</td>
                      <td style={{ color: 'rgba(var(--app-ink-rgb),0.45)', fontSize: 12 }}>{item.notas || '-'}</td>
                      <td className="table-amount positive">${formatAmount(parseFloat(item.monto))}</td>
                      <td className="table-actions-cell">
                        <button className="btn-icon" onClick={() => openEdit(item)}><Pencil size={15} /></button>
                        <button className="btn-icon danger" disabled={deletingId === item.id} onClick={() => askDelete(item.id)}>
                          <Trash2 size={15} />
                        </button>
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
              onPageSizeChange={(size) => { setPageSize(size); setPage(1); setSelectedIds(new Set()) }}
              totalItems={totalItems}
              filteredItems={totalItems}
            />
          </>
        )}
      </div>

      <Modal open={modal} onClose={() => setModal(false)} title={editId ? 'Editar ingreso' : '+ Nuevo ingreso puntual'}>
        <form onSubmit={handleSubmit}>
          {!editId && (
            <p style={{ marginTop: -8, marginBottom: 14, fontSize: 12, color: 'rgba(var(--app-ink-rgb),0.45)' }}>
              Registro rápido: nombre y monto. Lo demás es opcional.
            </p>
          )}
          <div className="form-modal-group">
            <label className="form-modal-label">¿De dónde entró?</label>
            <input className="form-modal-input" required placeholder="Ej: Bono, venta, devolución..." value={form.descripcion} onChange={(e) => setForm({ ...form, descripcion: e.target.value })} />
          </div>
          <div className="form-modal-group">
            <label className="form-modal-label">Monto</label>
            <input className="form-modal-input" type="number" required min="0" step="0.01" placeholder="0" value={form.monto} onChange={(e) => setForm({ ...form, monto: e.target.value })} />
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
              Aquí también puedes decidir si este ingreso puntual entra o no en tu proyección conservadora.
            </p>
          )}

          {(editId || showAdvanced) && (
            <>
              <div className="form-modal-group">
                <label className="form-modal-label">Fecha</label>
                <div className="date-input-wrap">
                  <input className="form-modal-input" type="date" required min={DATE_INPUT_MIN} max={DATE_INPUT_MAX} value={form.fecha} onChange={(e) => setForm({ ...form, fecha: e.target.value })} />
                </div>
                <DateQuickActions value={form.fecha} onChange={(value) => setForm({ ...form, fecha: value })} disabled={loading} />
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
                        Solo cuenta en el modo Conservadora. Déjalo activo si este ingreso podría repetirse; apágalo si fue algo único, como un bono.
                      </div>
                    </div>
                  </label>
                </div>
              )}
            </>
          )}

          {!editId && !showAdvanced && (
            <p style={{ marginTop: -4, marginBottom: 18, fontSize: 12, color: 'rgba(var(--app-ink-rgb),0.45)' }}>
              Si no cambias nada, queda con fecha de hoy.
            </p>
          )}

          {editId && (
            <div className="form-modal-convert-block">
              <div className="form-modal-convert-copy">
                <span className="form-modal-convert-title">Cambiar tipo de movimiento</span>
                <span className="form-modal-convert-text">
                  Si este ingreso puntual en realidad se repite, puedes pasarlo a fijo sin volverlo a registrar desde cero.
                </span>
              </div>
              <button
                type="button"
                className="btn-modal-convert"
                onClick={() => setConfirmConvert(true)}
                disabled={loading || converting}
              >
                {converting ? 'Convirtiendo...' : 'Pasar a fijo'}
              </button>
            </div>
          )}

          <div className="form-modal-actions">
            <button type="button" className="btn-modal-cancel" onClick={() => setModal(false)}>Cancelar</button>
            <button type="submit" className="btn-modal-save" disabled={loading}>
              {loading ? 'Guardando...' : editId ? 'Guardar cambios' : 'Agregar ingreso'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={confirmConvert}
        title="Pasar a ingreso fijo"
        message={`Se creará como ingreso fijo mensual desde ${form.fecha || 'la fecha actual'} y este ingreso puntual se eliminará. Luego podrás ajustar la frecuencia si hace falta.`}
        confirmText="Convertir"
        cancelText="Cancelar"
        loading={converting}
        onConfirm={handleConvertToFijo}
        onClose={() => setConfirmConvert(false)}
      />

      <ConfirmDialog
        open={confirmDeleteId !== null}
        title="Eliminar ingreso puntual"
        message="Este ingreso puntual se eliminará de tus cálculos y de tu historial."
        confirmText="Eliminar"
        cancelText="Cancelar"
        loading={deletingId !== null}
        onConfirm={handleDelete}
        onClose={() => setConfirmDeleteId(null)}
      />

      <ConfirmDialog
        open={confirmBulkDelete}
        title="Eliminar seleccionados"
        message={`Se eliminarán ${selectedIds.size} ingreso${selectedIds.size !== 1 ? 's' : ''}. Esta acción no se puede deshacer.`}
        confirmText="Eliminar"
        cancelText="Cancelar"
        loading={bulkDeleting}
        onConfirm={handleBulkDelete}
        onClose={() => setConfirmBulkDelete(false)}
      />
    </div>
  )
}
