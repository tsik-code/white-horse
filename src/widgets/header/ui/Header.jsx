import { NavLink } from 'react-router'
import './Header.css'

const links = [
  { to: '/', label: 'Главная', end: true },
  { to: '/about', label: 'О нас' },
  { to: '/geo', label: 'Как добраться' },
  { to: '/contacts', label: 'Контакты' },
]

export default function Header() {
  return (
    <header className="site-header">
      <div className="container site-header__inner">
        <NavLink to="/" className="site-header__brand" aria-label="Белая лошадь — на главную">
          <span className="site-header__brand-name">Белая лошадь</span>
          <span className="site-header__brand-tag">арт-бар</span>
        </NavLink>

        <nav className="site-header__nav" aria-label="Основная навигация">
          {links.map(({ to, label, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                isActive ? 'site-header__link site-header__link--active' : 'site-header__link'
              }
            >
              {label}
            </NavLink>
          ))}
        </nav>

      </div>
    </header>
  )
}
