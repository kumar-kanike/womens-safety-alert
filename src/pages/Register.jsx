
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { registerUser } from "../services/api";
import "./Register.css";

export default function Register() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));

    setError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    const { fullName, email, phone, password, confirmPassword } = formData;

    if (!fullName.trim() || !email.trim() || !phone.trim() ||
        !password || !confirmPassword) {
      setError("Please complete all fields.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Enter a valid email address.");
      return;
    }

    const normalizedPhone = phone.replace(/[\s()-]/g, "");

    if (!/^\+?[1-9]\d{7,14}$/.test(normalizedPhone)) {
      setError("Enter a valid mobile number with country code.");
      return;
    }

    if (password.length < 12 || password.length > 72) {
      setError("Password must contain 12–72 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    if (!acceptedTerms) {
      setError("Please accept the terms and conditions.");
      return;
    }

    try {
      setLoading(true);

      const response = await registerUser({
        name: fullName.trim(),
        email: email.trim().toLowerCase(),
        phone: normalizedPhone,
        password,
      });

      // Extract token and user info from response (response.data contains token and user)
      const { token, user: userData } = response.data || response;

      login({
        token,
        user: userData || {
          email: email.trim().toLowerCase(),
          name: fullName.trim(),
        }
      });

      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(err.message || "Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="register-page">
      <section className="register-card">
        <aside className="register-brand">
          <Link to="/login" className="register-brand-logo">
            <span className="brand-icon">S</span>
            <span>SafeHer</span>
          </Link>

          <div className="register-brand-content">
            <span className="brand-tag">SAFETY STARTS HERE</span>
            <h1>Take control of<span> your safety.</span></h1>
            <p>
              Create your account, connect with trusted
              contacts and stay prepared wherever life takes you.
            </p>

            <div className="register-benefit">
              <span>✓</span> Manage trusted emergency contacts
            </div>
            <div className="register-benefit">
              <span>✓</span> Access personal safety tools
            </div>
            <div className="register-benefit">
              <span>✓</span> Stay connected when it matters
            </div>
          </div>

          <div className="register-brand-footer">
            WOMEN SAFETY ALERT SYSTEM
          </div>
        </aside>

        <section className="register-form-section">
          <div className="register-form-wrapper">
            <div className="register-heading">
              <span className="form-eyebrow">GET STARTED</span>
              <h2>Create account</h2>
              <p>Enter your details to create your SafeHer account.</p>
            </div>

            <form onSubmit={handleSubmit} noValidate>
              <div className="register-field">
                <label htmlFor="fullName">Full name</label>
                <input
                  id="fullName"
                  name="fullName"
                  type="text"
                  placeholder="Enter your full name"
                  value={formData.fullName}
                  onChange={handleChange}
                  autoComplete="name"
                  maxLength={100}
                />
              </div>

              <div className="register-field">
                <label htmlFor="registerEmail">Email address</label>
                <input
                  id="registerEmail"
                  name="email"
                  type="email"
                  placeholder="name@example.com"
                  value={formData.email}
                  onChange={handleChange}
                  autoComplete="email"
                />
              </div>

              <div className="register-field">
                <label htmlFor="phone">Mobile number</label>
                <input
                  id="phone"
                  name="phone"
                  type="tel"
                  placeholder="Enter mobile number with country code"
                  value={formData.phone}
                  onChange={handleChange}
                  autoComplete="tel"
                />
              </div>

              <div className="register-field">
                <label htmlFor="registerPassword">Password</label>
                <div className="register-password">
                  <input
                    id="registerPassword"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Create a strong password"
                    value={formData.password}
                    onChange={handleChange}
                    autoComplete="new-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>
              </div>

              <div className="register-field">
                <label htmlFor="confirmPassword">Confirm password</label>
                <div className="register-password">
                  <input
                    id="confirmPassword"
                    name="confirmPassword"
                    type={showConfirmPassword ? "text" : "password"}
                    placeholder="Re-enter your password"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    autoComplete="new-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    aria-label={
                      showConfirmPassword ? "Hide password" : "Show password"
                    }
                  >
                    {showConfirmPassword ? "Hide" : "Show"}
                  </button>
                </div>
              </div>

              <label className="terms-label">
                <input
                  type="checkbox"
                  checked={acceptedTerms}
                  onChange={(event) => {
                    setAcceptedTerms(event.target.checked);
                    setError("");
                  }}
                />
                <span>
                  I agree to the <a href="/terms">Terms of Service</a>
                  {" "}and <a href="/privacy">Privacy Policy</a>.
                </span>
              </label>

              {error && (
                <p className="register-error" role="alert">
                  {error}
                </p>
              )}

              <button
                className="register-submit"
                type="submit"
                disabled={loading}
              >
                {loading ? "Creating account..." : "Create account"}
                {!loading && <span>→</span>}
              </button>
            </form>

            <p className="register-login">
              Already have an account?
              <Link to="/login"> Sign in</Link>
            </p>

            <div className="register-security">
              🔒 Your information is handled securely.
            </div>
          </div>
        </section>
      </section>
    </main>
  );
}
