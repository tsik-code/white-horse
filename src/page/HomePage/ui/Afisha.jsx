import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { apiRequest } from '../../../api/client.js'
import { formatDateTime, formatDuration } from '../../../shared/format.js'

const PAGE_SIZE = 4
const emptyFilters = { genre: '', ageRating: '', date: '' }

const plural = (count, forms) => {
  const mod10 = count % 10
  const mod100 = count % 100
  if (mod10 === 1 && mod100 !== 11) return forms[0]
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return forms[1]
  return forms[2]
}

export default function Afisha() {
  const [filters, setFilters] = useState(emptyFilters)
  const [page, setPage] = useState(1)
  const [reloadKey, setReloadKey] = useState(0)
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    setLoading(true)

    const params = new URLSearchParams()
    if (filters.genre) params.set('genre', filters.genre)
    if (filters.ageRating) params.set('ageRating', filters.ageRating)
    if (filters.date) params.set('date', filters.date)
    params.set('page', String(page))
    params.set('pageSize', String(PAGE_SIZE))

    apiRequest(`/events?${params.toString()}`)
      .then((result) => {
        if (cancelled) return
        setData(result)
        setError('')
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
  }, [filters, page, reloadKey])

  const updateFilter = (field) => (event) => {
    const { value } = event.target
    setFilters((prev) => ({ ...prev, [field]: value }))
    setPage(1)
  }

  const resetFilters = () => {
    setFilters(emptyFilters)
    setPage(1)
  }

  const hasFilters = Boolean(filters.genre || filters.ageRating || filters.date)
  const items = data?.items ?? []
  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1
  const ageRatings = [...(data?.ageRatings ?? [])].sort(
    (a, b) => parseInt(a, 10) - parseInt(b, 10),
  )

  return (
    <section className="section afisha" id="afisha">
      <div className="container">
        <div className="section__head">
          <h2 className="section__title">Афиша</h2>
          <p className="section__note">
            Выберите мероприятие — покажем сеансы, схему зала и свободные места.
          </p>
        </div>

        <div className="afisha__filters">
          <label className="afisha__filter">
            <span className="afisha__filter-label">Жанр</span>
            <select value={filters.genre} onChange={updateFilter('genre')}>
              <option value="">Все жанры</option>
              {data?.genres?.map((genre) => (
                <option key={genre} value={genre}>
                  {genre}
                </option>
              ))}
            </select>
          </label>

          <label className="afisha__filter">
            <span className="afisha__filter-label">Возраст</span>
            <select value={filters.ageRating} onChange={updateFilter('ageRating')}>
              <option value="">Любой возраст</option>
              {ageRatings.map((rating) => (
                <option key={rating} value={rating}>
                  {rating}
                </option>
              ))}
            </select>
          </label>

          <label className="afisha__filter">
            <span className="afisha__filter-label">Дата сеанса</span>
            <input type="date" value={filters.date} onChange={updateFilter('date')} />
          </label>

          {hasFilters && (
            <button type="button" className="afisha__reset" onClick={resetFilters}>
              Сбросить фильтры
            </button>
          )}
        </div>

        {error && (
          <div className="afisha__error" role="alert">
            <p>{error}</p>
            <button
              type="button"
              className="btn btn--ghost"
              onClick={() => setReloadKey((key) => key + 1)}
            >
              Повторить
            </button>
          </div>
        )}

        {loading && !data && !error && <p className="afisha__status">Загружаем афишу…</p>}

        {data && items.length === 0 && !error && (
          <div className="afisha__empty">
            <p>По выбранным фильтрам ничего не нашлось. Попробуйте изменить условия.</p>
            {hasFilters && (
              <button type="button" className="btn btn--ghost" onClick={resetFilters}>
                Сбросить фильтры
              </button>
            )}
          </div>
        )}

        {items.length > 0 && (
          <ul className={loading ? 'afisha__list afisha__list--loading' : 'afisha__list'}>
            {items.map((event) => (
              <li className="afisha__card" key={event.id}>
                <div
                  className="afisha__poster"
                  style={
                    event.posterUrl ? { backgroundImage: `url(${event.posterUrl})` } : undefined
                  }
                >
                  {!event.posterUrl && (
                    <span className="afisha__poster-genre">{event.genre}</span>
                  )}
                  <span className="afisha__age">{event.ageRating}</span>
                </div>

                <div className="afisha__body">
                  <h3 className="afisha__title">{event.title}</h3>
                  <p className="afisha__meta">
                    {event.genre} · {formatDuration(event.durationMinutes)}
                  </p>
                  <p className="afisha__next">
                    {event.nextSessionAt
                      ? `Ближайший сеанс: ${formatDateTime(event.nextSessionAt)}`
                      : 'Сеансы скоро появятся'}
                  </p>
                  <p className="afisha__desc">{event.description}</p>
                  <div className="afisha__card-footer">
                    <span className="afisha__sessions">
                      {event.sessionsCount}{' '}
                      {plural(event.sessionsCount, ['сеанс', 'сеанса', 'сеансов'])}
                    </span>
                    <Link to={`/events/${event.id}`} className="link-more">
                      Подробнее
                      <span aria-hidden="true">→</span>
                    </Link>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}

        {data && totalPages > 1 && (
          <div className="afisha__pagination">
            <button
              type="button"
              className="afisha__page-btn"
              disabled={page <= 1}
              onClick={() => setPage((prev) => Math.max(1, prev - 1))}
            >
              ← Назад
            </button>
            <span className="afisha__page-info">
              Страница {data.page} из {totalPages}
            </span>
            <button
              type="button"
              className="afisha__page-btn"
              disabled={page >= totalPages}
              onClick={() => setPage((prev) => Math.min(totalPages, prev + 1))}
            >
              Вперёд →
            </button>
          </div>
        )}
      </div>
    </section>
  )
}
