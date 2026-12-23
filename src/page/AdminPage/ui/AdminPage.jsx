import { useCallback, useState } from 'react'
import Header from '../../../widgets/header/ui/Header.jsx'
import { apiRequest } from '../../../api/client.js'
import EventsAdmin from './EventsAdmin.jsx'
import BookingsAdmin from './BookingsAdmin.jsx'
import './AdminPage.css'

const TOKEN_KEY = 'wh_admin_token'

export default function AdminPage() {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY) || '')
  const [form, setForm] = useState({ login: '', password: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [tab, setTab] = useState('events')

  const handleUnauthorized = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY)
    setToken('')
    setTab('events')
    setError('Сессия администратора истекла — войдите снова.')
  }, [])

  const handleLogin = async (event) => {
    event.preventDefault()
    setBusy(true)
    setError('')

    try {
      const result = await apiRequest('/admin/login', {
        method: 'POST',
        body: { login: form.login.trim(), password: form.password },
      })
      localStorage.setItem(TOKEN_KEY, result.token)
      setToken(result.token)
      setForm({ login: '', password: '' })
    } catch (err) {
      setError(err.status === 401 ? 'Неверный логин или пароль.' : err.message)
    } finally {
      setBusy(false)
    }
  }

  const handleLogout = () => {
    localStorage.removeItem(TOKEN_KEY)
    setToken('')
    setTab('events')
  }

  if (!token) {
    return (
      <>
        <Header />
        <main className="admin-page">
          <div className="admin-login">
            <p className="admin-eyebrow">админ-панель</p>
            <h1 className="admin-title">Вход для администратора</h1>
            <form className="admin-form admin-login__form" onSubmit={handleLogin} noValidate>
              <label className="admin-field">
                <span>Логин</span>
                <input
                  type="text"
                  value={form.login}
                  onChange={(event) => setForm((prev) => ({ ...prev, login: event.target.value }))}
                  autoComplete="username"
                />
              </label>
              <label className="admin-field">
                <span>Пароль</span>
                <input
                  type="password"
                  value={form.password}
                  onChange={(event) =>
                    setForm((prev) => ({ ...prev, password: event.target.value }))
                  }
                  autoComplete="current-password"
                />
              </label>
              {error && (
                <p className="admin-alert admin-alert--error" role="alert">
                  {error}
                </p>
              )}
              <button type="submit" className="admin-btn" disabled={busy}>
                {busy ? 'Проверяем…' : 'Войти'}
              </button>
            </form>
          </div>
        </main>
      </>
    )
  }

  return (
    <>
      <Header />
      <main className="admin-page">
        <div className="admin-container">
          <div className="admin-head">
            <div>
              <p className="admin-eyebrow">админ-панель</p>
              <h1 className="admin-title">Управление афишей и бронями</h1>
            </div>
            <button type="button" className="admin-btn admin-btn--ghost" onClick={handleLogout}>
              Выйти
            </button>
          </div>

          <div className="admin-tabs" role="tablist" aria-label="Разделы админ-панели">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'events'}
              className={tab === 'events' ? 'admin-tab admin-tab--active' : 'admin-tab'}
              onClick={() => setTab('events')}
            >
              Мероприятия и сеансы
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'bookings'}
              className={tab === 'bookings' ? 'admin-tab admin-tab--active' : 'admin-tab'}
              onClick={() => setTab('bookings')}
            >
              Бронирования
            </button>
          </div>

          {tab === 'events' ? (
            <EventsAdmin token={token} onUnauthorized={handleUnauthorized} />
          ) : (
            <BookingsAdmin token={token} onUnauthorized={handleUnauthorized} />
          )}
        </div>
      </main>
    </>
  )
}
