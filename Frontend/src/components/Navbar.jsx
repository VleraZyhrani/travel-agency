import { NavLink } from "react-router-dom";
import { Compass, LogOut } from "lucide-react";
import { useAuth } from "../context/useAuth";

function Navbar() {
  const { user, logout } = useAuth();

  function handleLogout() {
    logout();
    window.location.replace("/");
  }

  return (
    <header className="navbar">
      <NavLink to="/" className="brand">
        <Compass size={28} />
        <span>DIMO<br />travel</span>
      </NavLink>

      <nav className="nav-links">
        <NavLink to="/destinations">
          Destinations
        </NavLink>

        <NavLink to="/packages">
          Packages
        </NavLink>

        <NavLink to="/hotels">
          Hotels
        </NavLink>
      </nav>

      <div className="nav-auth">
        {user?.role === "ADMIN" ? (
          <>
            <NavLink to="/admin" className="button secondary">
              Admin Panel
            </NavLink>
            <button type="button" className="button" onClick={handleLogout}>
              <LogOut size={18} />
              Sign Out
            </button>
          </>
        ) : user ? (
          <>
            <NavLink to="/account" className="button">
              My Account
            </NavLink>
            <button type="button" className="button secondary" onClick={handleLogout}>
              <LogOut size={18} />
              Logout
            </button>
          </>
        ) : (
          <>
            <NavLink to="/login" className="button secondary">
              Sign In
            </NavLink>
            <NavLink to="/packages" className="button">
              Book Now
            </NavLink>
          </>
        )}
      </div>
    </header>
  );
}

export default Navbar;