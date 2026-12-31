import { Navigate, Outlet, Link } from "react-router-dom";
import { useAuth } from "../context/useAuth";

function ProtectedRoute({ allowedRoles }) {
  const { user, isAuthenticated } = useAuth();

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <section className="container">
        <h1>Qasja u refuzua!</h1>

        <p>
          Nuk keni autorizim për të vizituar këtë faqe.
        </p>

        <Link to="/" className="button">
          Kthehu në ballinë
        </Link>
      </section>
    );
  }

  return <Outlet />;
}

export default ProtectedRoute;