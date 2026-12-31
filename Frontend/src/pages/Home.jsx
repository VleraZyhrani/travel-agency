import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";

function Home() {
  return (
    <section className="hero">
      <h1>Zbulo destinacionin tënd të radhës</h1>

      <p>
        Eksploro destinacione të ndryshme dhe gjej
        paketën e përshtatshme për udhëtimin tënd.
      </p>

      <div className="hero-actions">
        <Link to="/paketat" className="button">
          Shiko paketat
          <ArrowRight size={18} />
        </Link>

        <Link to="/destinacionet" className="button secondary">
          Destinacionet
        </Link>
      </div>
    </section>
  );
}

export default Home;