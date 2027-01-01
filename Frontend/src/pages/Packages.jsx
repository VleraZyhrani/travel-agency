import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";

function handleImageError(event) {
  event.currentTarget.onerror = null;
  event.currentTarget.src = "/images/placeholder-travel.svg";
}

function Packages() {
  const [packages, setPackages] = useState([]);
  const [destinations, setDestinations] = useState([]);
  const [categories, setCategories] = useState([]);
  const [filters, setFilters] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filterError, setFilterError] = useState("");
  const [optionsError, setOptionsError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    Promise.all([
      api.get("/destinations", { signal: controller.signal }),
      api.get("/categories", { signal: controller.signal })
    ])
      .then(([destResponse, catResponse]) => {
        setDestinations(destResponse.data);
        setCategories(catResponse.data);
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setOptionsError("Filters could not be loaded completely.");
        }
      });

    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    api.get("/packages", {
      params: filters,
      signal: controller.signal
    })
      .then((response) => {
        setPackages(response.data);
      })
      .catch((err) => {
        if (!controller.signal.aborted) {
          setError(
            err.response?.data?.error ||
            "Could not load packages!"
          );
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [filters]);

  function handleFilter(event) {
    event.preventDefault();

    const formData = new FormData(event.currentTarget);

    const values = Object.fromEntries(
      [...formData.entries()].filter(
        ([, value]) => value.trim() !== ""
      )
    );

    if (
      values.minPrice !== undefined &&
      values.maxPrice !== undefined &&
      Number(values.minPrice) > Number(values.maxPrice)
    ) {
      setFilterError(
        "Minimum price cannot be greater than maximum price."
      );
      return;
    }

    setFilterError("");
    setError("");
    setLoading(true);
    setFilters(values);
  }

  function resetFilters() {
    setFilterError("");
    setError("");
    setLoading(true);
    setFilters({});
  }

  return (
    <section className="container">
      <h1>Travel Packages</h1>

      <form
        className="filters"
        onSubmit={handleFilter}
        onReset={resetFilters}
      >
        <label>
          Search
          <input
            type="search"
            name="search"
            placeholder="Search packages..."
          />
        </label>

        <label>
          Destination
          <select name="destinationId">
            <option value="">All destinations</option>

            {destinations.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </label>

        <label>
          Category
          <select name="categoryId">
            <option value="">All categories</option>

            {categories.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </label>

        <label>
          Minimum price
          <input
            type="number"
            name="minPrice"
            min="0"
            step="0.01"
          />
        </label>

        <label>
          Maximum price
          <input
            type="number"
            name="maxPrice"
            min="0"
            step="0.01"
          />
        </label>

        <label>
          Departure date
          <input type="date" name="startDate" />
        </label>

        <button type="submit" className="button">
          Filter packages
        </button>

        <button type="reset" className="button secondary">
          Clear filters
        </button>
      </form>

      {optionsError && <p>{optionsError}</p>}

      {filterError && (
        <p className="error" role="alert">{filterError}</p>
      )}

      {loading && <p>Loading...</p>}

      {error && <p className="error" role="alert">{error}</p>}

      {!loading && !error && (
        <>
          <p>Packages found: {packages.length}</p>

          {packages.length === 0 && (
            <p>No packages found.</p>
          )}

          <div className="cards-grid">
            {packages.map((item) => (
              <article className="travel-card" key={item.id}>
                {item.destination?.imageUrl && (
                  <img
                    src={item.destination.imageUrl}
                    alt={item.title}
                    loading="lazy"
                    onError={handleImageError}
                  />
                )}

                <div className="card-content">
                  <h2>{item.title}</h2>

                  <p>{item.description}</p>

                  <p>
                    Destination: {item.destination?.name}
                  </p>

                  <p>
                    Price: {Number(item.price).toFixed(2)}
                  </p>

                  <p>
                    Available seats: {item.availableSeats}
                  </p>

                  <Link
                    to={`/packages/${item.id}`}
                    className="button"
                  >
                    View details
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </>
      )}
    </section>
  );
}

export default Packages;