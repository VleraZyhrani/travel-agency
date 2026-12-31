import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import api from "../api/axios";

function PackageDetails() {
  const { id } = useParams();
  const [result, setResult] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    const config = { signal: controller.signal };

    Promise.all([
      api.get(`/packages/${id}`, config),
      api.get("/hotels", config),
      api.get("/flights", config)
    ])
      .then(([packageResponse, hotelResponse, flightResponse]) => {
        setResult({
          id,
          packageData: packageResponse.data,
          hotels: hotelResponse.data.filter(
            (hotel) => hotel.packageId === Number(id)
          ),
          flights: flightResponse.data.filter(
            (flight) => flight.packageId === Number(id)
          )
        });
      })
      .catch((err) => {
        if (!controller.signal.aborted) {
          setResult({
            id,
            error:
              err.response?.data?.error ||
              "Gabim gjatë marrjes së detajeve!"
          });
        }
      });

    return () => controller.abort();
  }, [id]);

  if (!result || result.id !== id) {
    return <p className="container">Duke u ngarkuar...</p>;
  }

  if (result.error) {
    return (
      <section className="container">
        <p className="error">{result.error}</p>
        <Link to="/paketat">Kthehu te paketat</Link>
      </section>
    );
  }

  const { packageData, hotels, flights } = result;

  function formatDate(value) {
    return new Date(value).toLocaleDateString("sq-AL", {
      timeZone: "UTC"
    });
  }

  return (
    <section className="container">
      <Link to="/paketat">← Kthehu te paketat</Link>

      <h1>{packageData.title}</h1>

      {packageData.destination?.imageUrl && (
        <img
          className="details-image"
          src={packageData.destination.imageUrl}
          alt={packageData.title}
        />
      )}

      <p>{packageData.description}</p>

      <div className="details-box">
        <p>Destinacioni: {packageData.destination?.name}</p>

        <p>
          Kategoria: {packageData.category?.name || "Pa kategori"}
        </p>

        <p>
          Çmimi për person: {Number(packageData.price).toFixed(2)}
        </p>

        <p>Data e nisjes: {formatDate(packageData.startDate)}</p>
        <p>Data e kthimit: {formatDate(packageData.endDate)}</p>

        <p>
          Kohëzgjatja: {packageData.durationDays ?? "E papërcaktuar"}
        </p>

        <p>Vende të lira: {packageData.availableSeats}</p>
      </div>

      <h2>Hotelet</h2>

      {hotels.length === 0 && <p>Nuk ka hotele të regjistruara.</p>}

      <div className="cards-grid">
        {hotels.map((hotel) => (
          <article className="details-box" key={hotel.id}>
            <h3>{hotel.name}</h3>
            <p>Qyteti: {hotel.city}</p>
            <p>Adresa: {hotel.address}</p>
            <p>
              Çmimi për natë: {Number(hotel.nightlyPrice).toFixed(2)}
            </p>
            <p>Dhoma të lira: {hotel.availableRooms}</p>
          </article>
        ))}
      </div>

      <h2>Fluturimet</h2>

      {flights.length === 0 && (
        <p>Nuk ka fluturime të regjistruara.</p>
      )}

      <div className="cards-grid">
        {flights.map((flight) => (
          <article className="details-box" key={flight.id}>
            <h3>{flight.airline}</h3>
            <p>Numri i fluturimit: {flight.flightNumber}</p>

            <p>
              {flight.departureAirport} → {flight.arrivalAirport}
            </p>

            <p>
              Nisja: {new Date(flight.departureTime)
                .toLocaleString("sq-AL")}
            </p>

            <p>
              Mbërritja: {new Date(flight.arrivalTime)
                .toLocaleString("sq-AL")}
            </p>
          </article>
        ))}
      </div>
    </section>
  );
}

export default PackageDetails;