import { useCallback, useEffect, useState } from "react";
import { CloudSun, LoaderCircle, MapPin, RefreshCw } from "lucide-react";
import CurrentWeather from "./components/CurrentWeather.jsx";
import Favorites from "./components/Favorites.jsx";
import Forecast from "./components/Forecast.jsx";
import SearchBar from "./components/SearchBar.jsx";
import ApiDemo from "./components/ApiDemo.jsx";
import { apiRequest } from "./api.js";

const FAVORITES_KEY = "weather-dashboard:favorites";
const PREFERENCES_KEY = "weather-dashboard:preferences";

function readLocalData(key, fallback, isValid) {
  let storedValue;
  try {
    storedValue = localStorage.getItem(key);
  } catch {
    throw new Error("Could not read dashboard data from this browser's local storage.");
  }
  if (storedValue === null) return fallback;

  try {
    const value = JSON.parse(storedValue);
    if (!isValid(value)) throw new Error("Saved data has an unexpected format.");
    return value;
  } catch {
    throw new Error("Saved dashboard data is invalid. Clear this site's local storage and reload.");
  }
}

function saveLocalData(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    throw new Error("Could not save dashboard data in this browser. Check local storage settings.");
  }
}

export default function App() {
  const [query, setQuery] = useState("");
  const [weather, setWeather] = useState(null);
  const [forecast, setForecast] = useState([]);
  const [favorites, setFavorites] = useState([]);
  const [preferences, setPreferences] = useState({ unit: "metric", defaultCity: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  function applyPreferences(nextPreferences) {
    saveLocalData(PREFERENCES_KEY, nextPreferences);
    setPreferences(nextPreferences);
  }

  function applyFavorites(nextFavorites) {
    saveLocalData(FAVORITES_KEY, nextFavorites);
    setFavorites(nextFavorites);
  }

  const loadWeather = useCallback(async (city, unit = preferences.unit) => {
    const cityName = city.trim();
    if (!cityName) {
      setError("Enter a city name to see its weather.");
      return;
    }
    setLoading(true);
    setError("");
    setNotice("");
    try {
      const data = await apiRequest(`/api/weather?city=${encodeURIComponent(cityName)}&unit=${unit}`);
      setWeather(data.current);
      setForecast(data.forecast);
      setQuery(data.current.city);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, [preferences.unit]);

  useEffect(() => {
    async function initialize() {
      try {
        const savedPreferences = readLocalData(
          PREFERENCES_KEY,
          { unit: "metric", defaultCity: "" },
          (value) => ["metric", "imperial"].includes(value?.unit) && typeof value.defaultCity === "string",
        );
        const savedFavorites = readLocalData(
          FAVORITES_KEY,
          [],
          (value) => Array.isArray(value) && value.every(
            (favorite) => typeof favorite.id === "string"
              && typeof favorite.city === "string"
              && typeof favorite.country === "string",
          ),
        );
        setPreferences(savedPreferences);
        setFavorites(savedFavorites);
        if (savedPreferences.defaultCity) {
          setLoading(true);
          try {
            const city = encodeURIComponent(savedPreferences.defaultCity);
            const unit = savedPreferences.unit;
            const data = await apiRequest(`/api/weather?city=${city}&unit=${unit}`);
            setWeather(data.current);
            setForecast(data.forecast);
            setQuery(data.current.city);
          } finally {
            setLoading(false);
          }
        }
      } catch (requestError) {
        setError(requestError.message);
      }
    }
    initialize();
  }, []);

  async function toggleUnit() {
    if (!weather) return;
    const nextUnit = preferences.unit === "metric" ? "imperial" : "metric";
    try {
      const updatedPreferences = { ...preferences, unit: nextUnit };
      await apiRequest("/api/demo/posts/1", {
        method: "PUT",
        body: JSON.stringify({
          title: `Weather preferences for ${preferences.defaultCity || "dashboard"}`,
          body: JSON.stringify(updatedPreferences),
        }),
      });
      applyPreferences(updatedPreferences);
      await loadWeather(weather.city, nextUnit);
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function saveFavorite() {
    if (!weather) return;
    try {
      const result = await apiRequest("/api/demo/posts", {
        method: "POST",
        body: JSON.stringify({
          title: `Favorite city: ${weather.city}`,
          body: `Country: ${weather.country}`,
        }),
      });
      const alreadySaved = favorites.some(
        (favorite) => favorite.city.toLowerCase() === weather.city.toLowerCase()
          && favorite.country.toLowerCase() === weather.country.toLowerCase(),
      );
      if (alreadySaved) {
        setNotice(`${weather.city} is already in your favorites.`);
      } else {
        const favorite = {
          id: globalThis.crypto?.randomUUID?.() || `${Date.now()}-${weather.city}`,
          city: weather.city,
          country: weather.country,
        };
        applyFavorites([...favorites, favorite]);
        setNotice(`Favorite saved using JSONPlaceholder (demo post ${result.post.id}) and this browser.`);
      }
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function removeFavorite(id) {
    try {
      applyFavorites(favorites.filter((favorite) => favorite.id !== id));
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function setDefaultCity(city) {
    try {
      const updatedPreferences = { ...preferences, defaultCity: city };
      await apiRequest("/api/demo/posts/1", {
        method: "PUT",
        body: JSON.stringify({
          title: `Weather preferences for ${city}`,
          body: JSON.stringify(updatedPreferences),
        }),
      });
      applyPreferences(updatedPreferences);
      setNotice(`${city} is now your default city. Preferences updated with JSONPlaceholder and saved in this browser.`);
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  const isFavorite = Boolean(weather && favorites.some(
    (favorite) => favorite.city.toLowerCase() === weather.city.toLowerCase()
      && favorite.country.toLowerCase() === weather.country.toLowerCase(),
  ));

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="Weatherly home"><span className="brand-mark"><CloudSun size={21} /></span>weatherly<span className="brand-dot">.</span></a>
        <div className="topbar-label"><span className="live-dot" /> LIVE WEATHER</div>
      </header>

      <div className="dashboard">
        <section className="main-column">
          <div className="welcome-row">
            <div><p className="eyebrow">YOUR PERSONAL WEATHER</p><h1 className="page-title">Forecast at a glance.</h1></div>
            {weather && <button className="refresh-button" onClick={() => loadWeather(weather.city)} disabled={loading}><RefreshCw size={15} className={loading ? "spinning" : ""} /> Refresh</button>}
          </div>
          <SearchBar city={query} setCity={setQuery} onSearch={loadWeather} loading={loading} />

          {error && <div className="message error-message" role="alert">{error}</div>}
          {notice && <div className="message success-message" role="status">{notice}</div>}
          {loading && !weather && <div className="loading-state"><LoaderCircle className="spinning" size={30} /><p>Finding the latest weather...</p></div>}

          {weather ? (
            <>
              <CurrentWeather weather={weather} unit={preferences.unit} onToggleUnit={toggleUnit} onSaveFavorite={saveFavorite} isFavorite={isFavorite} />
              <Forecast days={forecast} unit={preferences.unit} />
            </>
          ) : !loading && !error ? (
            <div className="empty-state panel">
              <div className="empty-icon"><MapPin size={24} /></div>
              <h2>Where would you like to explore?</h2>
              <p>Search any city to see current conditions and the five-day forecast.</p>
            </div>
          ) : null}
        </section>

        <aside className="sidebar panel">
          <Favorites
            favorites={favorites}
            activeCity={weather?.city || ""}
            onSelect={(city) => loadWeather(city)}
            onRemove={removeFavorite}
          />
          {weather && (
            <div className="default-city-box">
              <p className="eyebrow">QUICK SETUP</p>
              <h3>Make this your home city</h3>
              <p>We'll open your dashboard here next time.</p>
              <button onClick={() => setDefaultCity(weather.city)}>Set {weather.city} as default <span>→</span></button>
            </div>
          )}
          <ApiDemo />
          <div className="sidebar-footer">Weather by Open-Meteo · Demo requests by JSONPlaceholder</div>
        </aside>
      </div>
      <footer className="page-footer">Made for brighter mornings <span>☀</span></footer>
    </main>
  );
}
