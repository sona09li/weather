import { MapPin, X } from "lucide-react";

export default function Favorites({ favorites, activeCity, onSelect, onRemove }) {
  return (
    <section className="side-section">
      <div className="side-heading"><h2>Favorite cities</h2><span>{favorites.length}</span></div>
      {favorites.length === 0 ? (
        <p className="empty-favorites">Save a city with the heart button and it will appear here.</p>
      ) : (
        <ul className="favorite-list">
          {favorites.map((favorite) => (
            <li key={favorite.id}>
              <button className={`favorite-city ${favorite.city.toLowerCase() === activeCity.toLowerCase() ? "active" : ""}`} onClick={() => onSelect(favorite.city)}>
                <MapPin size={16} /><span>{favorite.city}{favorite.country && <small>{favorite.country}</small>}</span>
              </button>
              <button className="remove-favorite" onClick={() => onRemove(favorite.id)} aria-label={`Remove ${favorite.city} from favorites`} title="Remove favorite"><X size={15} /></button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
