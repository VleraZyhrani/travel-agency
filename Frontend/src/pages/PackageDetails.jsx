import { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import api from "../api/axios";

function handleImageError(event) {
  event.currentTarget.onerror = null;
  event.currentTarget.src = "/images/placeholder-travel.svg";
}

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
              "Could not load package details."
          });
        }
      });

    return () => controller.abort();
  }, [id]);

  if (!result || result.id !== id) {
    return <p className="container">Loading...</p>;
  }

  if (result.error) {
    return (
      <section className="container">
        <p className="error">{result.error}</p>
        <Link to="/packages">Back to packages</Link>
      </section>
    );
  }

  const { packageData, hotels, flights } = result;

  function formatDate(value) {
    return new Date(value).toLocaleDateString("en-US", {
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
      setBookingError("At least one person is required.");
      return;
    }

    if (numSeats > packageData.availableSeats) {
      setBookingError(
        `Not enough available seats (maximum ${packageData.availableSeats}).`
      );
      return;
    }

    setBookingLoading(true);
    try {
      await api.post("/bookings", {
        packageId: Number(id),
        numberOfSeats: numSeats
      });

      setBookingSuccess("Booking completed successfully!");
      setTimeout(() => navigate("/account"), 1000);
    } catch (err) {
      setBookingError(
        err.response?.data?.message ||
          err.response?.data?.error ||
          "Could not create the booking."
      );
    } finally {
      setBookingLoading(false);
    }
  }

  return (
    <section className="container">
      <Link to="/packages">← Back to packages</Link>

      <h1>{packageData.title}</h1>

      {packageData.destination?.imageUrl && (
        <img
          className="details-image"
          src={packageData.destination.imageUrl}
          alt={packageData.title}
          onError={handleImageError}
        />
      )}

      <p>{packageData.description}</p>

      <div className="details-box">
        <p>Destination: {packageData.destination?.name}</p>

        <p>
          Category: {packageData.category?.name || "No category"}
        </p>

        <p>
          Price per person: {Number(packageData.price).toFixed(2)}
        </p>

        <p>Departure date: {formatDate(packageData.startDate)}</p>
        <p>Return date: {formatDate(packageData.endDate)}</p>

        <p>
          Duration: {packageData.durationDays ? `${packageData.durationDays} days` : "Not specified"}
        </p>

        <p>Available seats: {packageData.availableSeats}</p>
      </div>

      <div className="details-box">
        <h2>Book this package</h2>

        {packageData.availableSeats <= 0 ? (
          <p className="error">No seats are currently available for this package.</p>
        ) : !isAuthenticated ? (
          <p>
            To make a booking, please{" "}
            <Link to="/login">
              <strong>sign in</strong>
            </Link>
            .
          </p>
        ) : (
          <form className="auth-form" onSubmit={handleBooking}>
            <label htmlFor="booking-seats">Number of people</label>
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
                Total:{" "}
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
              {bookingLoading ? "Booking..." : "Confirm booking"}
            </button>
          </form>
        )}
      </div>

      <h2>Hotels</h2>

      {hotels.length === 0 && <p>No hotels have been added.</p>}

      <div className="cards-grid">
        {hotels.map((hotel) => (
          <article className="details-box" key={hotel.id}>
            <h3>{hotel.name}</h3>
            <p>City: {hotel.city}</p>
            <p>Address: {hotel.address}</p>
            <p>
              Nightly price: {Number(hotel.nightlyPrice).toFixed(2)}
            </p>
            <p>Available rooms: {hotel.availableRooms}</p>
          </article>
        ))}
      </div>

      <h2>Flights</h2>

      {flights.length === 0 && (
        <p>No flights have been added.</p>
      )}

      <div className="cards-grid">
        {flights.map((flight) => (
          <article className="details-box" key={flight.id}>
            <h3>{flight.airline}</h3>
            <p>Flight number: {flight.flightNumber}</p>

            <p>
              {flight.departureAirport} → {flight.arrivalAirport}
            </p>

            <p>
              Departure:{" "}
              {new Date(flight.departureTime).toLocaleString("en-US")}
            </p>

            <p>
              Arrival:{" "}
              {new Date(flight.arrivalTime).toLocaleString("en-US")}
            </p>
          </article>
        ))}
      </div>
    </section>
  );
}

export default PackageDetails;