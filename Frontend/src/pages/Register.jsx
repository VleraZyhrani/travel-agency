import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";
import { useAuth } from "../context/useAuth";

function Register() {
  const { register, user } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    if (!fullName.trim()) {
      setError("Emri dhe mbiemri janë të detyrueshëm!");
      return;
    }

    if (
      password.length < 8 ||
      new TextEncoder().encode(password).length > 72
    ) {
      setError(
        "Fjalëkalimi duhet të ketë të paktën 8 karaktere dhe maksimumi 72 byte!"
      );
      return;
    }

    if (password !== confirmPassword) {
      setError("Fjalëkalimet nuk përputhen!");
      return;
    }

    setLoading(true);

    try {
      const response = await register(
        fullName.trim(),
        email.trim(),
        password
      );

      navigate("/login", {
        replace: true,
        state: {
          message: response.message
        }
      });
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Regjistrimi dështoi. Provoni përsëri!"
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
        <h1>Krijoni llogarinë tuaj</h1>

        <p>Filloni të eksploroni destinacionet tona.</p>

        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}

        <form className="auth-form" onSubmit={handleSubmit}>
          <label htmlFor="register-name">
            Emri dhe mbiemri
          </label>

          <input
            id="register-name"
            type="text"
            placeholder="Emri dhe mbiemri"
            value={fullName}
            onChange={(event) =>
              setFullName(event.target.value)
            }
            autoComplete="name"
            required
          />

          <label htmlFor="register-email">Email</label>

          <input
            id="register-email"
            type="email"
            placeholder="Shkruani email-in"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="email"
            required
          />

          <label htmlFor="register-password">
            Fjalëkalimi
          </label>

          <div className="password-field">
            <input
              id="register-password"
              type={showPassword ? "text" : "password"}
              placeholder="Minimumi 8 karaktere"
              value={password}
              onChange={(event) =>
                setPassword(event.target.value)
              }
              autoComplete="new-password"
              minLength={8}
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

          <label htmlFor="confirm-password">
            Konfirmo fjalëkalimin
          </label>

          <input
            id="confirm-password"
            type={showPassword ? "text" : "password"}
            placeholder="Përsëritni fjalëkalimin"
            value={confirmPassword}
            onChange={(event) =>
              setConfirmPassword(event.target.value)
            }
            autoComplete="new-password"
            required
          />

          <button
            type="submit"
            className="button"
            disabled={loading}
          >
            {loading
              ? "Duke u regjistruar..."
              : "Regjistrohu"}
          </button>
        </form>

        <p className="auth-footer">
          Keni tashmë një llogari?{" "}
          <Link to="/login">Kyçuni</Link>
        </p>
      </div>
    </section>
  );
}

export default Register;