import { NavLink } from "react-router-dom";
import { Compass } from "lucide-react";

function Navbar() {
  return (
    <header className="navbar">
      <NavLink to="/" className="brand">
        <Compass size={28} />
        Travel Agency
      </NavLink>

      <nav className="nav-links">
        <NavLink to="/" end>
          Ballina
        </NavLink>

        <NavLink to="/destinacionet">
          Destinacionet
        </NavLink>

        <NavLink to="/paketat">
          Paketat
        </NavLink>
      </nav>
    </header>
  );
}

export default Navbar;