import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";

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
          setOptionsError("Filtrat nuk u ngarkuan plotësisht.");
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
            "Gabim gjatë marrjes së paketave!"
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
        "Çmimi minimal nuk mund të jetë më i madh se maksimal!"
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
      <h1>Paketat turistike</h1>

      <form
        className="filters"
        onSubmit={handleFilter}
        onReset={resetFilters}
      >
        <label>
          Kërko
          <input
            type="search"
            name="search"
            placeholder="Kërko paketën..."
          />
        </label>

        <label>
          Destinacioni
          <select name="destinationId">
            <option value="">Të gjitha destinacionet</option>

            {destinations.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </label>

        <label>
          Kategoria
          <select name="categoryId">
            <option value="">Të gjitha kategoritë</option>

            {categories.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </label>

        <label>
          Çmimi minimal
          <input
            type="number"
            name="minPrice"
            min="0"
            step="0.01"
          />
        </label>

        <label>
          Çmimi maksimal
          <input
            type="number"
            name="maxPrice"
            min="0"
            step="0.01"
          />
        </label>

        <label>
          Data e nisjes
          <input type="date" name="startDate" />
        </label>

        <button type="submit" className="button">
          Filtro paketat
        </button>

        <button type="reset" className="button secondary">
          Pastro filtrat
        </button>
      </form>

      {optionsError && <p>{optionsError}</p>}

      {filterError && (
        <p className="error" role="alert">{filterError}</p>
      )}

      {loading && <p>Duke u ngarkuar...</p>}

      {error && <p className="error" role="alert">{error}</p>}

      {!loading && !error && (
        <>
          <p>Paketa të gjetura: {packages.length}</p>

          {packages.length === 0 && (
            <p>Nuk u gjet asnjë paketë.</p>
          )}

          <div className="cards-grid">
            {packages.map((item) => (
              <article className="travel-card" key={item.id}>
                {item.destination?.imageUrl && (
                  <img
                    src={item.destination.imageUrl}
                    alt={item.title}
                    loading="lazy"
                  />
                )}

                <div className="card-content">
                  <h2>{item.title}</h2>

                  <p>{item.description}</p>

                  <p>
                    Destinacioni: {item.destination?.name}
                  </p>

                  <p>
                    Çmimi: {Number(item.price).toFixed(2)}
                  </p>

                  <p>
                    Vende të lira: {item.availableSeats}
                  </p>

                  <Link
                    to={`/paketat/${item.id}`}
                    className="button"
                  >
                    Shiko detajet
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