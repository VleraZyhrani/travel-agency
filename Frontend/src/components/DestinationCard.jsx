import { useState } from "react";
import { Link } from "react-router-dom";

function DestinationCard({ item, startingPrice }) {
  const [imageSrc, setImageSrc] = useState(item.imageUrl || "/images/placeholder-travel.svg");
  const price = startingPrice || item.basePrice || item.startingPrice || item.price;

  return (
    <article className="destination-card">
      <div className="destination-card-media">
        <img
          src={imageSrc}
          alt={item.name}
          loading="lazy"
          onError={() => {
            if (imageSrc !== "/images/placeholder-travel.svg") {
              setImageSrc("/images/placeholder-travel.svg");
            }
          }}
        />
      </div>
      <div className="destination-card-body">
        <div className="destination-card-heading">
          <h2>{item.name}</h2>
          <span>{item.region || "Travel"}</span>
        </div>
        <p className="destination-card-country">{item.country}</p>
        <p className="destination-card-description">{item.description}</p>
        <div className="destination-card-footer">
          <p>
            <span>From</span>
            <strong>{price ? ` €${Number(price).toFixed(0)}` : " Explore"}</strong>
          </p>
          <Link to={`/packages?destinationId=${item.id}`}>View Packages →</Link>
        </div>
      </div>
    </article>
  );
}

export default DestinationCard;
