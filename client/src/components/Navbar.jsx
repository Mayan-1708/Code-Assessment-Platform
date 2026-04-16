import { Link } from "react-router-dom";

function Navbar({ token, role, onLogout, title = "Code Checker", subtitle, showCreate = false }) {
  return (
    <header className="topbar-shell">
      <div className="topbar">
        <div>
          <Link to="/" className="brand-mark">
            <span className="brand-mark__badge">CC</span>
            <span>
              <strong>{title}</strong>
              <small>{subtitle || "Sharpen solutions. Check them fast."}</small>
            </span>
          </Link>
        </div>

        <nav className="topbar-links">
          <Link to="/" className="nav-chip">Problems</Link>

          {!token && (
            <>
              <Link to="/login" className="nav-chip">Login</Link>
              <Link to="/signup" className="nav-chip">Signup</Link>
              <Link to="/admin/login" className="nav-chip nav-chip--accent">Admin</Link>
            </>
          )}

          {token && showCreate && role === "ADMIN" && (
            <Link to="/create" className="nav-chip nav-chip--accent">Create Problem</Link>
          )}

          {token && (
            <button type="button" className="nav-chip nav-chip--button" onClick={onLogout}>Logout</button>
          )}
        </nav>
      </div>
    </header>
  );
}

export default Navbar;
