export default function WeatherIcon({ code, description, className = "", isDay = true }) {
  const weatherCode = Number(code);
  let icon = "☀️";

  if (!isDay && weatherCode <= 2) icon = "🌙";
  else if ([1, 2].includes(weatherCode)) icon = "🌤️";
  else if (weatherCode === 3) icon = "☁️";
  else if (weatherCode === 45 || weatherCode === 48) icon = "🌫️";
  else if ([51, 53, 55, 56, 57].includes(weatherCode)) icon = "🌦️";
  else if ([61, 63, 65, 66, 67, 80, 81, 82].includes(weatherCode)) icon = "🌧️";
  else if ([71, 73, 75, 77, 85, 86].includes(weatherCode)) icon = "🌨️";
  else if ([95, 96, 99].includes(weatherCode)) icon = "⛈️";

  return <span className={`weather-emoji ${className}`} role="img" aria-label={description}>{icon}</span>;
}
