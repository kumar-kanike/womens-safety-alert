import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { loginUser } from "../services/api";
import "./Login.css";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // Get redirect path from location state or default to dashboard
  const from = location.state?.from?.pathname || "/dashboard";

  // Handle redirect message from registration
  useEffect(() => {
    if (location.state?.message) {
      // Could show a toast/snackbar here
      console.log(location.state.message);
    }
  }, [location.state]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setLoading(true);

    if (!email.trim() || !password) {
      setError("Please enter your email and password.");
      setLoading(false);
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Enter a valid email address.");
      setLoading(false);
      return;
    }

    try {
      const response = await loginUser({ email: email.trim().toLowerCase(), password });

      // Extract token and user info from response (response.data contains token and user)
      const { token, user: userData } = response.data || response;
      const tokenPayload = token ? JSON.parse(atob(token.split('.')[1])) : null;

      login({
        token,
        user: userData || {
          id: tokenPayload?.userId,
          email: email.trim().toLowerCase(),
        }
      });

      navigate(from, { replace: true });
    } catch (err) {
      setError(err.message || "Login failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-page">
      <section className="auth-card">

        <aside className="auth-brand">
          <a className="brand" href="/" aria-label="SafeHer home">
            <span className="brand-icon">S</span>
            <span>SafeHer</span>
          </a>

          <div className="brand-content">
            <span className="brand-tag">YOUR SAFETY MATTERS</span>

            <h1>
              Confidence in every step.
              <span> Safety at every moment.</span>
            </h1>

            <p>
              Stay connected with the people you trust.
              Get access to emergency support when you need it.
            </p>

            <div className="brand-feature">
              <span className="feature-icon">✓</span>
              <span>Trusted emergency contacts</span>
            </div>

            <div className="brand-feature">
              <span className="feature-icon">✓</span>
              <span>Location-based safety alerts</span>
            </div>
          </div>

          <div className="brand-bottom">
            WOMEN SAFETY ALERT SYSTEM
          </div>
        </aside>

        <section className="auth-form-section">
          <div className="auth-form">

            <div className="form-heading">
              <span className="form-eyebrow">WELCOME BACK</span>
              <h2>Sign in</h2>
              <p>Enter your account details to continue.</p>
            </div>

            <form onSubmit={handleSubmit} noValidate>
              <div className="field-group">
                <label htmlFor="email">Email address</label>

                <input
                  id="email"
                  name="email"
                  type="email"
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="username"
                  required
                  disabled={loading}
                />
              </div>

              <div className="field-group">
                <label htmlFor="password">Password</label>

                <div className="password-field">
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="current-password"
                    required
                    disabled={loading}
                  />

                  <button
                    type="button"
                    className="toggle-password"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    disabled={loading}
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>
              </div>

              {error && (
                <p className="form-error" role="alert">
                  {error}
                </p>
              )}

              <button className="submit-button" type="submit" disabled={loading}>
                {loading ? "Signing in..." : "Sign in"}
                <span aria-hidden="true">→</span>
              </button>
            </form>

            <div className="signup-prompt">
              New to SafeHer? <a href="/register">Create an account</a>
            </div>

            <div className="form-security">
              <span aria-hidden="true">🔒</span>
              Your account information is protected.
            </div>

          </div>
        </section>

      </section>
    </main>
  );
}