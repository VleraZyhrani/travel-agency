import { useState } from "react";
import { UserRound, Save } from "lucide-react";
import { useAuth } from "../context/useAuth";

function Profile() {
  const { user, updateProfile } = useAuth();

  const [fullName, setFullName] = useState(user.fullName);
  const [email, setEmail] = useState(user.email);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!fullName.trim() || !email.trim()) {
      setError("All fields are required.");
      return;
    }

    setLoading(true);

    try {
      const updatedUser = await updateProfile(
        fullName.trim(),
        email.trim()
      );

      setFullName(updatedUser.fullName);
      setEmail(updatedUser.email);

      setSuccess("Profile updated successfully.");
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Could not update the profile."
      );
    } finally {
      setLoading(false);
    }
  }

  function handleReset() {
    setFullName(user.fullName);
    setEmail(user.email);
    setError("");
    setSuccess("");
  }

  return (
    <section className="auth-page">
      <div className="auth-card profile-card">
        <div className="profile-avatar">
          <UserRound size={40} />
        </div>

        <h1>My Profile</h1>

        <p>
          Manage your personal information.
        </p>

        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}

        {success && (
          <p className="success" role="status">
            {success}
          </p>
        )}

        <form
          className="auth-form"
          onSubmit={handleSubmit}
        >
          <label htmlFor="profile-name">
            Full name
          </label>

          <input
            id="profile-name"
            type="text"
            value={fullName}
            onChange={(event) =>
              setFullName(event.target.value)
            }
            autoComplete="name"
            disabled={loading}
            required
          />

          <label htmlFor="profile-email">
            Email
          </label>

          <input
            id="profile-email"
            type="email"
            value={email}
            onChange={(event) =>
              setEmail(event.target.value)
            }
            autoComplete="email"
            disabled={loading}
            required
          />

          <label htmlFor="profile-role">
            User role
          </label>

          <input
            id="profile-role"
            type="text"
            value={
              user.role === "ADMIN"
                ? "Administrator"
                : "Client"
            }
            readOnly
          />

          <button
            type="submit"
            className="button"
            disabled={loading}
          >
            <Save size={18} />

            {loading
              ? "Saving..."
              : "Save changes"}
          </button>

          <button
            type="button"
            className="button secondary"
            onClick={handleReset}
            disabled={loading}
          >
            Cancel changes
          </button>
        </form>
      </div>
    </section>
  );
}

export default Profile;