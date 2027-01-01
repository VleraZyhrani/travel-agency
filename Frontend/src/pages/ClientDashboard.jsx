import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  CalendarDays,
  Clock,
  CheckCircle,
  XCircle
} from "lucide-react";

import { useAuth } from "../context/useAuth";
import api from "../api/axios";

function ClientDashboard() {
  const { user } = useAuth();

  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [actionSuccess, setActionSuccess] = useState("");
  const [busyId, setBusyId] = useState(null);

  async function loadBookings(signal) {
    const response = await api.get("/bookings", { signal });
    const data = Array.isArray(response.data)
      ? response.data
      : response.data?.data || [];
    setBookings(data);
  }

  useEffect(() => {
    const controller = new AbortController();

    loadBookings(controller.signal)
      .catch((err) => {
        if (!controller.signal.aborted) {
          setError(
            err.response?.data?.message ||
              err.response?.data?.error ||
              "Gabim gjatë marrjes së rezervimeve!"
          );
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, []);

  async function handlePay(booking) {
    setActionError("");
    setActionSuccess("");
    setBusyId(booking.id);

    try {
      await api.post("/payments", {
        bookingId: booking.id,
        amount: Number(booking.totalPrice ?? booking.package?.price ?? 0),
        method: "CARD"
      });

      setActionSuccess(`Pagesa për rezervimin #${booking.id} u krye!`);
      await loadBookings();
    } catch (err) {
      setActionError(
        err.response?.data?.message ||
          err.response?.data?.error ||
          "Gabim gjatë regjistrimit të pagesës!"
      );
    } finally {
      setBusyId(null);
    }
  }

 async function handleCancel(booking) {
    setActionError("");
    setActionSuccess("");
    setBusyId(booking.id);

    try {
      await api.put(`/bookings/${booking.id}`, { status: "CANCELLED" });

      setActionSuccess(`Rezervimi #${booking.id} u anulua.`);
      await loadBookings();
    } catch (err) {
      setActionError(
        err.response?.data?.message ||
          err.response?.data?.error ||
          "Gabim gjatë anulimit të rezervimit!"
      );
    } finally {
      setBusyId(null);
    }
  }

  const statistics = [
    {
      title: "Rezervimet gjithsej",
      value: bookings.length,
      Icon: CalendarDays
    },
    {
      title: "Në pritje",
      value: bookings.filter((item) => item.status === "PENDING").length,
      Icon: Clock
    },
    {
      title: "Të konfirmuara",
      value: bookings.filter((item) => item.status === "CONFIRMED").length,
      Icon: CheckCircle
    },
    {
      title: "Të anuluara",
      value: bookings.filter((item) => item.status === "CANCELLED").length,
      Icon: XCircle
    }
  ];

  return (
    <section className="container">
      <h1>Mirë se vini, {user.fullName}!</h1>

      <p>Paneli personal i klientit.</p>

      {loading && <p>Duke u ngarkuar...</p>}

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}

      {actionError && (
        <p className="error" role="alert">
          {actionError}
        </p>
      )}

      {actionSuccess && (
        <p className="success" role="status">
          {actionSuccess}
        </p>
      )}

      {!loading && !error && (
        <>
          <div className="dashboard-grid">
            {statistics.map(({ title, value, Icon }) => (
              <article className="stat-card" key={title}>
                <Icon size={28} />
                <h2>{value}</h2>
                <p>{title}</p>
              </article>
            ))}
          </div>

          <h2 style={{ marginTop: "40px" }}>Rezervimet e mia</h2>

          {bookings.length === 0 ? (
            <p>Nuk keni ende asnjë rezervim.</p>
          ) : (
            <div className="cards-grid" style={{ marginBottom: "24px" }}>
              {bookings.map((booking) => (
                <article className="details-box" key={booking.id}>
                  <h3>
                    {booking.package?.title || `Rezervimi #${booking.id}`}
                  </h3>
                  <p>
                    <strong>Statusi:</strong> {booking.status}
                  </p>
                  <p>
                    <strong>Vende:</strong>{" "}
                    {booking.numberOfSeats ?? booking.seats ?? 1}
                  </p>
                  {booking.totalPrice !== undefined && (
                    <p>
                      <strong>Totali:</strong>{" "}
                      {Number(booking.totalPrice).toFixed(2)} €
                    </p>
                  )}
                  <p>
                    <strong>Data:</strong>{" "}
                    {booking.bookingDate
                      ? new Date(booking.bookingDate).toLocaleDateString(
                          "sq-AL"
                        )
                      : "—"}
                  </p>

                  {booking.status === "PENDING" && (
                    <div className="hero-actions" style={{ justifyContent: "flex-start", marginTop: "16px" }}>
                      <button
                        type="button"
                        className="button"
                        disabled={busyId === booking.id}
                        onClick={() => handlePay(booking)}
                      >
                        {busyId === booking.id ? "Duke u procesuar..." : "Paguaj"}
                      </button>

                      <button
                        type="button"
                        className="button secondary"
                        disabled={busyId === booking.id}
                        onClick={() => handleCancel(booking)}
                      >
                        Anulo
                      </button>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </>
      )}

      <Link to="/paketat" className="button">
        Eksploro paketat turistike
      </Link>
    </section>
  );
}

export default ClientDashboard;