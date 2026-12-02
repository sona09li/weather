import WeatherIcon from "./WeatherIcon.jsx";

export default function Forecast({ days, unit }) {
  const degree = unit === "metric" ? "°C" : "°F";

  return (
    <section className="forecast-section">
      <div className="section-heading">
        <div><p className="eyebrow">PLAN AHEAD</p><h2>5-day forecast</h2></div>
        <span className="muted">Daily outlook</span>
      </div>
      <div className="forecast-grid">
        {days.map((day, index) => (
          <article className="forecast-card panel" key={day.date}>
            <p className="forecast-day">{index === 0 ? "Today" : new Intl.DateTimeFormat("en", { weekday: "short", timeZone: "UTC" }).format(new Date(`${day.date}T12:00:00Z`))}</p>
            <WeatherIcon code={day.weatherCode} description={day.condition} className="forecast-icon" />
            <div className="forecast-temperatures"><strong>{day.max}{degree}</strong><span>{day.min}{degree}</span></div>
            <p className="forecast-condition">{day.condition}</p>
          </article>
        ))}
      </div>
      <p className="forecast-note">Temperatures are daily highs and lows.</p>
    </section>
  );
}
