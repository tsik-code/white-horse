import { Link } from 'react-router'
import Header from '../../../widgets/header/ui/Header.jsx'
import vkIcon from '../../../assets/vk.png'

export default function ContactPage() {
  return (
    <>
      <Header />
      <main className="inner-page">
        <div className="container inner-page__inner">
          <p className="inner-page__eyebrow">контакты</p>
          <h1 className="inner-page__title">Связаться с нами</h1>
          <div className="inner-page__text">
            <p>
              Волгоград, ул. Островского, 5. Открываемся каждый вечер в 18:00.
            </p>
            <div className="contacts-row">
              <a className="contacts-row__phone" href="tel:+79375337783">
                +7 (937) 533-77-83
              </a>
              <a
                className="inner-page__social"
                href="https://vk.com/whitehorseclub"
                target="_blank"
                rel="noreferrer"
                aria-label="Мы во ВКонтакте"
              >
                <img
                  className="inner-page__social-icon"
                  src={vkIcon}
                  alt="ВКонтакте"
                  width="44"
                  height="44"
                />
              </a>
            </div>
          </div>
          <div className="inner-page__actions">
            <Link to="/geo" className="btn btn--ghost">
              Как добраться
            </Link>
            <Link to="/#afisha" className="btn btn--primary">
              Выбрать мероприятие
            </Link>
          </div>
        </div>
      </main>
    </>
  )
}
