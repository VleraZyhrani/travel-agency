import { NavLink } from "react-router-dom";
import { Compass, UserRound, LogOut } from "lucide-react";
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
        Travel Agency
      </NavLink>

      <nav className="nav-links">
        <NavLink to="/" end>
          Home
        </NavLink>

        <NavLink to="/destinations">
          Destinations
        </NavLink>

        <NavLink to="/packages">
          Packages
        </NavLink>

        {user?.role === "ADMIN" && (
          <NavLink to="/admin">
            Admin Panel
          </NavLink>
        )}

        {user?.role === "CLIENT" && (
          <NavLink to="/account">
            My Account
          </NavLink>
        )}
      </nav>

      <div className="nav-auth">
        {user ? (
          <>
            <NavLink
              to="/profile"
              className="nav-user"
              title="My Profile"
            >
              <UserRound size={20} />
              {user.fullName}
            </NavLink>

            <button
              type="button"
              className="button secondary"
              onClick={handleLogout}
            >
              <LogOut size={18} />
              Logout
            </button>
          </>
        ) : (
          <>
            <NavLink
              to="/login"
              className="button secondary"
            >
              Login
            </NavLink>

            <NavLink
              to="/register"
              className="button"
            >
              Register
            </NavLink>
          </>
        )}
      </div>
    </header>
  );
}

export default Navbar;