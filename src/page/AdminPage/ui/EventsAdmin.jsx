import { useCallback, useEffect, useState } from 'react'
import { apiRequest } from '../../../api/client.js'
import { formatDateTime } from '../../../shared/format.js'

const AGE_RATINGS = ['0+', '6+', '12+', '16+', '18+']
const GENRE_SUGGESTIONS = ['Концерт', 'Квартирник', 'Выставка', 'Джаз', 'Стендап']

const emptyForm = {
  title: '',
  description: '',
  genre: '',
  durationMinutes: 90,
  ageRating: '16+',
  posterUrl: '',
  venueId: '',
}

const toLocalInput = (iso) => (iso ? iso.slice(0, 16) : '')
const toApiDate = (value) => (value.length === 16 ? `${value}:00` : value)

export default function EventsAdmin({ token, onUnauthorized }) {
  const [events, setEvents] = useState([])
  const [venues, setVenues] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [formErrors, setFormErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [sessionEdits, setSessionEdits] = useState({})
  const [newSessionAt, setNewSessionAt] = useState('')
  const [sessionBusy, setSessionBusy] = useState(false)

  const loadAll = useCallback(async () => {
    try {
      const [eventsData, venuesData] = await Promise.all([
        apiRequest('/admin/events', { token }),
        apiRequest('/admin/venues', { token }),
      ])
      setEvents(eventsData)
      setVenues(venuesData)
      setError('')
    } catch (err) {
      if (err.status === 401) {
        onUnauthorized()
        return
      }
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [token, onUnauthorized])

  useEffect(() => {
    loadAll()
  }, [loadAll])

  const editingEvent =
    editingId && editingId !== 'new' ? events.find((item) => item.id === editingId) : null

  const openCreate = () => {
    setEditingId('new')
    setForm({ ...emptyForm, venueId: venues[0] ? String(venues[0].id) : '' })
    setFormErrors({})
    setError('')
    setMessage('')
    setNewSessionAt('')
  }

  const openEdit = (event) => {
    setEditingId(event.id)
    setForm({
      title: event.title,
      description: event.description,
      genre: event.genre,
      durationMinutes: event.durationMinutes,
      ageRating: event.ageRating,
      posterUrl: event.posterUrl ?? '',
      venueId: String(event.venueId),
    })
    setFormErrors({})
    setSessionEdits({})
    setError('')
    setMessage('')
    setNewSessionAt('')
  }

  const closeForm = () => {
    setEditingId(null)
    setForm(emptyForm)
    setFormErrors({})
    setSessionEdits({})
    setNewSessionAt('')
  }

  const updateForm = (field) => (event) => {
    const { value } = event.target
    setForm((prev) => ({ ...prev, [field]: value }))
    setFormErrors((prev) => ({ ...prev, [field]: undefined }))
  }

  const handleSave = async (event) => {
    event.preventDefault()
    setSaving(true)
    setFormErrors({})
    setError('')
    setMessage('')

    const body = {
      title: form.title.trim(),
      description: form.description.trim(),
      genre: form.genre.trim(),
      durationMinutes: Number(form.durationMinutes) || 0,
      ageRating: form.ageRating,
      posterUrl: form.posterUrl.trim() || null,
      venueId: Number(form.venueId) || null,
    }

    try {
      if (editingId === 'new') {
        const created = await apiRequest('/admin/events', { method: 'POST', body, token })
        await loadAll()
        setEditingId(created.id)
        setMessage('Мероприятие создано. Теперь можно добавить сеансы.')
      } else {
        await apiRequest(`/admin/events/${editingId}`, { method: 'PUT', body, token })
        await loadAll()
        setMessage('Изменения сохранены.')
      }
    } catch (err) {
      if (err.status === 401) {
        onUnauthorized()
        return
      }
      if (err.status === 400 && err.data?.errors) {
        setFormErrors(err.data.errors)
      }
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (event) => {
    if (!window.confirm(`Удалить мероприятие «${event.title}» вместе с сеансами и бронями?`)) {
      return
    }

    setError('')
    setMessage('')

    try {
      await apiRequest(`/admin/events/${event.id}`, { method: 'DELETE', token })
      if (editingId === event.id) closeForm()
      setMessage('Мероприятие удалено.')
      await loadAll()
    } catch (err) {
      if (err.status === 401) {
        onUnauthorized()
        return
      }
      setError(err.message)
    }
  }

  const addSession = async () => {
    if (!newSessionAt) {
      setError('Укажите дату и время нового сеанса.')
      return
    }

    setSessionBusy(true)
    setError('')
    setMessage('')

    try {
      await apiRequest(`/admin/events/${editingId}/sessions`, {
        method: 'POST',
        body: {
          startsAt: toApiDate(newSessionAt),
          hallId: venues[0]?.halls?.[0]?.id ?? null,
        },
        token,
      })
      setNewSessionAt('')
      setMessage('Сеанс добавлен.')
      await loadAll()
    } catch (err) {
      if (err.status === 401) {
        onUnauthorized()
        return
      }
      setError(err.message)
    } finally {
      setSessionBusy(false)
    }
  }

  const updateSessionDate = async (session) => {
    const value = sessionEdits[session.id] ?? toLocalInput(session.startsAt)
    if (!value) {
      setError('Укажите дату и время сеанса.')
      return
    }

    setSessionBusy(true)
    setError('')
    setMessage('')

    try {
      await apiRequest(`/admin/sessions/${session.id}`, {
        method: 'PUT',
        body: { startsAt: toApiDate(value) },
        token,
      })
      setSessionEdits((prev) => {
        const next = { ...prev }
        delete next[session.id]
        return next
      })
      setMessage('Время сеанса обновлено.')
      await loadAll()
    } catch (err) {
      if (err.status === 401) {
        onUnauthorized()
        return
      }
      setError(err.message)
    } finally {
      setSessionBusy(false)
    }
  }

  const deleteSession = async (session) => {
    if (!window.confirm('Удалить сеанс? Вместе с ним удалятся его брони.')) {
      return
    }

    setSessionBusy(true)
    setError('')
    setMessage('')

    try {
      await apiRequest(`/admin/sessions/${session.id}`, { method: 'DELETE', token })
      setMessage('Сеанс удалён.')
      await loadAll()
    } catch (err) {
      if (err.status === 401) {
        onUnauthorized()
        return
      }
      setError(err.message)
    } finally {
      setSessionBusy(false)
    }
  }

  return (
    <div className="admin-stack">
      {error && (
        <p className="admin-alert admin-alert--error" role="alert">
          {error}
        </p>
      )}
      {message && (
        <p className="admin-alert admin-alert--ok" role="status">
          {message}
        </p>
      )}

      <div className="admin-card">
        <div className="admin-card__head">
          <h2 className="admin-card__title">Мероприятия</h2>
          <button type="button" className="admin-btn" onClick={openCreate}>
            + Добавить мероприятие
          </button>
        </div>

        {loading ? (
          <p className="admin-muted">Загружаем мероприятия…</p>
        ) : events.length === 0 ? (
          <p className="admin-muted">Мероприятий пока нет — создайте первое.</p>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Название</th>
                  <th>Жанр</th>
                  <th>Возраст</th>
                  <th>Длит.</th>
                  <th>Сеансы</th>
                  <th aria-label="Действия" />
                </tr>
              </thead>
              <tbody>
                {events.map((event) => (
                  <tr key={event.id}>
                    <td>{event.id}</td>
                    <td>
                      <span className="admin-table__strong">{event.title}</span>
                      <span className="admin-table__sub">{event.venue?.name}</span>
                    </td>
                    <td>{event.genre}</td>
                    <td>{event.ageRating}</td>
                    <td>{event.durationMinutes} мин</td>
                    <td>{event.sessions.length}</td>
                    <td className="admin-table__actions">
                      <button
                        type="button"
                        className="admin-link-btn"
                        onClick={() => openEdit(event)}
                      >
                        Изменить
                      </button>
                      <button
                        type="button"
                        className="admin-link-btn admin-link-btn--danger"
                        onClick={() => handleDelete(event)}
                      >
                        Удалить
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {editingId !== null && (
        <div className="admin-card">
          <div className="admin-card__head">
            <h2 className="admin-card__title">
              {editingId === 'new' ? 'Новое мероприятие' : 'Редактирование мероприятия'}
            </h2>
            <button type="button" className="admin-link-btn" onClick={closeForm}>
              Закрыть
            </button>
          </div>

          <form className="admin-form" onSubmit={handleSave} noValidate>
            <div className="admin-form__grid">
              <label className="admin-field admin-field--wide">
                <span>Название</span>
                <input
                  type="text"
                  value={form.title}
                  onChange={updateForm('title')}
                  aria-invalid={Boolean(formErrors.title)}
                />
                {formErrors.title && <em>{formErrors.title}</em>}
              </label>

              <label className="admin-field">
                <span>Жанр</span>
                <input
                  type="text"
                  list="admin-genres"
                  value={form.genre}
                  onChange={updateForm('genre')}
                  aria-invalid={Boolean(formErrors.genre)}
                />
                <datalist id="admin-genres">
                  {GENRE_SUGGESTIONS.map((genre) => (
                    <option key={genre} value={genre} />
                  ))}
                </datalist>
                {formErrors.genre && <em>{formErrors.genre}</em>}
              </label>

              <label className="admin-field">
                <span>Длительность, мин</span>
                <input
                  type="number"
                  min="10"
                  step="5"
                  value={form.durationMinutes}
                  onChange={updateForm('durationMinutes')}
                  aria-invalid={Boolean(formErrors.durationMinutes)}
                />
                {formErrors.durationMinutes && <em>{formErrors.durationMinutes}</em>}
              </label>

              <label className="admin-field">
                <span>Возрастной рейтинг</span>
                <select value={form.ageRating} onChange={updateForm('ageRating')}>
                  {AGE_RATINGS.map((rating) => (
                    <option key={rating} value={rating}>
                      {rating}
                    </option>
                  ))}
                </select>
                {formErrors.ageRating && <em>{formErrors.ageRating}</em>}
              </label>

              <label className="admin-field">
                <span>Площадка</span>
                <select
                  value={form.venueId}
                  onChange={updateForm('venueId')}
                  aria-invalid={Boolean(formErrors.venueId)}
                >
                  {venues.map((venue) => (
                    <option key={venue.id} value={venue.id}>
                      {venue.name}
                    </option>
                  ))}
                </select>
                {formErrors.venueId && <em>{formErrors.venueId}</em>}
              </label>

              <label className="admin-field admin-field--wide">
                <span>Ссылка на постер (необязательно)</span>
                <input
                  type="url"
                  value={form.posterUrl}
                  onChange={updateForm('posterUrl')}
                  placeholder="https://…"
                />
              </label>

              <label className="admin-field admin-field--wide">
                <span>Описание</span>
                <textarea
                  rows="4"
                  value={form.description}
                  onChange={updateForm('description')}
                  aria-invalid={Boolean(formErrors.description)}
                />
                {formErrors.description && <em>{formErrors.description}</em>}
              </label>
            </div>

            <div className="admin-form__actions">
              <button type="submit" className="admin-btn" disabled={saving}>
                {saving
                  ? 'Сохраняем…'
                  : editingId === 'new'
                    ? 'Создать мероприятие'
                    : 'Сохранить изменения'}
              </button>
              <button type="button" className="admin-btn admin-btn--ghost" onClick={closeForm}>
                Отмена
              </button>
            </div>
          </form>

          {editingEvent && (
            <div className="admin-sessions">
              <h3 className="admin-sessions__title">Сеансы мероприятия</h3>

              {editingEvent.sessions.length === 0 ? (
                <p className="admin-muted">Сеансов пока нет — добавьте первый.</p>
              ) : (
                <ul className="admin-sessions__list">
                  {editingEvent.sessions.map((session) => (
                    <li key={session.id} className="admin-sessions__row">
                      <input
                        type="datetime-local"
                        className="admin-input"
                        value={sessionEdits[session.id] ?? toLocalInput(session.startsAt)}
                        onChange={(event) =>
                          setSessionEdits((prev) => ({
                            ...prev,
                            [session.id]: event.target.value,
                          }))
                        }
                        aria-label={`Время сеанса ${session.id}`}
                      />
                      <span className="admin-muted">{formatDateTime(session.startsAt)}</span>
                      <div className="admin-sessions__actions">
                        <button
                          type="button"
                          className="admin-link-btn"
                          disabled={sessionBusy}
                          onClick={() => updateSessionDate(session)}
                        >
                          Сохранить время
                        </button>
                        <button
                          type="button"
                          className="admin-link-btn admin-link-btn--danger"
                          disabled={sessionBusy}
                          onClick={() => deleteSession(session)}
                        >
                          Удалить
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}

              <div className="admin-sessions__add">
                <input
                  type="datetime-local"
                  className="admin-input"
                  value={newSessionAt}
                  onChange={(event) => setNewSessionAt(event.target.value)}
                  aria-label="Время нового сеанса"
                />
                <button
                  type="button"
                  className="admin-btn admin-btn--small"
                  disabled={sessionBusy || !newSessionAt}
                  onClick={addSession}
                >
                  + Добавить сеанс
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
