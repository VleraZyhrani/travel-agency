import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "../api/axios";

const CITY_IMAGES = [
  { cities: ["milan", "milano"], image: "/images/milann.jpg" },
  { cities: ["zurich", "zürich"], image: "/images/zurich-where.jpg" },
  { cities: ["zermatt"], image: "/images/zermatt.jpg" },
  { cities: ["st anton", "sankt anton"], image: "/images/st-anton.jpg" },
  { cities: ["val gardena"], image: "/images/val-gardena.jpg" },
  { cities: ["crans", "montana"], image: "/images/crans-montana.jpg" },
  { cities: ["amalfi"], image: "/images/amalfi.jpg" },
  { cities: ["zakynthos"], image: "/images/zakynthos.jpg" },
  { cities: ["dubrovnik"], image: "/images/dubrovnik.jpg" },
  { cities: ["seville", "sevilla"], image: "/images/seville.jpg" },
  { cities: ["st moritz"], image: "/images/st-moritz.jpg" }
];

function cityImage(hotel) {
  const city = String(hotel?.city || "").toLowerCase();
  return CITY_IMAGES.find((entry) => entry.cities.some((name) => city.includes(name)))?.image
    || "/images/placeholder-travel.svg";
}

function hotelStars(hotel) {
  const match = String(hotel?.name || "").match(/([45])★/);
  return match ? Number(match[1]) : null;
}

function HotelDetails() {
  const { id } = useParams();
  const [hotel, setHotel] = useState(null);
  const [activeImage, setActiveImage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function loadHotel() {
      try {
        let response;
        try {
          response = await api.get(`/hotels/${id}`, { signal: controller.signal });
        } catch (singleError) {
          if (singleError.response?.status !== 404) throw singleError;
          const listResponse = await api.get("/hotels", { signal: controller.signal });
          const hotels = Array.isArray(listResponse.data) ? listResponse.data : [];
          response = { data: hotels.find((item) => String(item.id) === String(id)) };
        }

        if (!response.data) throw new Error("Hotel not found");
        setHotel(response.data);
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(err.response?.data?.error || "Could not load hotel details.");
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    loadHotel();
    return () => controller.abort();
  }, [id]);

  const gallery = useMemo(() => {
    if (!hotel) return [];
    const images = [
      hotel.imageUrl,
      ...(Array.isArray(hotel.images) ? hotel.images : [])
    ].filter(Boolean);
    const fallback = cityImage(hotel);
    if (!images.includes(fallback)) images.push(fallback);
    if (!images.includes("/images/placeholder-travel.svg")) images.push("/images/placeholder-travel.svg");
    return [...new Set(images)];
  }, [hotel]);

  if (loading) return <p className="catalog-page">Loading...</p>;
  if (error) return <p className="catalog-page error" role="alert">{error}</p>;
  if (!hotel) return <p className="catalog-page">Hotel not found.</p>;

  return (
    <section className="catalog-page hotel-details-page">
      <nav className="breadcrumb-trail" aria-label="Breadcrumb">
        <Link to="/hotels">Hotels</Link>
        <span>/</span>
        <span>{hotel.name}{hotelStars(hotel) ? ` ${hotelStars(hotel)}★` : ""}</span>
      </nav>

      <div className="hotel-gallery">
        <div className="hotel-gallery-main">
          <img
            src={gallery[activeImage] || "/images/placeholder-travel.svg"}
            alt={`${hotel.name} gallery`}
            onError={(event) => {
              event.currentTarget.onerror = null;
              event.currentTarget.src = "/images/placeholder-travel.svg";
            }}
          />
        </div>
        <div className="hotel-gallery-thumbnails">
          {gallery.map((image, index) => (
            <button
              type="button"
              key={`${image}-${index}`}
              className={activeImage === index ? "active" : ""}
              onClick={() => setActiveImage(index)}
              aria-label={`View hotel photo ${index + 1}`}
            >
              <img
                src={image}
                alt=""
                onError={(event) => {
                  event.currentTarget.onerror = null;
                  event.currentTarget.src = "/images/placeholder-travel.svg";
                }}
              />
            </button>
          ))}
        </div>
      </div>

      <div className="hotel-details-layout">
        <div className="hotel-details-copy">
          <div className="hotel-title-row">
            <h1>{hotel.name}</h1>
            {hotelStars(hotel) && <span>{hotelStars(hotel)}★</span>}
          </div>
          <p className="hotel-location">{hotel.city}{hotel.address ? ` · ${hotel.address}` : ""}</p>
          <p>{hotel.description || "A carefully selected stay combining comfort, character, and a convenient location for exploring your destination."}</p>
          <h2>Practical stay information</h2>
          <ul>
            <li>Available rooms: {hotel.availableRooms ?? "Contact us"}</li>
            <li>City: {hotel.city}</li>
            <li>Address: {hotel.address || "Available on confirmation"}</li>
          </ul>
        </div>

        <aside className="hotel-details-card">
          <p>From</p>
          <strong>€{Number(hotel.nightlyPrice).toFixed(0)} <small>/ night</small></strong>
          <Link
            to={hotel.packageId ? `/packages?destinationId=${hotel.package?.destinationId || ""}` : "/packages"}
            className="button"
          >
            Explore Packages →
          </Link>
        </aside>
      </div>
    </section>
  );
}

export default HotelDetails;
