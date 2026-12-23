import { Link } from 'react-router'
import { contacts } from '../model/content.js'

export default function FooterCta() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer__cta">
          <h2 className="footer__title">Столик на вечер</h2>
          <p className="footer__text">
            Выберите мероприятие в афише и место в зале — бронь займёт пару минут.
          </p>
          <a href="#afisha" className="btn btn--primary">
            Выбрать мероприятие
          </a>
        </div>

        <div className="footer__bottom">
          <span className="footer__brand">Арт-бар «Белая лошадь»</span>
          <span className="footer__meta">
            {contacts.city}, {contacts.address}
          </span>
          <Link to="/contacts" className="footer__link">
            Контакты
          </Link>
        </div>
      </div>
    </footer>
  )
}
