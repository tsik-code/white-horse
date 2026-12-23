import { Link } from 'react-router'
import Header from '../../../widgets/header/ui/Header.jsx'

export default function GeoPage() {
  return (
    <>
      <Header />
      <main className="inner-page">
        <div className="container inner-page__inner">
          <p className="inner-page__eyebrow">как добраться</p>
          <h1 className="inner-page__title">Волгоград, ул. Островского, 5</h1>
          <div className="inner-page__text">
            <p>
              Бар находится в Центральном районе, рядом с остановкой «Комсомольская». Ищите высокие
              железные ворота: за ними — тёмная арка, через двор — дверь с белой лошадью.
            </p>
            <p>Вход с улицы Островского, ориентир — вывеска арт-пространства.</p>
          </div>
          <div className="inner-page__actions">
            <Link to="/contacts" className="btn btn--ghost">
              Контакты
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
