import { useEffect, useState } from "react";
import {
  Users,
  MapPin,
  Package,
  CalendarDays
} from "lucide-react";

import { useAuth } from "../context/useAuth";
import api from "../api/axios";

function AdminDashboard() {
  const { user } = useAuth();

  const [statistics, setStatistics] = useState({
    users: 0,
    destinations: 0,
    packages: 0,
    bookings: 0
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    const config = {
      signal: controller.signal
    };

    Promise.all([
      api.get("/users", config),
      api.get("/destinations", config),
      api.get("/packages", config),
      api.get("/bookings", config)
    ])
      .then(([users, destinations, packages, bookings]) => {
        setStatistics({
          users: users.data.length,
          destinations: destinations.data.length,
          packages: packages.data.length,
          bookings: bookings.data.length
        });
      })
      .catch((err) => {
        if (!controller.signal.aborted) {
          setError(
            err.response?.data?.message ||
            "Gabim gjatë marrjes së statistikave!"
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

  const cards = [
    {
      title: "Përdoruesit",
      value: statistics.users,
      Icon: Users
    },
    {
      title: "Destinacionet",
      value: statistics.destinations,
      Icon: MapPin
    },
    {
      title: "Paketat turistike",
      value: statistics.packages,
      Icon: Package
    },
    {
      title: "Rezervimet",
      value: statistics.bookings,
      Icon: CalendarDays
    }
  ];

  return (
    <section className="container">
      <h1>Paneli i administratorit</h1>

      <p>Mirë se vini, {user.fullName}!</p>

      {loading && <p>Duke u ngarkuar statistikat...</p>}

      {error && (
        <p className="error" role="alert">{error}</p>
      )}

      {!loading && !error && (
        <div className="dashboard-grid">
          {cards.map(({ title, value, Icon }) => (
            <article className="stat-card" key={title}>
              <Icon size={28} />
              <h2>{value}</h2>
              <p>{title}</p>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

export default AdminDashboard;