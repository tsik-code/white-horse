import { Link } from 'react-router'
import { contacts } from '../model/content.js'

export default function Visit() {
  return (
    <section className="section visit" aria-labelledby="visit-title">
      <div className="container visit__inner">
        <div>
          <h2 className="section__title" id="visit-title">
            Как попасть
          </h2>
          <address className="visit__address">
            {contacts.city}, {contacts.address}
          </address>
          <p className="visit__hours">Открываемся {contacts.hours}</p>
        </div>

        <div className="visit__actions">
          <Link to="/geo" className="btn btn--ghost">
            Как добраться
          </Link>
          <Link to="/#afisha" className="btn btn--primary">
            Выбрать мероприятие
          </Link>
        </div>
      </div>
    </section>
  )
}
