import { useEffect, useMemo, useState } from "react";
import api from "../api/axios";
import DestinationCard from "../components/DestinationCard";

function handleImageError(event) {
  event.currentTarget.onerror = null;
  event.currentTarget.src = "/images/placeholder-travel.svg";
}

function CatalogPage({ type }) {
  const [items, setItems] = useState([]);
  const [packages, setPackages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [category, setCategory] = useState("All");

  const isPackage = type === "packages";
  const categoryFilters = ["All", "City Break", "Coastal", "Alpine & Lake", "Cultural"];
  const minimumPrices = useMemo(() => {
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

  const filteredItems = useMemo(() => {
    if (isPackage || category === "All") return items;
    const regionMap = {
      Coastal: "Beach & Resort",
      "Alpine & Lake": "Adventure"
    };
    return items.filter((item) => {
      const region = item.region || (
        ["Milan", "Rome", "Paris", "Barcelona", "London", "Amsterdam", "Prague", "Lisbon", "Vienna"].includes(item.name)
          ? "City Break"
          : ["Antalya", "Saranda", "Bodrum", "Santorini", "Zakynthos", "Dubrovnik", "Amalfi"].includes(item.name)
            ? "Beach & Resort"
            : ["Zurich", "Zermatt", "St Anton", "Val Gardena", "Crans Montana", "St Moritz"].includes(item.name)
              ? "Adventure"
              : "Cultural"
      );
      return region === (regionMap[category] || category);
    });
  }, [category, isPackage, items]);

  useEffect(() => {
    const controller = new AbortController();

    async function fetchData() {
      try {
        setLoading(true);
        setError("");

        const [response, packageResponse] = await Promise.all([
          api.get(`/${type}`, { signal: controller.signal }),
          type === "destinations"
            ? api.get("/packages", { signal: controller.signal })
            : Promise.resolve({ data: [] })
        ]);

        setItems(response.data);
        setPackages(Array.isArray(packageResponse.data) ? packageResponse.data : packageResponse.data?.data || []);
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
    <section className="catalog-page">
      <header className="page-header">
        <p className="eyebrow">DIMO travel / Destinations</p>
        <h1>Explore Destinations</h1>
        <p>Discover curated travel packages across Europe and the Mediterranean.</p>
      </header>

      {loading && <p>Loading...</p>}

      {error && <p className="error" role="alert">{error}</p>}

      {!loading && !error && filteredItems.length === 0 && (
        <p>No data is available at the moment.</p>
      )}

      {!loading && !error && (
        <>
          <div className="category-pills destination-pills" aria-label="Destination filters">
            {categoryFilters.map((filter) => (
              <button
                type="button"
                key={filter}
                className={category === filter ? "active" : ""}
                onClick={() => setCategory(filter)}
              >
                {filter}
              </button>
            ))}
          </div>

          <div className="destination-grid">
          {filteredItems.map((item) => {
            const imageUrl = isPackage
              ? item.destination?.imageUrl
              : item.imageUrl;

            if (!isPackage) {
              return (
                <DestinationCard
                  item={item}
                  startingPrice={minimumPrices[item.id]}
                  key={item.id}
                />
              );
            }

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
                  <h2>{item.title}</h2>

                  <p>{item.description}</p>

                  <p>Destination: {item.destination?.name}</p>

                  <p>
                    Price: {Number(item.price).toFixed(2)}
                  </p>

                  <p>Available seats: {item.availableSeats}</p>
                </div>
              </article>
            );
          })}
          </div>
        </>
      )}
    </section>
  );
}

export default CatalogPage;