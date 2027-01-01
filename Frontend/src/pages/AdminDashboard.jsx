import { useEffect, useState } from "react";
import {
  Package,
  CalendarDays,
  CreditCard,
  Users,
  Trash2,
  CheckCircle,
  XCircle
} from "lucide-react";

import { useAuth } from "../context/useAuth";
import api from "../api/axios";

function toArray(payload) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
}

function AdminDashboard() {
  const { user } = useAuth();

  const [activeTab, setActiveTab] = useState("stats");
  const [packages, setPackages] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [payments, setPayments] = useState([]);
  const [users, setUsers] = useState([]);
  const [destinations, setDestinations] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [busyId, setBusyId] = useState(null);

  const [newPkg, setNewPkg] = useState({
    title: "",
    description: "",
    price: "",
    availableSeats: "10",
    destinationId: ""
  });

  async function loadAll(signal) {
    const [pkgRes, bookRes, payRes, userRes, destRes] = await Promise.allSettled([
      api.get("/packages", { signal }),
      api.get("/bookings", { signal }),
      api.get("/payments", { signal }),
      api.get("/users", { signal }),
      api.get("/destinations", { signal })
    ]);

    const pkgList = pkgRes.status === "fulfilled" ? toArray(pkgRes.value.data) : [];
    const bookList = bookRes.status === "fulfilled" ? toArray(bookRes.value.data) : [];
    const payList = payRes.status === "fulfilled" ? toArray(payRes.value.data) : [];
    const userList = userRes.status === "fulfilled" ? toArray(userRes.value.data) : [];
    const destList = destRes.status === "fulfilled" ? toArray(destRes.value.data) : [];

    setPackages(pkgList);
    setBookings(bookList);
    setPayments(payList);
    setUsers(userList);
    setDestinations(destList);

    if ([pkgRes, bookRes, payRes, userRes, destRes].some((result) => result.status === "rejected")) {
      setError("Gabim gjatë ngarkimit të të dhënave!");
    } else {
      setError("");
    }

    if (destList.length > 0) {
      setNewPkg((prev) => ({
        ...prev,
        destinationId: prev.destinationId || String(destList[0].id)
      }));
    }
  }

  useEffect(() => {
    const controller = new AbortController();

    loadAll(controller.signal)
      .catch((err) => {
        if (!controller.signal.aborted) {
          setError(
            err.response?.data?.message ||
              err.response?.data?.error ||
              "Gabim gjatë ngarkimit të të dhënave!"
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

  async function handleBookingStatus(bookingId, status) {
    setFeedback("");
    setError("");
    setBusyId(bookingId);

    try {
      await api.put(`/bookings/${bookingId}`, { status });
      setFeedback(`Rezervimi #${bookingId} u kalua në ${status}.`);
      await loadAll();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.response?.data?.error ||
          "Gabim gjatë përditësimit të statusit!"
      );
    } finally {
      setBusyId(null);
    }
  }

  async function handleCreatePackage(event) {
    event.preventDefault();
    setFeedback("");
    setError("");
    setBusyId("create-pkg");

    try {
      await api.post("/packages", {
        title: newPkg.title.trim(),
        description: newPkg.description.trim(),
        price: Number(newPkg.price),
        availableSeats: Number(newPkg.availableSeats),
        destinationId: Number(newPkg.destinationId)
      });

      setNewPkg((prev) => ({
        ...prev,
        title: "",
        description: "",
        price: "",
        availableSeats: "10"
      }));
      setFeedback("Paketa e re u shtua me sukses.");
      await loadAll();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.response?.data?.error ||
          "Gabim gjatë krijimit të paketës!"
      );
    } finally {
      setBusyId(null);
    }
  }

  async function handleDeletePackage(packageId) {
    setFeedback("");
    setError("");
    setBusyId(packageId);

    try {
      await api.delete(`/packages/${packageId}`);
      setFeedback(`Paketa #${packageId} u fshi.`);
      await loadAll();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.response?.data?.error ||
          "Gabim gjatë fshirjes së paketës!"
      );
    } finally {
      setBusyId(null);
    }
  }

  const totalRevenue = payments
    .filter((p) => p.status === "COMPLETED" || p.status === "PAID")
    .reduce((sum, p) => sum + Number(p.amount || 0), 0);

  const statistics = [
    { title: "Paketa", value: packages.length, Icon: Package },
    { title: "Rezervime", value: bookings.length, Icon: CalendarDays },
    { title: "Pagesa", value: payments.length, Icon: CreditCard },
    { title: "Përdorues", value: users.length, Icon: Users }
  ];

  return (
    <section className="container">
      <h1>Paneli i Administrimit</h1>
      <p>Mirë se vini, {user?.fullName || "Admin"}.</p>

      <div className="hero-actions" style={{ justifyContent: "flex-start", marginBottom: "24px" }}>
        <button
          type="button"
          className={`button ${activeTab === "stats" ? "" : "secondary"}`}
          onClick={() => setActiveTab("stats")}
        >
          Statistika
        </button>
        <button
          type="button"
          className={`button ${activeTab === "bookings" ? "" : "secondary"}`}
          onClick={() => setActiveTab("bookings")}
        >
          Rezervimet ({bookings.length})
        </button>
        <button
          type="button"
          className={`button ${activeTab === "packages" ? "" : "secondary"}`}
          onClick={() => setActiveTab("packages")}
        >
          Paketat ({packages.length})
        </button>
      </div>

      {loading && <p>Duke u ngarkuar...</p>}
      {error && <p className="error" role="alert">{error}</p>}
      {feedback && <p className="success" role="status">{feedback}</p>}

      {!loading && activeTab === "stats" && (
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

          <div className="details-box" style={{ marginTop: "24px" }}>
            <h3>Përmbledhje financiare</h3>
            <p>
              <strong>Të ardhura të konfirmuara nga pagesat:</strong>{" "}
              {totalRevenue.toFixed(2)} €
            </p>
          </div>
        </>
      )}

      {!loading && activeTab === "bookings" && (
        <div className="cards-grid">
          {bookings.length === 0 ? (
            <p>Nuk ka rezervime.</p>
          ) : (
            bookings.map((booking) => {
              const isCancelled = booking.status === "CANCELLED";
              const isConfirmed = booking.status === "CONFIRMED";
              const isBusy = busyId === booking.id;

              return (
                <article className="details-box" key={booking.id}>
                  <h3>{booking.package?.title || `Rezervimi #${booking.id}`}</h3>
                  <p><strong>Klienti:</strong> {booking.user?.fullName || booking.userId}</p>
                  <p><strong>Statusi:</strong> {booking.status}</p>
                  <p><strong>Vende:</strong> {booking.numberOfSeats ?? booking.seats ?? 1}</p>
                  {booking.totalPrice !== undefined && (
                    <p><strong>Totali:</strong> {Number(booking.totalPrice).toFixed(2)} €</p>
                  )}

                  <div className="hero-actions" style={{ justifyContent: "flex-start", marginTop: "12px" }}>
                    <button
                      type="button"
                      className="button"
                      disabled={isBusy || isConfirmed || isCancelled}
                      onClick={() => handleBookingStatus(booking.id, "CONFIRMED")}
                    >
                      <CheckCircle size={16} /> Konfirmo
                    </button>
                    <button
                      type="button"
                      className="button secondary"
                      disabled={isBusy || isCancelled}
                      onClick={() => handleBookingStatus(booking.id, "CANCELLED")}
                    >
                      <XCircle size={16} /> Anulo
                    </button>
                  </div>
                </article>
              );
            })
          )}
        </div>
      )}

      {!loading && activeTab === "packages" && (
        <>
          <form className="details-box auth-form" onSubmit={handleCreatePackage} style={{ marginBottom: "24px" }}>
            <h3>Shto paketë të re</h3>
            <label>
              Titulli
              <input
                type="text"
                value={newPkg.title}
                onChange={(e) => setNewPkg({ ...newPkg, title: e.target.value })}
                required
              />
            </label>
            <label>
              Përshkrimi
              <input
                type="text"
                value={newPkg.description}
                onChange={(e) => setNewPkg({ ...newPkg, description: e.target.value })}
                required
              />
            </label>
            <label>
              Çmimi (€)
              <input
                type="number"
                min="1"
                step="0.01"
                value={newPkg.price}
                onChange={(e) => setNewPkg({ ...newPkg, price: e.target.value })}
                required
              />
            </label>
            <label>
              Vende të lira
              <input
                type="number"
                min="1"
                value={newPkg.availableSeats}
                onChange={(e) => setNewPkg({ ...newPkg, availableSeats: e.target.value })}
                required
              />
            </label>
            {destinations.length > 0 && (
              <label>
                Destinacioni
                <select
                  value={newPkg.destinationId}
                  onChange={(e) => setNewPkg({ ...newPkg, destinationId: e.target.value })}
                >
                  {destinations.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <button type="submit" className="button" disabled={busyId === "create-pkg"}>
              {busyId === "create-pkg" ? "Duke ruajtur..." : "Shto paketën"}
            </button>
          </form>

          <div className="cards-grid">
            {packages.map((pkg) => (
              <article className="details-box" key={pkg.id}>
                <h3>{pkg.title}</h3>
                <p><strong>Çmimi:</strong> {Number(pkg.price).toFixed(2)} €</p>
                <p><strong>Vende të lira:</strong> {pkg.availableSeats}</p>
                <button
                  type="button"
                  className="button secondary"
                  disabled={busyId === pkg.id}
                  onClick={() => handleDeletePackage(pkg.id)}
                >
                  <Trash2 size={16} /> Fshij
                </button>
              </article>
            ))}
          </div>
        </>
      )}
    </section>
  );
}

export default AdminDashboard;