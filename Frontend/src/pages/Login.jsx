import { useState } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";
import { useAuth } from "../context/useAuth";

function Login() {
  const { login, user } = useAuth();
  const location = useLocation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const successMessage = location.state?.message;

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      await login(email.trim(), password);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Kyçja dështoi. Provoni përsëri!"
      );
    } finally {
      setLoading(false);
    }
  }

  if (user) {
  return (
    <Navigate
      to={user.role === "ADMIN" ? "/admin" : "/llogaria"}
      replace
    />
  );
}

  return (
    <section className="auth-page">
      <div className="auth-card">
        <h1>Kyçuni në llogari</h1>

        <p>Mirë se vini përsëri!</p>

        {successMessage && (
          <p className="success" role="status">
            {successMessage}
          </p>
        )}

        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}

        <form className="auth-form" onSubmit={handleSubmit}>
          <label htmlFor="login-email">Email</label>

          <input
            id="login-email"
            type="email"
            placeholder="Shkruani email-in"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="email"
            required
          />

          <label htmlFor="login-password">
            Fjalëkalimi
          </label>

          <div className="password-field">
            <input
              id="login-password"
              type={showPassword ? "text" : "password"}
              placeholder="Shkruani fjalëkalimin"
              value={password}
              onChange={(event) =>
                setPassword(event.target.value)
              }
              autoComplete="current-password"
              required
            />

            <button
              type="button"
              className="password-toggle"
              aria-label={
                showPassword
                  ? "Fshih fjalëkalimin"
                  : "Shfaq fjalëkalimin"
              }
              onClick={() => setShowPassword(!showPassword)}
            >
              {showPassword ? (
                <EyeOff size={20} />
              ) : (
                <Eye size={20} />
              )}
            </button>
          </div>

          <button
            type="submit"
            className="button"
            disabled={loading}
          >
            {loading ? "Duke u kyçur..." : "Kyçu"}
          </button>
        </form>

        <p className="auth-footer">
          Nuk keni llogari?{" "}
          <Link to="/register">Regjistrohuni</Link>
        </p>
      </div>
    </section>
  );
}

export default Login;