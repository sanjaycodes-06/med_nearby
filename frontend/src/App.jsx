import { useEffect, useRef, useState } from "react";

const API_BASE_URL =
  (import.meta.env.VITE_API_BASE_URL || "/api").replace(/\/+$/, "");

async function getJson(path) {
  const unavailableMessage = "Medicine search is temporarily unavailable. Please try again later.";
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: { Accept: "application/json" },
  }).catch(() => {
    throw new Error(unavailableMessage);
  });
  const contentType = response.headers.get("content-type")?.split(";")[0].trim();
  if (contentType !== "application/json" && !contentType?.endsWith("+json")) {
    throw new Error(unavailableMessage);
  }
  const data = await response.json().catch(() => {
    throw new Error(unavailableMessage);
  });
  if (!response.ok) {
    throw new Error(data?.detail || data?.medicine || data?.radius_km || data?.medicine_id || unavailableMessage);
  }
  if (!Array.isArray(data)) {
    throw new Error(unavailableMessage);
  }
  return data;
}

function formatMedicine(medicine) {
  return [medicine.name, medicine.strength, medicine.form]
    .filter(Boolean)
    .join(" · ");
}

function mapLink(pharmacy) {
  const destination = `${pharmacy.latitude},${pharmacy.longitude}`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(destination)}`;
}

function PharmacyCard({ pharmacy }) {
  const stock = pharmacy.inventory || [];

  return (
    <article className="pharmacy-card">
      <div className="card-topline">
        <div className="pharmacy-mark" aria-hidden="true">
          +
        </div>
        <div className="pharmacy-heading">
          <h3>{pharmacy.name}</h3>
          <p>
            {pharmacy.address}, {pharmacy.city}
          </p>
        </div>
        {pharmacy.distance_km !== null && pharmacy.distance_km !== undefined && (
          <span className="distance">
            {Number(pharmacy.distance_km).toFixed(1)} km
          </span>
        )}
      </div>

      <div className="stock-list">
        {stock.map((item) => (
          <div className="stock-row" key={item.medicine.id}>
            <span className="medicine-name">{formatMedicine(item.medicine)}</span>
            <span className="stock-count">
              {item.quantity} in stock
            </span>
          </div>
        ))}
      </div>

      <div className="card-bottomline">
        <span className="hours">
          <span className="hours-dot" />
          {pharmacy.opening_hours || "Call for opening hours"}
        </span>
        <div className="card-actions">
          {pharmacy.phone && (
            <a className="text-action" href={`tel:${pharmacy.phone}`}>
              Call
            </a>
          )}
          <a
            className="map-action"
            href={mapLink(pharmacy)}
            target="_blank"
            rel="noreferrer"
          >
            Directions <span aria-hidden="true">↗</span>
          </a>
        </div>
      </div>
    </article>
  );
}

export default function App() {
  const [query, setQuery] = useState("");
  const [selectedMedicine, setSelectedMedicine] = useState(null);
  const [radius, setRadius] = useState("25");
  const [location, setLocation] = useState(null);
  const [suggestions, setSuggestions] = useState([]);
  const [pharmacies, setPharmacies] = useState([]);
  const [searchedFor, setSearchedFor] = useState("");
  const [loading, setLoading] = useState(false);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState("");
  const suggestionTimer = useRef(null);
  const searchSequence = useRef(0);

  useEffect(() => {
    const trimmedQuery = query.trim();
    window.clearTimeout(suggestionTimer.current);
    if (selectedMedicine || trimmedQuery.length < 2) {
      setSuggestions([]);
      return undefined;
    }

    suggestionTimer.current = window.setTimeout(async () => {
      try {
        const results = await getJson(
          `/medicines/?q=${encodeURIComponent(trimmedQuery)}`,
        );
        setSuggestions(results.slice(0, 5));
      } catch {
        setSuggestions([]);
      }
    }, 250);

    return () => window.clearTimeout(suggestionTimer.current);
  }, [query, selectedMedicine]);

  async function search(event) {
    event?.preventDefault();
    const medicineQuery = selectedMedicine?.name || query.trim();
    if (!medicineQuery) {
      setError("Enter a medicine name to search.");
      return;
    }

    const sequence = ++searchSequence.current;
    const params = new URLSearchParams({
      medicine: medicineQuery,
      radius_km: radius,
    });
    if (selectedMedicine) {
      params.set("medicine_id", String(selectedMedicine.id));
    }
    if (location) {
      params.set("lat", String(location.latitude));
      params.set("lng", String(location.longitude));
    }

    setLoading(true);
    setError("");
    setSuggestions([]);
    try {
      const results = await getJson(`/pharmacies/?${params.toString()}`);
      if (sequence === searchSequence.current) {
        setPharmacies(results);
        setSearchedFor(selectedMedicine ? formatMedicine(selectedMedicine) : medicineQuery);
      }
    } catch (requestError) {
      if (sequence === searchSequence.current) {
        setError(requestError.message);
        setPharmacies([]);
      }
    } finally {
      if (sequence === searchSequence.current) {
        setLoading(false);
      }
    }
  }

  function useMyLocation() {
    if (!navigator.geolocation) {
      setError("Location is not supported by this browser.");
      return;
    }

    setLocating(true);
    setError("");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setLocation({
          latitude: coords.latitude,
          longitude: coords.longitude,
        });
        setLocating(false);
      },
      () => {
        setError("Location access was not available. You can still search without it.");
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  function chooseSuggestion(medicine) {
    setSelectedMedicine(medicine);
    setQuery(formatMedicine(medicine));
    setSuggestions([]);
  }

  return (
    <div className="page-shell">
      <header className="site-header">
        <a className="brand" href="/" aria-label="MedNearby home">
          <span className="brand-icon" aria-hidden="true">
            +
          </span>
          <span>MedNearby</span>
        </a>
        <a className="header-link" href="#search">
          Find availability <span aria-hidden="true">↘</span>
        </a>
      </header>

      <main>
        <section className="hero">
          <div className="hero-intro">
            <div className="hero-copy">
              <span className="eyebrow">
                <span className="eyebrow-dot" />
                LOCAL PHARMACY SEARCH
              </span>
              <h1>
                Good care,
                <br />
                <span>closer to home.</span>
              </h1>
              <p className="hero-description">
                Find nearby pharmacies and check reported medicine availability
                before you head out.
              </p>
              <p className="hero-assurance">
                <span aria-hidden="true">✓</span>
                A little more certainty for your next pharmacy visit.
              </p>
            </div>

            <div className="hero-art" aria-hidden="true">
              <div className="art-orbit orbit-outer" />
              <div className="art-orbit orbit-inner" />
              <div className="art-route route-one" />
              <div className="art-route route-two" />
              <div className="art-pin pin-one"><span>+</span></div>
              <div className="art-pin pin-two"><span>+</span></div>
              <div className="art-pin pin-three"><span>+</span></div>
              <div className="art-card">
                <span className="art-card-icon">+</span>
                <span className="art-card-copy">
                  <span>CARE, CLOSE BY</span>
                  <strong>Your neighborhood, in focus</strong>
                </span>
                <span className="art-card-check">✓</span>
              </div>
            </div>
          </div>

          <form id="search" className="search-panel" onSubmit={search}>
            <label className="search-label" htmlFor="medicine-search">
              What medicine do you need?
            </label>
            <div className="search-controls">
              <div className="input-wrap">
                <span className="search-icon" aria-hidden="true">
                  ⌕
                </span>
                <input
                  id="medicine-search"
                  autoComplete="off"
                  placeholder="Try paracetamol, ibuprofen..."
                  value={query}
                  onChange={(event) => {
                    setQuery(event.target.value);
                    setSelectedMedicine(null);
                  }}
                />
                {suggestions.length > 0 && (
                  <ul className="suggestions" role="listbox">
                    {suggestions.map((medicine) => (
                      <li key={medicine.id}>
                        <button
                          type="button"
                          onClick={() => chooseSuggestion(medicine)}
                        >
                          {formatMedicine(medicine)}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <button className="search-button" type="submit" disabled={loading}>
                {loading ? "Searching..." : "Search"}
                {!loading && <span aria-hidden="true">→</span>}
              </button>
            </div>

            <div className="search-options">
              <button
                className={`location-button ${location ? "is-located" : ""}`}
                type="button"
                onClick={useMyLocation}
                disabled={locating}
              >
                <span aria-hidden="true">◎</span>
                {locating
                  ? "Finding location..."
                  : location
                    ? "Location enabled"
                    : "Use my location"}
              </button>
              <label className="radius-control" htmlFor="radius-select">
                Search radius
                <select
                  id="radius-select"
                  value={radius}
                  onChange={(event) => setRadius(event.target.value)}
                >
                  <option value="5">5 km</option>
                  <option value="10">10 km</option>
                  <option value="25">25 km</option>
                  <option value="50">50 km</option>
                  <option value="100">100 km</option>
                </select>
              </label>
            </div>
            {error && <p className="error-message" role="alert">{error}</p>}
          </form>

          <div className="trust-note">
            <span aria-hidden="true">✦</span>
            This demo shows sample pharmacy stock for San Francisco. Confirm availability directly with a pharmacy.
          </div>
        </section>

        <section id="results" className="results-section" aria-live="polite">
          <div className="results-heading">
            <div>
              <span className="section-kicker">YOUR LOCAL OPTIONS</span>
              <h2>
                {searchedFor
                  ? `Pharmacies with ${searchedFor}`
                  : "Nearby pharmacies"}
              </h2>
            </div>
            {searchedFor && (
              <span className="result-count">
                {pharmacies.length} {pharmacies.length === 1 ? "location" : "locations"}
              </span>
            )}
          </div>

          {!searchedFor && (
            <div className="empty-state">
              <div className="empty-icon" aria-hidden="true">⌕</div>
              <h3>Your search starts here</h3>
              <p>Search for a medicine to see availability at local pharmacies.</p>
            </div>
          )}

          {searchedFor && pharmacies.length === 0 && !loading && !error && (
            <div className="empty-state">
              <div className="empty-icon" aria-hidden="true">⌕</div>
              <h3>No matching pharmacies found</h3>
              <p>
                Try another medicine name or increase your search radius. Stock can
                change, so check back soon.
              </p>
            </div>
          )}

          {pharmacies.length > 0 && (
            <div className="pharmacy-list">
              {pharmacies.map((pharmacy) => (
                <PharmacyCard key={pharmacy.id} pharmacy={pharmacy} />
              ))}
            </div>
          )}
        </section>
      </main>

      <footer className="site-footer">
        <span>MedNearby</span>
        <span>Always confirm medicine availability directly with the pharmacy.</span>
      </footer>
    </div>
  );
}
