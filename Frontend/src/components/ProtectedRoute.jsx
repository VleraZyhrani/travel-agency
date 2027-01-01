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
          You are not authorized to view this page.
        </p>

        <Link to="/" className="button">
          Back to home
        </Link>
      </section>
    );
  }

  return <Outlet />;
}

export default ProtectedRoute;