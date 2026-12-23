import { weeklyProgram } from '../model/content.js'

export default function Program() {
  return (
    <section className="section program" id="program">
      <div className="container">
        <div className="section__head">
          <h2 className="section__title">Сегодня и на неделе</h2>
          <p className="section__note">
            Музыка, выставки и разговоры — каждую неделю. Точные даты смотрите в афише бара.
          </p>
        </div>

        <ul className="program__list">
          {weeklyProgram.map((event) => (
            <li className="program__row" key={event.day}>
              <div className="program__when">
                <span className="program__day">{event.day}</span>
                <span className="program__time">{event.time}</span>
              </div>
              <div className="program__body">
                <h3 className="program__name">{event.title}</h3>
                <p className="program__text">{event.text}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
