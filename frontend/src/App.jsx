import { useCallback, useEffect, useState } from "react";
import { CloudSun, LoaderCircle, MapPin, RefreshCw } from "lucide-react";
import CurrentWeather from "./components/CurrentWeather.jsx";
import Favorites from "./components/Favorites.jsx";
import Forecast from "./components/Forecast.jsx";
import SearchBar from "./components/SearchBar.jsx";
import ApiDemo from "./components/ApiDemo.jsx";

async function apiRequest(path, options = {}) {
  const response = await fetch(path, {
    ...options,
    headers: { "Content-Type": "application/json", ...options.headers },
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Something went wrong. Please try again.");
  return data;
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
        const [preferenceData, favoriteData] = await Promise.all([
          apiRequest("/api/preferences"),
          apiRequest("/api/favorites"),
        ]);
        setPreferences(preferenceData.preferences);
        setFavorites(favoriteData.favorites);
        if (preferenceData.preferences.defaultCity) {
          setLoading(true);
          try {
            const city = encodeURIComponent(preferenceData.preferences.defaultCity);
            const unit = preferenceData.preferences.unit;
            const data = await apiRequest(`/api/weather?city=${city}&unit=${unit}`);
            setWeather(data.current);
            setForecast(data.forecast);
            setQuery(data.current.city);
          } finally {
            setLoading(false);
          }
        }
      } catch (requestError) {
        setError(`Could not connect to the weather server: ${requestError.message}`);
      }
    }
    initialize();
  }, []);

  async function toggleUnit() {
    if (!weather) return;
    const nextUnit = preferences.unit === "metric" ? "imperial" : "metric";
    try {
      const result = await apiRequest("/api/preferences", {
        method: "PUT",
        body: JSON.stringify({ ...preferences, unit: nextUnit }),
      });
      setPreferences(result.preferences);
      await loadWeather(weather.city, nextUnit);
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function saveFavorite() {
    if (!weather) return;
    try {
      const result = await apiRequest("/api/favorites", {
        method: "POST",
        body: JSON.stringify({ city: weather.city, country: weather.country }),
      });
      setFavorites((current) => current.some((item) => item.id === result.favorite.id)
        ? current
        : [...current, result.favorite]);
      setNotice(result.message || `${weather.city} added to your favorites.`);
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function removeFavorite(id) {
    try {
      const result = await apiRequest(`/api/favorites/${encodeURIComponent(id)}`, { method: "DELETE" });
      setFavorites(result.favorites);
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function setDefaultCity(city) {
    try {
      const result = await apiRequest("/api/preferences", {
        method: "PUT",
        body: JSON.stringify({ ...preferences, defaultCity: city }),
      });
      setPreferences(result.preferences);
      setNotice(`${city} is now your default city.`);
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
