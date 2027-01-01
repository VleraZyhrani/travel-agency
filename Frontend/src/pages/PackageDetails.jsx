import { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import api from "../api/axios";

function PackageDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();

  const [result, setResult] = useState(null);
  const [seats, setSeats] = useState(1);
  const [bookingLoading, setBookingLoading] = useState(false);
  const [bookingError, setBookingError] = useState("");
  const [bookingSuccess, setBookingSuccess] = useState("");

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

  async function handleBooking(event) {
    event.preventDefault();
    setBookingError("");
    setBookingSuccess("");

    if (!isAuthenticated || !user) {
      navigate("/login");
      return;
    }

    const numSeats = Number(seats);
    if (!Number.isInteger(numSeats) || numSeats < 1) {
      setBookingError("Numri i personave duhet të jetë së paku 1.");
      return;
    }

    if (numSeats > packageData.availableSeats) {
      setBookingError(
        `Nuk ka mjaft vende të lira (maksimumi ${packageData.availableSeats}).`
      );
      return;
    }

    setBookingLoading(true);
    try {
      await api.post("/bookings", {
        packageId: Number(id),
        numberOfSeats: numSeats
      });

      setBookingSuccess("Rezervimi u krye me sukses!");
      setTimeout(() => navigate("/llogaria"), 1000);
    } catch (err) {
      setBookingError(
        err.response?.data?.message ||
          err.response?.data?.error ||
          "Gabim gjatë krijimit të rezervimit!"
      );
    } finally {
      setBookingLoading(false);
    }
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

      <div className="details-box">
        <h2>Rezervo këtë paketë</h2>

        {packageData.availableSeats <= 0 ? (
          <p className="error">Nuk ka më vende të lira për këtë paketë.</p>
        ) : !isAuthenticated ? (
          <p>
            Për të rezervuar, ju lutem{" "}
            <Link to="/login">
              <strong>kyçuni në llogari</strong>
            </Link>
            .
          </p>
        ) : (
          <form className="auth-form" onSubmit={handleBooking}>
            <label htmlFor="booking-seats">Numri i personave</label>
            <input
              id="booking-seats"
              type="number"
              min="1"
              max={packageData.availableSeats}
              value={seats}
              onChange={(e) => setSeats(e.target.value)}
              required
            />

            <p>
              <strong>
                Totali:{" "}
                {(Number(packageData.price) * Number(seats || 0)).toFixed(2)} €
              </strong>
            </p>

            {bookingError && (
              <p className="error" role="alert">
                {bookingError}
              </p>
            )}
            {bookingSuccess && (
              <p className="success" role="status">
                {bookingSuccess}
              </p>
            )}

            <button
              type="submit"
              className="button"
              disabled={bookingLoading}
            >
              {bookingLoading ? "Duke rezervuar..." : "Konfirmo rezervimin"}
            </button>
          </form>
        )}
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
              Nisja:{" "}
              {new Date(flight.departureTime).toLocaleString("sq-AL")}
            </p>

            <p>
              Mbërritja:{" "}
              {new Date(flight.arrivalTime).toLocaleString("sq-AL")}
            </p>
          </article>
        ))}
      </div>
    </section>
  );
}

export default PackageDetails;