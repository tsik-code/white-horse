import { features } from '../model/content.js'

export default function Features() {
  return (
    <section className="section features" aria-labelledby="features-title">
      <div className="container">
        <div className="section__head">
          <h2 className="section__title" id="features-title">
            Почему к нам возвращаются
          </h2>
        </div>

        <ul className="features__grid">
          {features.map((feature, index) => (
            <li className="features__item" key={feature.title}>
              <span className="features__number" aria-hidden="true">
                0{index + 1}
              </span>
              <h3 className="features__title">{feature.title}</h3>
              <p className="features__text">{feature.text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
