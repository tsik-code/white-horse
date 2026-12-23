import { Link } from 'react-router'
import heroImage from '../../../assets/hero.jpg'

export default function Hero() {
  return (
    <section className="hero">
      <div
        className="hero__media"
        style={{ backgroundImage: `url(${heroImage})` }}
        aria-hidden="true"
      />

      <div className="container hero__content">
        <p className="hero__eyebrow">арт-бар · Волгоград</p>
        <h1 className="hero__title">
          Белая
          <br />
          лошадь
        </h1>
        <p className="hero__lead">
          Бар, в котором по четвергам играют на гитаре, а по пятницам спорят о картинах.
        </p>
        <p className="hero__text">
          Столик на четверых, концерт в девять, вино по бокалам. Выбирайте мероприятие в афише и
          бронируйте места в зале.
        </p>
        <div className="hero__actions">
          <a href="#afisha" className="btn btn--primary">
            Смотреть афишу
          </a>
          <Link to="/geo" className="btn btn--ghost">
            Как добраться
          </Link>
        </div>
      </div>
    </section>
  )
}
