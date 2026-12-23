import { Link } from 'react-router'

export default function AboutPreview() {
  return (
    <section className="section about-preview" aria-labelledby="about-preview-title">
      <div className="container about-preview__inner">
        <h2 className="section__title about-preview__title" id="about-preview-title">
          Место, где вечер
          <br />
          не по расписанию
        </h2>

        <div className="about-preview__body">
          <p>
            Мы не клуб и не галерея — мы бар, в который заходят на час и остаются до закрытия.
            С 2001 года на одной сцене здесь встречаются музыка, живопись и разговоры до ночи.
          </p>
          <p>
            По средам тихо: книга, эспрессо, никого не зовём. В четверг уже не тихо. Кухня работает
            до полуночи, бар — до последнего гостя.
          </p>
          <Link to="/about" className="link-more">
            Кто мы такие
            <span aria-hidden="true">→</span>
          </Link>
        </div>
      </div>
    </section>
  )
}
