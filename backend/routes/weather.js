import { Router } from "express";
import { fetchJson } from "../fetchJson.js";

const router = Router();
const GEOCODING_URL = "https://geocoding-api.open-meteo.com/v1/search";
const FORECAST_URL = "https://api.open-meteo.com/v1/forecast";
const CURRENT_FIELDS = [
  "temperature_2m",
  "relative_humidity_2m",
  "apparent_temperature",
  "is_day",
  "precipitation",
  "weather_code",
  "wind_speed_10m",
  "surface_pressure",
].join(",");
const DAILY_FIELDS = [
  "weather_code",
  "temperature_2m_max",
  "temperature_2m_min",
  "sunrise",
  "sunset",
].join(",");

const CONDITIONS = new Map([
  [0, "Clear sky"],
  [1, "Mainly clear"],
  [2, "Partly cloudy"],
  [3, "Overcast"],
  [45, "Fog"],
  [48, "Depositing rime fog"],
  [51, "Light drizzle"],
  [53, "Moderate drizzle"],
  [55, "Dense drizzle"],
  [56, "Light freezing drizzle"],
  [57, "Dense freezing drizzle"],
  [61, "Slight rain"],
  [63, "Moderate rain"],
  [65, "Heavy rain"],
  [66, "Light freezing rain"],
  [67, "Heavy freezing rain"],
  [71, "Slight snow"],
  [73, "Moderate snow"],
  [75, "Heavy snow"],
  [77, "Snow grains"],
  [80, "Slight rain showers"],
  [81, "Moderate rain showers"],
  [82, "Violent rain showers"],
  [85, "Slight snow showers"],
  [86, "Heavy snow showers"],
  [95, "Thunderstorm"],
  [96, "Thunderstorm with slight hail"],
  [99, "Thunderstorm with heavy hail"],
]);

function describeWeather(code) {
  return CONDITIONS.get(code) || "Unknown conditions";
}

router.get("/", async (request, response, next) => {
  const city = typeof request.query.city === "string" ? request.query.city.trim() : "";
  const unit = request.query.unit || "metric";

  if (!city) {
    return response.status(400).json({ error: "Enter a city name to see its weather." });
  }
  if (!["metric", "imperial"].includes(unit)) {
    return response.status(400).json({ error: "Temperature unit must be metric or imperial." });
  }

  try {
    const geocodingUrl = new URL(GEOCODING_URL);
    geocodingUrl.searchParams.set("name", city);
    geocodingUrl.searchParams.set("count", "1");
    geocodingUrl.searchParams.set("language", "en");
    geocodingUrl.searchParams.set("format", "json");
    const geocoding = await fetchJson(geocodingUrl, undefined, "Open-Meteo geocoding");
    const location = geocoding.results?.[0];

    if (!location) {
      return response.status(404).json({ error: `We couldn't find "${city}". Check the spelling and try again.` });
    }

    const weatherUrl = new URL(FORECAST_URL);
    weatherUrl.searchParams.set("latitude", location.latitude);
    weatherUrl.searchParams.set("longitude", location.longitude);
    weatherUrl.searchParams.set("current", CURRENT_FIELDS);
    weatherUrl.searchParams.set("daily", DAILY_FIELDS);
    weatherUrl.searchParams.set("timezone", "auto");
    if (unit === "imperial") {
      weatherUrl.searchParams.set("temperature_unit", "fahrenheit");
      weatherUrl.searchParams.set("wind_speed_unit", "mph");
      weatherUrl.searchParams.set("precipitation_unit", "inch");
    }

    const data = await fetchJson(weatherUrl, undefined, "Open-Meteo forecast");
    if (!data.current || !data.daily || !Array.isArray(data.daily.time)) {
      return response.status(502).json({ error: "Open-Meteo returned incomplete weather data. Please try again." });
    }

    response.json({
      current: {
        city: location.name,
        country: location.country_code || location.country || "",
        temperature: Math.round(data.current.temperature_2m),
        feelsLike: Math.round(data.current.apparent_temperature),
        condition: describeWeather(data.current.weather_code),
        weatherCode: data.current.weather_code,
        isDay: data.current.is_day === 1,
        humidity: data.current.relative_humidity_2m,
        windSpeed: data.current.wind_speed_10m,
        pressure: data.current.surface_pressure,
        precipitation: data.current.precipitation,
        sunrise: data.daily.sunrise?.[0],
        sunset: data.daily.sunset?.[0],
        timezone: data.timezone,
      },
      forecast: data.daily.time.slice(0, 5).map((date, index) => ({
        date,
        min: Math.round(data.daily.temperature_2m_min[index]),
        max: Math.round(data.daily.temperature_2m_max[index]),
        condition: describeWeather(data.daily.weather_code[index]),
        weatherCode: data.daily.weather_code[index],
      })),
      unit,
    });
  } catch (error) {
    if (error.status === 502) {
      return response.status(502).json({ error: "The free weather service is temporarily unavailable. Please try again." });
    }
    next(error);
  }
});

export default router;
