import { useState } from "react";
import { NavLink, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const LINKS = [
  ["/dashboard", "Dashboard"],
  ["/contacts", "Contacts"],
  ["/alerts", "Alert History"],
  ["/profile", "Profile"],
  ["/settings", "Settings"],
];

export default function AppLayout({ title, subtitle, actions, narrow = false, children }) {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="app-header-inner">
          <Link to="/dashboard" className="app-brand" aria-label="SafeHer home">
            <span className="app-brand-mark" aria-hidden="true">S</span>
            <span className="app-brand-name">SafeHer</span>
          </Link>

          <button
            type="button"
            className="nav-toggle"
            aria-label="Toggle navigation"
            aria-expanded={open}
            aria-controls="main-nav"
            onClick={() => setOpen((o) => !o)}
          >
            <span /><span /><span />
          </button>

          <nav id="main-nav" className={`main-nav ${open ? "is-open" : ""}`} aria-label="Main">
            {LINKS.map(([to, label]) => (
              <NavLink
                key={to}
                to={to}
                onClick={() => setOpen(false)}
                className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
              >
                {label}
              </NavLink>
            ))}
            <button type="button" className="btn btn-ghost nav-logout" onClick={logout}>
              Logout
            </button>
          </nav>
        </div>
      </header>

      <main className={`page ${narrow ? "page-narrow" : ""}`}>
        <div className="page-head">
          <div>
            <h1>{title}</h1>
            {(subtitle || user?.name) && <p className="page-sub">{subtitle || `Welcome, ${user.name}`}</p>}
          </div>
          {actions && <div className="page-actions">{actions}</div>}
        </div>
        {children}
      </main>
    </div>
  );
}
