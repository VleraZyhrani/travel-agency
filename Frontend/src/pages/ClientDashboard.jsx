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

  useEffect(() => {
    const controller = new AbortController();

    api.get("/bookings", {
      signal: controller.signal
    })
      .then((response) => {
        setBookings(response.data);
      })
      .catch((err) => {
        if (!controller.signal.aborted) {
          setError(
            err.response?.data?.message ||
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

  const statistics = [
    {
      title: "Rezervimet gjithsej",
      value: bookings.length,
      Icon: CalendarDays
    },
    {
      title: "Në pritje",
      value: bookings.filter(
        (item) => item.status === "PENDING"
      ).length,
      Icon: Clock
    },
    {
      title: "Të konfirmuara",
      value: bookings.filter(
        (item) => item.status === "CONFIRMED"
      ).length,
      Icon: CheckCircle
    },
    {
      title: "Të anuluara",
      value: bookings.filter(
        (item) => item.status === "CANCELLED"
      ).length,
      Icon: XCircle
    }
  ];

  return (
    <section className="container">
      <h1>Mirë se vini, {user.fullName}!</h1>

      <p>Paneli personal i klientit.</p>

      {loading && <p>Duke u ngarkuar...</p>}

      {error && (
        <p className="error" role="alert">{error}</p>
      )}

      {!loading && !error && (
        <div className="dashboard-grid">
          {statistics.map(({ title, value, Icon }) => (
            <article className="stat-card" key={title}>
              <Icon size={28} />
              <h2>{value}</h2>
              <p>{title}</p>
            </article>
          ))}
        </div>
      )}

      <Link to="/paketat" className="button">
        Eksploro paketat turistike
      </Link>
    </section>
  );
}

export default ClientDashboard;