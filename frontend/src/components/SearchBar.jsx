import { Search } from "lucide-react";

export default function SearchBar({ city, setCity, onSearch, loading }) {
  function handleSubmit(event) {
    event.preventDefault();
    onSearch(city);
  }

  return (
    <form className="search-form" onSubmit={handleSubmit} role="search">
      <Search size={19} aria-hidden="true" />
      <input
        aria-label="Search a city"
        placeholder="Search for a city..."
        value={city}
        onChange={(event) => setCity(event.target.value)}
      />
      <button type="submit" disabled={loading || !city.trim()}>{loading ? "Searching..." : "Search"}</button>
    </form>
  );
}
