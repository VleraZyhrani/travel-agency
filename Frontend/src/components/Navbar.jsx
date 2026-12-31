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
          Ballina
        </NavLink>

        <NavLink to="/destinacionet">
          Destinacionet
        </NavLink>

        <NavLink to="/paketat">
          Paketat
        </NavLink>

        {user?.role === "ADMIN" && (
          <NavLink to="/admin">
            Paneli Admin
          </NavLink>
        )}

        {user?.role === "CLIENT" && (
          <NavLink to="/llogaria">
            Llogaria ime
          </NavLink>
        )}
      </nav>

      <div className="nav-auth">
        {user ? (
          <>
            <NavLink
              to="/profili"
              className="nav-user"
              title="Profili im"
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
              Dil
            </button>
          </>
        ) : (
          <>
            <NavLink
              to="/login"
              className="button secondary"
            >
              Kyçu
            </NavLink>

            <NavLink
              to="/register"
              className="button"
            >
              Regjistrohu
            </NavLink>
          </>
        )}
      </div>
    </header>
  );
}

export default Navbar;