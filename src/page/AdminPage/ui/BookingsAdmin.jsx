import { useCallback, useEffect, useState } from 'react'
import { apiRequest } from '../../../api/client.js'
import { formatDateTime, formatPrice } from '../../../shared/format.js'

export default function BookingsAdmin({ token, onUnauthorized }) {
  const [events, setEvents] = useState([])
  const [bookings, setBookings] = useState([])
  const [filters, setFilters] = useState({ eventId: '', sessionId: '', date: '' })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [busyId, setBusyId] = useState(null)

  const loadEvents = useCallback(async () => {
    try {
      const data = await apiRequest('/admin/events', { token })
      setEvents(data)
    } catch (err) {
      if (err.status === 401) {
        onUnauthorized()
        return
      }
      setError(err.message)
    }
  }, [token, onUnauthorized])

  const loadBookings = useCallback(async () => {
    try {
      const params = new URLSearchParams()
      if (filters.eventId) params.set('eventId', filters.eventId)
      if (filters.sessionId) params.set('sessionId', filters.sessionId)
      if (filters.date) params.set('date', filters.date)
      const query = params.toString()
      const data = await apiRequest(`/admin/bookings${query ? `?${query}` : ''}`, { token })
      setBookings(data)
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
  }, [filters, token, onUnauthorized])

  useEffect(() => {
    loadEvents()
  }, [loadEvents])

  useEffect(() => {
    loadBookings()
  }, [loadBookings])

  const selectedEvent = events.find((item) => String(item.id) === filters.eventId)
  const sessionOptions = selectedEvent
    ? selectedEvent.sessions.map((session) => ({
        ...session,
        eventTitle: selectedEvent.title,
      }))
    : events.flatMap((event) =>
        event.sessions.map((session) => ({ ...session, eventTitle: event.title })),
      )

  const updateFilter = (field) => (event) => {
    const { value } = event.target
    setFilters((prev) => ({
      ...prev,
      [field]: value,
      ...(field === 'eventId' ? { sessionId: '' } : {}),
    }))
  }

  const resetFilters = () => setFilters({ eventId: '', sessionId: '', date: '' })

  const cancelBooking = async (booking) => {
    if (
      !window.confirm(
        `Отменить бронь ${booking.code}? Места освободятся и станут доступны для бронирования.`,
      )
    ) {
      return
    }

    setBusyId(booking.id)
    setMessage('')
    setError('')

    try {
      await apiRequest(`/admin/bookings/${booking.id}/cancel`, { method: 'POST', token })
      setMessage(`Бронь ${booking.code} отменена — места освобождены.`)
      await loadBookings()
    } catch (err) {
      if (err.status === 401) {
        onUnauthorized()
        return
      }
      setError(err.message)
    } finally {
      setBusyId(null)
    }
  }

  const hasFilters = Boolean(filters.eventId || filters.sessionId || filters.date)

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
          <h2 className="admin-card__title">Бронирования</h2>
          <span className="admin-muted">Найдено: {bookings.length}</span>
        </div>

        <div className="admin-filters">
          <label className="admin-field">
            <span>Мероприятие</span>
            <select value={filters.eventId} onChange={updateFilter('eventId')}>
              <option value="">Все мероприятия</option>
              {events.map((event) => (
                <option key={event.id} value={event.id}>
                  {event.title}
                </option>
              ))}
            </select>
          </label>

          <label className="admin-field">
            <span>Сеанс</span>
            <select value={filters.sessionId} onChange={updateFilter('sessionId')}>
              <option value="">Все сеансы</option>
              {sessionOptions.map((session) => (
                <option key={session.id} value={session.id}>
                  {filters.eventId
                    ? formatDateTime(session.startsAt)
                    : `${session.eventTitle} — ${formatDateTime(session.startsAt)}`}
                </option>
              ))}
            </select>
          </label>

          <label className="admin-field">
            <span>Дата сеанса</span>
            <input type="date" value={filters.date} onChange={updateFilter('date')} />
          </label>

          {hasFilters && (
            <button
              type="button"
              className="admin-btn admin-btn--ghost admin-filters__reset"
              onClick={resetFilters}
            >
              Сбросить
            </button>
          )}
        </div>

        {loading ? (
          <p className="admin-muted">Загружаем бронирования…</p>
        ) : bookings.length === 0 ? (
          <p className="admin-muted">По выбранным условиям бронирований нет.</p>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Код</th>
                  <th>Мероприятие и сеанс</th>
                  <th>Гость</th>
                  <th>Контакты</th>
                  <th>Места</th>
                  <th>Сумма</th>
                  <th>Создана</th>
                  <th>Статус</th>
                  <th aria-label="Действия" />
                </tr>
              </thead>
              <tbody>
                {bookings.map((booking) => (
                  <tr key={booking.id}>
                    <td>
                      <span className="admin-code">{booking.code}</span>
                    </td>
                    <td>
                      <span className="admin-table__strong">{booking.eventTitle}</span>
                      <span className="admin-table__sub">{formatDateTime(booking.startsAt)}</span>
                    </td>
                    <td>{booking.customerName}</td>
                    <td>
                      <span className="admin-table__sub">{booking.email}</span>
                      <span className="admin-table__sub">{booking.phone}</span>
                    </td>
                    <td>{booking.seats.map((seat) => seat.label).join(', ')}</td>
                    <td>{formatPrice(booking.total)}</td>
                    <td>{formatDateTime(booking.createdAt)}</td>
                    <td>
                      <span
                        className={
                          booking.status === 'active'
                            ? 'admin-status admin-status--active'
                            : 'admin-status admin-status--cancelled'
                        }
                      >
                        {booking.status === 'active' ? 'Активна' : 'Отменена'}
                      </span>
                    </td>
                    <td className="admin-table__actions">
                      {booking.status === 'active' && (
                        <button
                          type="button"
                          className="admin-link-btn admin-link-btn--danger"
                          disabled={busyId === booking.id}
                          onClick={() => cancelBooking(booking)}
                        >
                          {busyId === booking.id ? 'Отменяем…' : 'Отменить'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
