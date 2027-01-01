import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";

function Home() {
  return (
    <section className="hero">
      <h1>Discover your next destination</h1>

      <p>
        Explore inspiring destinations and find the perfect
        package for your next trip.
      </p>

      <div className="hero-actions">
        <Link to="/packages" className="button">
          View Packages
          <ArrowRight size={18} />
        </Link>

        <Link to="/destinations" className="button secondary">
          Destinations
        </Link>
      </div>
    </section>
  );
}

export default Home;