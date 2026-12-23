import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router'
import Header from '../../../widgets/header/ui/Header.jsx'
import { apiRequest } from '../../../api/client.js'
import { formatDateTime, formatDuration, formatPrice } from '../../../shared/format.js'
import {
  HALL_HEIGHT,
  HALL_WIDTH,
  SEAT_SIZE,
  categoryColors,
  categoryOrder,
  tableGeometry,
  walls,
  zoneGeometry,
} from '../model/layout.js'
import './SessionPage.css'

const MIN_ZOOM = 0.5
const MAX_ZOOM = 1.4
const ZOOM_STEP = 0.1
const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]+$/

export default function SessionPage() {
  const { sessionId } = useParams()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [selectedCodes, setSelectedCodes] = useState([])
  const [activeCategory, setActiveCategory] = useState(null)
  const [zoom, setZoom] = useState(1)
  const [notice, setNotice] = useState('')
  const [form, setForm] = useState({ name: '', email: '', phone: '' })
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [confirmation, setConfirmation] = useState(null)

  const viewportRef = useRef(null)
  const userZoomedRef = useRef(false)

  const loadSession = useCallback(async () => {
    try {
      const result = await apiRequest(`/sessions/${sessionId}`)
      setData(result)
      setLoadError('')
    } catch (err) {
      setLoadError(err.message)
    } finally {
      setLoading(false)
    }
  }, [sessionId])

  useEffect(() => {
    userZoomedRef.current = false
    setLoading(true)
    setData(null)
    setConfirmation(null)
    setSelectedCodes([])
    setActiveCategory(null)
    setSubmitError('')
    setNotice('')
    loadSession()
  }, [loadSession])

  useEffect(() => {
    const viewport = viewportRef.current
    if (!viewport || !data) return undefined

    const fitToWidth = () => {
      if (userZoomedRef.current) return
      const available = viewport.clientWidth - 24
      const nextZoom = Math.min(1, Math.max(MIN_ZOOM, available / HALL_WIDTH))
      setZoom(Math.round(nextZoom * 100) / 100)
    }

    fitToWidth()
    const observer = new ResizeObserver(fitToWidth)
    observer.observe(viewport)
    return () => observer.disconnect()
  }, [data])

  const seatByCode = useMemo(() => {
    const map = new Map()
    data?.seats?.forEach((seat) => map.set(seat.code, seat))
    return map
  }, [data])

  const maxSeats = data?.maxSeatsPerBooking ?? 5

  const selectedSeats = useMemo(
    () => selectedCodes.map((code) => seatByCode.get(code)).filter(Boolean),
    [selectedCodes, seatByCode],
  )

  const total = selectedSeats.reduce((sum, seat) => sum + seat.price, 0)

  const legend = useMemo(() => {
    if (!data) return []

    const prices = new Map()
    data.seats.forEach((seat) => {
      if (!prices.has(seat.category)) prices.set(seat.category, seat.price)
    })

    return [...prices.entries()]
      .map(([category, price]) => ({
        category,
        price,
        color: categoryColors[category] ?? '#8a8f98',
      }))
      .sort((a, b) => categoryOrder.indexOf(a.category) - categoryOrder.indexOf(b.category))
  }, [data])

  const toggleSeat = (code) => {
    const seat = seatByCode.get(code)
    if (!seat || seat.status !== 'free') return

    if (selectedCodes.includes(code)) {
      setSelectedCodes(selectedCodes.filter((item) => item !== code))
      setNotice('')
      return
    }

    if (selectedCodes.length >= maxSeats) {
      setNotice(`В одном бронировании можно выбрать не больше ${maxSeats} мест.`)
      return
    }

    setNotice('')
    setSubmitError('')
    setSelectedCodes([...selectedCodes, code])
  }

  const changeZoom = (delta) => {
    userZoomedRef.current = true
    setZoom((prev) =>
      Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Math.round((prev + delta) * 10) / 10)),
    )
  }

  const updateField = (field) => (event) => {
    const { value } = event.target
    setForm((prev) => ({ ...prev, [field]: value }))
    setErrors((prev) => ({ ...prev, [field]: undefined }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (submitting) return

    const nextErrors = {}

    if (form.name.trim().length < 2) {
      nextErrors.name = 'Укажите имя — так мы поймём, кого ждать.'
    }
    if (!EMAIL_PATTERN.test(form.email.trim())) {
      nextErrors.email = 'Укажите корректный email.'
    }
    if (form.phone.replace(/\D/g, '').length < 10) {
      nextErrors.phone = 'Укажите телефон: не меньше 10 цифр.'
    }
    if (selectedSeats.length === 0) {
      nextErrors.seats = 'Выберите хотя бы одно место на карте.'
    }

    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    setSubmitting(true)
    setSubmitError('')

    try {
      const booking = await apiRequest('/bookings', {
        method: 'POST',
        body: {
          sessionId: data.session.id,
          seatCodes: selectedSeats.map((seat) => seat.code),
          name: form.name.trim(),
          email: form.email.trim(),
          phone: form.phone.trim(),
        },
      })

      setConfirmation(booking)
      setSelectedCodes([])
      setForm({ name: '', email: '', phone: '' })
      setErrors({})
      setNotice('')
      await loadSession()
    } catch (err) {
      if (err.status === 409) {
        const conflicts = err.data?.conflictingSeatCodes ?? []
        setSelectedCodes((prev) => prev.filter((code) => !conflicts.includes(code)))
        setSubmitError('Часть мест уже заняли. Схема зала обновлена — выберите другие места.')
        await loadSession()
      } else if (err.status === 400 && err.data?.errors) {
        setErrors((prev) => ({ ...prev, ...err.data.errors }))
        setSubmitError(err.data.message || 'Проверьте данные брони.')
      } else {
        setSubmitError(err.message || 'Не удалось оформить бронь. Попробуйте ещё раз.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  if (loading && !data) {
    return (
      <>
        <Header />
        <main className="booking">
          <p className="session-status">Загружаем схему зала…</p>
        </main>
      </>
    )
  }

  if (loadError && !data) {
    return (
      <>
        <Header />
        <main className="booking">
          <div className="session-error" role="alert">
            <p>{loadError}</p>
            <button
              type="button"
              className="btn btn--ghost"
              onClick={() => {
                setLoading(true)
                loadSession()
              }}
            >
              Повторить
            </button>
          </div>
        </main>
      </>
    )
  }

  if (!data) return null

  const { session } = data
  const freeCountByCategory = (category) =>
    data.seats.filter((seat) => seat.category === category && seat.status === 'free').length

  return (
    <>
      <Header />
      <main className="booking">
        <div className="booking__inner">
          <div className="booking-head">
            <div className="booking-head__title-row">
              <Link
                to={`/events/${session.event.id}`}
                className="booking-head__back"
                aria-label="К мероприятию"
              >
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="M15 5l-7 7 7 7" />
                </svg>
              </Link>
              <h1 className="booking-head__title">{session.event.title}</h1>
            </div>

            <div className="booking-head__meta">
              <span className="booking-head__meta-item">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                  <rect x="3" y="5" width="18" height="16" rx="2" />
                  <path d="M3 10h18M8 3v4M16 3v4" />
                </svg>
                {formatDateTime(session.startsAt)}
              </span>
              <span className="booking-head__meta-item">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                  <path d="M12 21s7-5.4 7-11a7 7 0 1 0-14 0c0 5.6 7 11 7 11Z" />
                  <circle cx="12" cy="10" r="2.5" />
                </svg>
                {session.venue.name}, {session.venue.address}
              </span>
              <span className="booking-head__meta-item">
                {session.event.genre} · {session.event.ageRating} ·{' '}
                {formatDuration(session.event.durationMinutes)}
              </span>
            </div>

            <div className="booking-legend" role="group" aria-label="Цены мест">
              {legend.map((item) => {
                const isActive = activeCategory === item.category

                return (
                  <button
                    key={item.category}
                    type="button"
                    className={
                      isActive
                        ? 'booking-legend__chip booking-legend__chip--active'
                        : 'booking-legend__chip'
                    }
                    aria-pressed={isActive}
                    title={`Свободно мест: ${freeCountByCategory(item.category)}`}
                    onClick={() =>
                      setActiveCategory((prev) => (prev === item.category ? null : item.category))
                    }
                  >
                    <span
                      className="booking-legend__dot"
                      style={{ background: item.color }}
                      aria-hidden="true"
                    />
                    {formatPrice(item.price)}
                  </button>
                )
              })}
            </div>

            <p className="booking-head__hint">
              Яркие места свободны, бледные — заняты. Нажмите на место за столом или на зону
              (Танцпол, Meet&Greet, Backstage), чтобы выбрать её. Цвет в легенде фильтрует карту.
            </p>
          </div>

          <div className="booking-layout">
            <div className="hall-frame">
              <div className="hall-viewport" ref={viewportRef}>
                <div
                  className="hall-scale"
                  style={{ width: HALL_WIDTH * zoom, height: HALL_HEIGHT * zoom }}
                >
                  <div
                    className="hall"
                    style={{
                      width: HALL_WIDTH,
                      height: HALL_HEIGHT,
                      transform: `scale(${zoom})`,
                    }}
                  >
                    {walls.map((wall, index) => (
                      <span
                        key={index}
                        className="hall-wall"
                        style={{
                          left: wall.left,
                          top: wall.top,
                          width: wall.width,
                          height: wall.height,
                        }}
                        aria-hidden="true"
                      />
                    ))}

                    <div className="hall-zones">
                      {zoneGeometry.map((zone) => {
                        const seat = seatByCode.get(zone.code)
                        if (!seat) return null

                        const isBooked = seat.status !== 'free'
                        const isSelected = selectedCodes.includes(zone.code)
                        const isDimmed = Boolean(activeCategory) && seat.category !== activeCategory

                        let statusLabel = 'свободно'
                        if (isBooked) statusLabel = 'занято'
                        else if (isSelected) statusLabel = 'выбрано'

                        const zoneClassName = [
                          'hall-zones__item',
                          isSelected && 'hall-zones__item--selected',
                          isDimmed && 'hall-zones__item--dimmed',
                        ]
                          .filter(Boolean)
                          .join(' ')

                        return (
                          <button
                            key={zone.code}
                            type="button"
                            className={zoneClassName}
                            disabled={isBooked}
                            aria-pressed={isSelected}
                            aria-label={`${seat.label}, ${formatPrice(seat.price)}, ${statusLabel}`}
                            onClick={() => toggleSeat(zone.code)}
                          >
                            <span className="hall-zones__name">{seat.label}</span>
                            <span
                              className="hall-zones__dot"
                              style={{ background: zone.color }}
                              aria-hidden="true"
                            />
                          </button>
                        )
                      })}
                    </div>

                    <div className="hall-stage">СЦЕНА</div>

                    {tableGeometry.map((table) => (
                      <div
                        key={table.id}
                        className="hall-table-group"
                        style={{
                          left: table.x - table.width / 2,
                          top: table.y - table.height / 2,
                          width: table.width,
                          height: table.height,
                        }}
                      >
                        <span
                          className={
                            table.vertical ? 'hall-table hall-table--vertical' : 'hall-table'
                          }
                        >
                          {table.id}
                        </span>

                        {table.coords.map(([dx, dy], index) => {
                          const code = `${table.id}-${index + 1}`
                          const seat = seatByCode.get(code)
                          if (!seat) return null

                          const isBooked = seat.status !== 'free'
                          const isSelected = selectedCodes.includes(code)
                          const isDimmed =
                            Boolean(activeCategory) && seat.category !== activeCategory
                          const color = categoryColors[seat.category] ?? '#8a8f98'

                          let statusLabel = 'свободно'
                          if (isBooked) statusLabel = 'занято'
                          else if (isSelected) statusLabel = 'выбрано'

                          const seatClassName = [
                            'hall-seat',
                            isBooked ? 'hall-seat--busy' : 'hall-seat--free',
                            isSelected && 'hall-seat--selected',
                            isDimmed && 'hall-seat--dimmed',
                          ]
                            .filter(Boolean)
                            .join(' ')

                          return (
                            <button
                              key={code}
                              type="button"
                              className={seatClassName}
                              style={{
                                left: table.width / 2 + dx - SEAT_SIZE / 2,
                                top: table.height / 2 + dy - SEAT_SIZE / 2,
                                '--seat-color': color,
                              }}
                              disabled={isBooked}
                              aria-pressed={isSelected}
                              aria-label={`${seat.label}, ${formatPrice(seat.price)}, ${statusLabel}`}
                              onClick={() => toggleSeat(code)}
                            />
                          )
                        })}
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="hall-zoom" aria-label="Масштаб карты">
                <button
                  type="button"
                  className="hall-zoom__btn"
                  aria-label="Приблизить карту"
                  onClick={() => changeZoom(ZOOM_STEP)}
                >
                  +
                </button>
                <button
                  type="button"
                  className="hall-zoom__btn"
                  aria-label="Отдалить карту"
                  onClick={() => changeZoom(-ZOOM_STEP)}
                >
                  −
                </button>
              </div>
            </div>

            <aside className="booking-panel" aria-label="Бронирование мест">
              {confirmation ? (
                <div className="booking-success" role="status">
                  <p className="booking-success__eyebrow">бронь подтверждена</p>
                  <h2 className="booking-panel__title">Спасибо, {confirmation.customer.name}!</h2>

                  <p className="booking-success__code-label">Код брони</p>
                  <p className="booking-success__code">{confirmation.code}</p>

                  <p className="booking-success__sum">{confirmation.session.event.title}</p>
                  <p className="booking-success__meta">
                    {formatDateTime(confirmation.session.startsAt)} · {confirmation.session.hallName}
                  </p>
                  <p className="booking-success__meta">
                    {confirmation.session.venue.name}, {confirmation.session.venue.address}
                  </p>

                  <ul className="booking-success__seats">
                    {confirmation.seats.map((seat) => (
                      <li key={seat.code}>
                        {seat.label} — {formatPrice(seat.price)}
                      </li>
                    ))}
                  </ul>

                  <p className="booking-success__total">
                    Итого: <strong>{formatPrice(confirmation.total)}</strong>
                  </p>

                  <p className="booking-panel__hint">
                    Сохраните код брони — назовите его на входе. Если планы изменятся, позвоните
                    администратору бара.
                  </p>

                  <div className="booking-success__actions">
                    <Link to="/#afisha" className="booking-btn booking-btn--ghost">
                      К афише
                    </Link>
                    <button
                      type="button"
                      className="booking-btn"
                      onClick={() => {
                        setConfirmation(null)
                        setSelectedCodes([])
                        setSubmitError('')
                        setErrors({})
                      }}
                    >
                      Выбрать ещё места
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <h2 className="booking-panel__title">Ваши места</h2>
                  <p className="booking-panel__count">
                    Выбрано: {selectedSeats.length} из {maxSeats}
                  </p>

                  {selectedSeats.length === 0 ? (
                    <p className="booking-panel__empty">
                      Пока ничего не выбрано. Нажмите на свободное место на карте — оно появится
                      здесь.
                    </p>
                  ) : (
                    <ul className="booking-panel__list">
                      {selectedSeats.map((seat) => (
                        <li key={seat.code} className="booking-panel__item">
                          <span
                            className="booking-panel__dot"
                            style={{
                              background: categoryColors[seat.category] ?? '#8a8f98',
                            }}
                            aria-hidden="true"
                          />
                          <span className="booking-panel__seat">{seat.label}</span>
                          <span className="booking-panel__price">{formatPrice(seat.price)}</span>
                          <button
                            type="button"
                            className="booking-panel__remove"
                            aria-label={`Убрать место: ${seat.label}`}
                            onClick={() => toggleSeat(seat.code)}
                          >
                            ×
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}

                  {notice && (
                    <p className="booking-notice" role="status">
                      {notice}
                    </p>
                  )}

                  <div className="booking-panel__total">
                    <span>Итого</span>
                    <strong>{formatPrice(total)}</strong>
                  </div>

                  <form className="booking-form" onSubmit={handleSubmit} noValidate>
                    <label className="booking-field">
                      <span className="booking-field__label">Имя</span>
                      <input
                        className={
                          errors.name
                            ? 'booking-field__input booking-field__input--error'
                            : 'booking-field__input'
                        }
                        type="text"
                        value={form.name}
                        onChange={updateField('name')}
                        placeholder="Как к вам обращаться"
                        autoComplete="name"
                        aria-invalid={Boolean(errors.name)}
                      />
                      {errors.name && <span className="booking-field__error">{errors.name}</span>}
                    </label>

                    <label className="booking-field">
                      <span className="booking-field__label">Email</span>
                      <input
                        className={
                          errors.email
                            ? 'booking-field__input booking-field__input--error'
                            : 'booking-field__input'
                        }
                        type="email"
                        value={form.email}
                        onChange={updateField('email')}
                        placeholder="name@example.com"
                        autoComplete="email"
                        aria-invalid={Boolean(errors.email)}
                      />
                      {errors.email && (
                        <span className="booking-field__error">{errors.email}</span>
                      )}
                    </label>

                    <label className="booking-field">
                      <span className="booking-field__label">Телефон</span>
                      <input
                        className={
                          errors.phone
                            ? 'booking-field__input booking-field__input--error'
                            : 'booking-field__input'
                        }
                        type="tel"
                        value={form.phone}
                        onChange={updateField('phone')}
                        placeholder="+7 900 000-00-00"
                        autoComplete="tel"
                        aria-invalid={Boolean(errors.phone)}
                      />
                      {errors.phone && (
                        <span className="booking-field__error">{errors.phone}</span>
                      )}
                    </label>

                    {errors.seats && <p className="booking-field__error">{errors.seats}</p>}

                    {submitError && (
                      <p className="booking-error" role="alert">
                        {submitError}
                      </p>
                    )}

                    <button
                      type="submit"
                      className="booking-btn"
                      disabled={selectedSeats.length === 0 || submitting}
                    >
                      {submitting
                        ? 'Отправляем…'
                        : selectedSeats.length === 0
                          ? 'Сначала выберите места'
                          : `Забронировать · ${formatPrice(total)}`}
                    </button>
                  </form>

                  <p className="booking-panel__hint">
                    Бронирование без регистрации. После отправки вы получите код брони.
                  </p>
                </>
              )}
            </aside>
          </div>
        </div>
      </main>
    </>
  )
}
