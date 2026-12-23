import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import Header from '../../../widgets/header/ui/Header.jsx'
import { apiRequest } from '../../../api/client.js'
import { formatDateTime, formatDuration } from '../../../shared/format.js'
import './EventPage.css'

export default function EventPage() {
  const { eventId } = useParams()
  const [event, setEvent] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError('')

    apiRequest(`/events/${eventId}`)
      .then((data) => {
        if (!cancelled) setEvent(data)
      })
      .catch((err) => {
        if (!cancelled) setError(err.message)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [eventId])

  return (
    <>
      <Header />
      <main className="event-page">
        <div className="container">
          <Link to="/#afisha" className="event-page__back">
            ← К афише
          </Link>

          {loading && <p className="event-page__status">Загружаем мероприятие…</p>}

          {error && !loading && (
            <div className="event-page__error" role="alert">
              <p>{error}</p>
              <Link to="/" className="btn btn--ghost">
                На главную
              </Link>
            </div>
          )}

          {event && !loading && !error && (
            <>
              <article className="event-card">
                <div
                  className="event-card__poster"
                  style={event.posterUrl ? { backgroundImage: `url(${event.posterUrl})` } : undefined}
                >
                  {!event.posterUrl && <span>{event.genre}</span>}
                  <span className="event-card__age">{event.ageRating}</span>
                </div>

                <div className="event-card__info">
                  <p className="event-card__genre">{event.genre}</p>
                  <h1 className="event-card__title">{event.title}</h1>
                  <ul className="event-card__meta">
                    <li>Продолжительность: {formatDuration(event.durationMinutes)}</li>
                    <li>Возрастной рейтинг: {event.ageRating}</li>
                    <li>
                      Площадка: {event.venue.name} · {event.venue.address}
                    </li>
                  </ul>
                  <p className="event-card__desc">{event.description}</p>
                </div>
              </article>

              <section className="event-sessions" aria-labelledby="event-sessions-title">
                <h2 className="event-sessions__title" id="event-sessions-title">
                  Сеансы
                </h2>

                {event.sessions.length === 0 ? (
                  <p className="event-sessions__empty">
                    Сеансы пока не назначены — загляните позже.
                  </p>
                ) : (
                  <ul className="event-sessions__list">
                    {event.sessions.map((session) => {
                      const soldOut = session.seatsFree <= 0

                      return (
                        <li className="event-sessions__row" key={session.id}>
                          <div className="event-sessions__when">
                            <span className="event-sessions__date">
                              {formatDateTime(session.startsAt)}
                            </span>
                            <span className="event-sessions__meta">
                              {session.hallName} · свободно {session.seatsFree} из{' '}
                              {session.seatsTotal} мест
                            </span>
                          </div>

                          {soldOut ? (
                            <span className="event-sessions__soldout">Мест нет</span>
                          ) : (
                            <Link to={`/sessions/${session.id}`} className="btn btn--primary">
                              Выбрать места
                            </Link>
                          )}
                        </li>
                      )
                    })}
                  </ul>
                )}
              </section>
            </>
          )}
        </div>
      </main>
    </>
  )
}
