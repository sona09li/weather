import { Droplets, Gauge, Heart, Sunrise, Sunset, Wind } from "lucide-react";
import WeatherIcon from "./WeatherIcon.jsx";

function localTime(timestamp) {
  if (!timestamp) return "—";
  return new Intl.DateTimeFormat("en", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: "UTC",
  }).format(new Date(`${timestamp}:00Z`));
}

export default function CurrentWeather({ weather, unit, onToggleUnit, onSaveFavorite, isFavorite }) {
  const degree = unit === "metric" ? "°C" : "°F";
  const speedUnit = unit === "metric" ? "km/h" : "mph";
  const precipitationUnit = unit === "metric" ? "mm" : "in";
  const details = [
    { icon: Droplets, label: "Humidity", value: `${weather.humidity}%` },
    { icon: Wind, label: "Wind speed", value: `${weather.windSpeed} ${speedUnit}` },
    { icon: Gauge, label: "Pressure", value: `${weather.pressure} hPa` },
    { icon: Droplets, label: "Precipitation", value: `${weather.precipitation} ${precipitationUnit}` },
    { icon: Sunrise, label: "Sunrise", value: localTime(weather.sunrise) },
    { icon: Sunset, label: "Sunset", value: localTime(weather.sunset) },
  ];

  return (
    <section className="current-card panel">
      <div className="current-topline">
        <div>
          <p className="eyebrow">CURRENT WEATHER</p>
          <h1>{weather.city}<span className="country">, {weather.country}</span></h1>
          <p className="weather-description">{weather.condition}</p>
        </div>
        <button className={`icon-button favorite-button ${isFavorite ? "is-favorite" : ""}`} onClick={onSaveFavorite} aria-label={isFavorite ? "City saved to favorites" : "Save city to favorites"} title={isFavorite ? "Saved to favorites" : "Save to favorites"}>
          <Heart size={20} fill={isFavorite ? "currentColor" : "none"} />
        </button>
      </div>
      <div className="temperature-row">
        <div className="temperature">{weather.temperature}<span>{degree}</span></div>
        <WeatherIcon code={weather.weatherCode} description={weather.condition} isDay={weather.isDay} className="hero-weather-icon" />
      </div>
      <div className="feels-like">Feels like {weather.feelsLike}{degree}</div>
      <div className="weather-details">
        {details.map(({ icon: Icon, label, value }) => (
          <div className="detail-item" key={label}>
            <Icon size={18} />
            <div><span>{label}</span><strong>{value}</strong></div>
          </div>
        ))}
      </div>
      <button className="unit-toggle" onClick={onToggleUnit} aria-label={`Switch to ${unit === "metric" ? "Fahrenheit" : "Celsius"}`}>
        Showing {unit === "metric" ? "Celsius (°C)" : "Fahrenheit (°F)"} <span>·</span> Switch to {unit === "metric" ? "°F" : "°C"}
      </button>
    </section>
  );
}
