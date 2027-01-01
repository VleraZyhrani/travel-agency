import { useEffect, useState } from "react";
import api from "../api/axios";

function handleImageError(event) {
  event.currentTarget.onerror = null;
  event.currentTarget.src = "/images/placeholder-travel.svg";
}

function CatalogPage({ type }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const isPackage = type === "packages";

  useEffect(() => {
    const controller = new AbortController();

    async function fetchData() {
      try {
        setLoading(true);
        setError("");

        const response = await api.get(`/${type}`, {
          signal: controller.signal
        });

        setItems(response.data);
      } catch (err) {
        if (controller.signal.aborted) return;

        setError(
          err.response?.data?.error ||
          "Could not connect to the server."
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    fetchData();

    return () => controller.abort();
  }, [type]);

  return (
    <section className="container">
      <h1>
        {isPackage ? "Travel Packages" : "Destinations"}
      </h1>

      {loading && <p>Loading...</p>}

      {error && <p className="error" role="alert">{error}</p>}

      {!loading && !error && items.length === 0 && (
        <p>No data is available at the moment.</p>
      )}

      {!loading && !error && (
        <div className="cards-grid">
          {items.map((item) => {
            const imageUrl = isPackage
              ? item.destination?.imageUrl
              : item.imageUrl;

            return (
              <article className="travel-card" key={item.id}>
                {imageUrl && (
                  <img
                    src={imageUrl}
                    alt={isPackage ? item.title : item.name}
                    loading="lazy"
                    onError={handleImageError}
                  />
                )}

                <div className="card-content">
                  <h2>
                    {isPackage ? item.title : item.name}
                  </h2>

                  <p>{item.description}</p>

                  {isPackage ? (
                    <>
                      <p>Destination: {item.destination?.name}</p>

                      <p>
                        Price: {Number(item.price).toFixed(2)}
                      </p>

                      <p>Available seats: {item.availableSeats}</p>
                    </>
                  ) : (
                    <p>Country: {item.country}</p>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default CatalogPage;