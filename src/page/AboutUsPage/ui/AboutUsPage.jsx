import { Link } from 'react-router'
import Header from '../../../widgets/header/ui/Header.jsx'

export default function AboutUsPage() {
  return (
    <>
      <Header />
      <main className="inner-page">
        <div className="container inner-page__inner">
          <p className="inner-page__eyebrow">о нас</p>
          <h1 className="inner-page__title">Бар, который начался с музыки</h1>
          <div className="inner-page__text">
            <p>
              «Белая лошадь» — арт-пространство в Волгограде на улице Островского, 5. С 2001 года
              здесь проходят квартирники, рок- и джаз-концерты, творческие вечера и выставки.
            </p>
            <p>
              У нас несколько залов, маленькая сцена и стены, на которые можно смотреть бесконечно.
              Вечер начинается с открытием дверей в 18:00 — и заканчивается тогда, когда уходит
              последний гость.
            </p>
          </div>
          <div className="inner-page__actions">
            <Link to="/" className="btn btn--ghost">
              На главную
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
