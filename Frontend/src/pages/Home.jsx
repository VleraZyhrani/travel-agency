import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api/axios";

const HERO_PRIMARY_IMAGE = "/images/hero-amalfi.webp";
const HERO_FALLBACK_IMAGES = [
  "/images/amalfi.jpg",
  "/images/zurich-where.jpg",
  "/images/placeholder-travel.svg"
];

const CATEGORY_FILTERS = [
  { label: "All", value: "All" },
  { label: "City Breaks", value: "City Break" },
  { label: "Coastal Escapes", value: "Beach & Resort" },
  { label: "Alpine & Lakes", value: "Adventure" },
  { label: "Cultural Tours", value: "Cultural" }
];

function imageUrl(value) {
  if (!value) return "/images/placeholder-travel.svg";
  if (value.startsWith("/images/")) return value;
  if (value.startsWith("http://") || value.startsWith("https://")) return value;
  return `/images/${value}`;
}

function getDestinationLabel(item) {
  return item.region || item.category || item.type || "Featured";
}

function Home() {
  const navigate = useNavigate();
  const [destinations, setDestinations] = useState([]);
  const [packages, setPackages] = useState([]);
  const [activeFilter, setActiveFilter] = useState("All");
  const [destination, setDestination] = useState("");
  const [departureDate, setDepartureDate] = useState("");
  const [guests, setGuests] = useState("2");
  const [heroImageSource, setHeroImageSource] = useState(HERO_PRIMARY_IMAGE);

  useEffect(() => {
    const controller = new AbortController();

    Promise.all([
      api.get("/destinations", { signal: controller.signal }),
      api.get("/packages", { signal: controller.signal })
    ])
      .then(([destResponse, packageResponse]) => {
        setDestinations(
          Array.isArray(destResponse.data)
            ? destResponse.data
            : destResponse.data?.data || []
        );
        setPackages(
          Array.isArray(packageResponse.data)
            ? packageResponse.data
            : packageResponse.data?.data || []
        );
      })
      .catch((err) => {
        if (!controller.signal.aborted) {
          setDestinations([]);
          setPackages([]);
        }
      });

    return () => controller.abort();
  }, []);

  const featuredDestinations = useMemo(() => {
    const preferred = ["Milan", "Zurich", "Saranda", "Bodrum"];
    const preferredItems = preferred
      .map((name) => destinations.find((item) => item.name === name))
      .filter(Boolean);
    const remaining = destinations.filter((item) => !preferredItems.includes(item));
    const available = [...preferredItems, ...remaining];

    return available
      .filter((item) => {
        if (activeFilter === "All") return true;
        const label = getDestinationLabel(item).toLowerCase();
        return label === activeFilter.toLowerCase();
      })
      .slice(0, 4);
  }, [activeFilter, destinations]);

  const minimumPriceByDestination = useMemo(() => {
    const prices = {};

    packages.forEach((item) => {
      const destinationId = item.destinationId ?? item.destination?.id;
      const price = Number(item.price);
      if (destinationId && Number.isFinite(price)) {
        prices[destinationId] = Math.min(prices[destinationId] ?? price, price);
      }
    });

    return prices;
  }, [packages]);

  function handleHeroError() {
    const chain = [HERO_PRIMARY_IMAGE, ...HERO_FALLBACK_IMAGES];
    const nextIndex = chain.indexOf(heroImageSource) + 1;
    if (nextIndex > 0 && nextIndex < chain.length) {
      setHeroImageSource(chain[nextIndex]);
    } else {
      setHeroImageSource("/images/placeholder-travel.svg");
    }
  }

  function handleSearch(event) {
    event.preventDefault();
    const params = new URLSearchParams();
    const matchedDestination = destinations.find(
      (item) => item.name.toLowerCase() === destination.trim().toLowerCase()
    );
    if (matchedDestination) params.set("destinationId", String(matchedDestination.id));
    else if (destination.trim()) params.set("search", destination.trim());
    if (departureDate) params.set("startDate", departureDate);

    const normalizedGuests = guests === "family" ? "4" : guests;
    params.set("guests", normalizedGuests);
    navigate(`/packages${params.toString() ? `?${params}` : ""}`);
  }

  return (
    <main className="landing-page">
      <section className="editorial-hero">
        <img
          className="hero-photo"
          src={heroImageSource}
          alt="Coastal Mediterranean landscape"
          onError={handleHeroError}
        />
        <div className="hero-scrim" />
        <div className="hero-content">
          <h1>Discover Your Next Journey</h1>
          <p className="hero-subtitle">
            Handpicked boutique escapes, luxury tours, and unforgettable European getaways.
          </p>
        </div>

        <form className="hero-search" onSubmit={handleSearch}>
          <label>
            <span>Destination</span>
            <input
              list="destination-options"
              value={destination}
              onChange={(event) => setDestination(event.target.value)}
              placeholder="Where to?"
            />
            <datalist id="destination-options">
              {destinations.map((item) => (
                <option value={item.name} key={item.id} />
              ))}
            </datalist>
          </label>

          <label>
            <span>Departure Date</span>
            <input
              type="date"
              value={departureDate}
              onChange={(event) => setDepartureDate(event.target.value)}
            />
          </label>

          <label>
            <span>Guests</span>
            <select value={guests} onChange={(event) => setGuests(event.target.value)}>
              <option value="2">2 Adults</option>
              <option value="1">1 Adult</option>
              <option value="4">4 Guests</option>
              <option value="family">Family</option>
            </select>
          </label>

          <button type="submit" className="button hero-search-button">
            Explore Packages
          </button>
        </form>
      </section>

      <section className="popular-section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Handpicked for you</p>
            <h2>Popular Destinations</h2>
          </div>
          <Link to="/destinations" className="text-link">Explore all destinations →</Link>
        </div>

        <div className="category-pills" aria-label="Destination categories">
          {CATEGORY_FILTERS.map((filter) => (
            <button
              type="button"
              key={filter.value}
              className={activeFilter === filter.value ? "active" : ""}
              onClick={() => setActiveFilter(filter.value)}
            >
              {filter.label}
            </button>
          ))}
        </div>

        {featuredDestinations.length === 0 ? (
          <p className="empty-state">No destinations are available for this category.</p>
        ) : (
          <div className="popular-grid">
            {featuredDestinations.map((item) => {
              const price = minimumPriceByDestination[item.id];
              return (
                <article className="destination-feature-card" key={item.id}>
                  <div className="destination-image-wrap">
                    <img
                      src={imageUrl(item.imageUrl)}
                      alt={item.name}
                      loading="lazy"
                      onError={(event) => {
                        event.currentTarget.onerror = null;
                        event.currentTarget.src = "/images/placeholder-travel.svg";
                      }}
                    />
                    <span className="category-badge">{getDestinationLabel(item)}</span>
                  </div>
                  <div className="destination-feature-content">
                    <p className="destination-country">{item.country}</p>
                    <h3>{item.name}</h3>
                    <p>{item.description}</p>
                    <div className="destination-card-footer">
                      <span>
                        {price ? `From €${price.toFixed(0)}` : "Explore packages"}
                      </span>
                      <Link to={`/packages?destinationId=${item.id}`}>
                        View Details →
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}

export default Home;