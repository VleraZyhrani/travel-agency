import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";

function hotelImage(hotel) {
  const candidates = [
    hotel.imageUrl,
    hotel.image_url,
    hotel.photo,
    hotel.thumbnail,
    Array.isArray(hotel.images) ? hotel.images[0] : null
  ];

  for (const candidate of candidates) {
    if (typeof candidate === "string" && candidate.trim()) {
      const image = candidate.trim();
      if (!/placeholder-travel(?:\.svg|\.jpg|\.png)?$/i.test(image)) return image;
    }
  }

  return "";
}

function Hotels() {
  const [hotels, setHotels] = useState([]);
  const [filters, setFilters] = useState({});
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [failedImageIds, setFailedImageIds] = useState([]);

  useEffect(() => {
    const controller = new AbortController();

    api.get("/hotels", { signal: controller.signal })
      .then((response) => {
        const records = Array.isArray(response.data) ? response.data : [];
        setHotels(records
          .map((hotel) => ({ ...hotel, resolvedImage: hotelImage(hotel) }))
          .filter((hotel) => hotel.resolvedImage));
      })
      .catch((err) => {
        if (!controller.signal.aborted) {
          setError(err.response?.data?.error || "Could not load hotels.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [filters]);

  const visibleHotels = useMemo(() => {
    const searchValue = filters.search?.toLowerCase() || "";
    const cityValue = filters.city?.toLowerCase() || "";

    return hotels.filter((hotel) => {
      const stars = hotelStars(hotel);
      return !failedImageIds.includes(hotel.id)
        && (!searchValue || hotel.name?.toLowerCase().includes(searchValue))
        && (!cityValue || hotel.city?.toLowerCase().includes(cityValue))
        && (!filters.stars || stars === Number(filters.stars))
        && (!filters.maxPrice || Number(hotel.nightlyPrice) <= Number(filters.maxPrice));
    });
  }, [failedImageIds, filters, hotels]);

  const cityOptions = useMemo(
    () => [...new Set(hotels.map((hotel) => hotel.city).filter(Boolean))].sort(),
    [hotels]
  );
  const starOptions = useMemo(
    () => [...new Set(hotels.map(hotelStars).filter(Boolean))].sort(),
    [hotels]
  );

  function handleFilter(event) {
    event.preventDefault();
    setLoading(true);
    setFilters({
      search: event.currentTarget.search.value,
      city: event.currentTarget.city.value,
      stars: event.currentTarget.stars.value,
      maxPrice: event.currentTarget.maxPrice.value
    });
  }

  function resetFilters() {
    setSearch("");
    setLoading(true);
    setFilters({});
  }

  function hotelStars(hotel) {
    const match = String(hotel.name || "").match(/([45])★/);
    return match ? Number(match[1]) : null;
  }

  return (
    <section className="catalog-page">
      <header className="page-header">
        <p className="eyebrow">DIMO travel / Hotels</p>
        <h1>Exceptional Hotels</h1>
        <p>Discover refined stays selected for comfort, character, and location.</p>
      </header>

      <form className="filter-bar hotel-filter-bar" onSubmit={handleFilter} onReset={resetFilters}>
        <label>
          Search
          <input name="search" type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Hotel name" />
        </label>
        <label>
          City / Destination
          <select name="city" defaultValue="">
            <option value="">Any city</option>
            {cityOptions.map((city) => <option key={city} value={city}>{city}</option>)}
          </select>
        </label>
        <label>
          Stars
          <select name="stars" defaultValue="">
            <option value="">Any rating</option>
            {starOptions.map((stars) => <option key={stars} value={stars}>{stars}★</option>)}
          </select>
        </label>
        <label>
          Max Price / Night
          <input name="maxPrice" type="number" min="0" step="0.01" placeholder="Any price" />
        </label>
        <button type="submit" className="button">Filter</button>
        <button type="reset" className="button secondary">Reset</button>
      </form>

      {!loading && !error && (
        <p className="result-count">Showing {visibleHotels.length} hotels</p>
      )}

      {loading && <p>Loading...</p>}
      {error && <p className="error" role="alert">{error}</p>}
      {!loading && !error && visibleHotels.length === 0 && (
        <p className="empty-state">No hotels have uploaded photos yet.</p>
      )}
      {!loading && !error && visibleHotels.length > 0 && (
        <div className="hotel-grid">
          {visibleHotels.map((hotel) => (
              <article className="hotel-card" key={hotel.id}>
                <div className="hotel-card-media">
                  <img
                    src={hotel.resolvedImage}
                    alt={hotel.name}
                    onError={(event) => {
                      event.currentTarget.onerror = null;
                      setFailedImageIds((ids) => ids.includes(hotel.id) ? ids : [...ids, hotel.id]);
                    }}
                  />
                  {hotelStars(hotel) && <span className="hotel-stars-pill">{hotelStars(hotel)}★</span>}
                </div>
                <div className="hotel-card-body">
                  <h2>{hotel.name}</h2>
                  <p>{hotel.city}{hotel.address ? ` · ${hotel.address}` : ""}</p>
                  <div className="hotel-card-footer">
                    <strong>€{Number(hotel.nightlyPrice).toFixed(0)} / night</strong>
                    <Link to={`/hotels/${hotel.id}`}>View more →</Link>
                  </div>
                </div>
              </article>
            ))}
        </div>
      )}
    </section>
  );
}

export default Hotels;
