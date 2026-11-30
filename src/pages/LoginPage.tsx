import { useState, type FormEvent } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import type { ApiError } from "../api/client";
import { useAuth } from "../auth/AuthContext";

export function LoginPage() {
  const { user, loading, login } = useAuth();
  const navigate = useNavigate();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [slowWakeMessage, setSlowWakeMessage] = useState(false);
  const [error, setError] = useState("");

  if (!loading && user) {
    return <Navigate to="/" replace />;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!username.trim() || !password.trim()) {
      setError("Please enter both username and password.");
      return;
    }

    setSubmitting(true);
    setSlowWakeMessage(false);

    const slowTimer = window.setTimeout(() => {
      setSlowWakeMessage(true);
    }, 5_000);

    try {
      await login(username.trim(), password);
      navigate("/", { replace: true });
    } catch (err) {
      const apiErr = err as Partial<ApiError>;
      if (apiErr.status === 401) {
        setError("Invalid username or password");
      } else if (apiErr.code === "network_error") {
        setError(
          apiErr.message ||
            "Network error: could not reach the server. Please try again."
        );
      } else {
        setError(apiErr.message || "Unable to sign in. Please try again.");
      }
    } finally {
      window.clearTimeout(slowTimer);
      setSlowWakeMessage(false);
      setSubmitting(false);
    }
  }

  return (
    <main className="login-page">
      <section className="login-card" aria-labelledby="login-heading">
        <h1 id="login-heading">Warehouse Sign In</h1>
        <form onSubmit={handleSubmit} className="login-form" noValidate>
          <div className="form-field">
            <label htmlFor="login-username">Username</label>
            <input
              id="login-username"
              data-testid="login-username"
              type="text"
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              disabled={submitting}
              required
            />
          </div>

          <div className="form-field">
            <label htmlFor="login-password">Password</label>
            <input
              id="login-password"
              data-testid="login-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={submitting}
              required
            />
          </div>

          {error && (
            <p className="error-alert" role="alert" data-testid="login-error">
              {error}
            </p>
          )}

          {submitting && slowWakeMessage && (
            <p className="info-note" role="status">
              Waking up the server, this may take up to a minute...
            </p>
          )}

          <button
            type="submit"
            className="btn-primary"
            data-testid="login-submit"
            disabled={submitting}
          >
            {submitting ? "Signing in..." : "Sign in"}
          </button>
        </form>
      </section>
    </main>
  );
}
