import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { jwtDecode } from "jwt-decode";
import API from "../api";
import Navbar from "../components/Navbar";

function Home() {
  const [problems, setProblems] = useState([]);
  const navigate = useNavigate();
  const token = localStorage.getItem("token");

  const role = useMemo(() => {
    if (!token) {
      return null;
    }

    try {
      return jwtDecode(token).role;
    } catch {
      return null;
    }
  }, [token]);

  useEffect(() => {
    if (!token) {
      setProblems([]);
      return;
    }

    API.get("/problems")
      .then((res) => setProblems(res.data))
      .catch(() => alert("Error loading problems"));
  }, [token]);

  const logout = () => {
    localStorage.removeItem("token");
    navigate("/login");
  };

  return (
    <div className="page-shell">
      <Navbar token={token} role={role} onLogout={logout} showCreate />

      <main className="page-content">
        <section className="hero-panel">
          <div>
            <span className="eyebrow">Frontend refresh</span>
            <h1>Practice problems in a workspace that feels built for coding.</h1>
            <p className="hero-copy">
              Browse challenges, open a focused editor, and review verdicts without the clutter of a rough prototype UI.
            </p>
          </div>

          <div className="hero-stats">
            <div className="stat-card">
              <strong>{token ? problems.length : "--"}</strong>
              <span>Available problems</span>
            </div>
            <div className="stat-card">
              <strong>{token ? role || "USER" : "Guest"}</strong>
              <span>Current access</span>
            </div>
          </div>
        </section>

        {!token ? (
          <section className="panel empty-state">
            <h2>Sign in to unlock the problem list</h2>
            <p>Authentication is still handled exactly the same way. This refresh only improves the frontend experience.</p>
            <div className="button-row">
              <Link to="/login" className="button button--primary">Login</Link>
              <Link to="/signup" className="button button--ghost">Create account</Link>
            </div>
          </section>
        ) : (
          <section className="panel">
            <div className="section-header">
              <div>
                <span className="eyebrow">Problem set</span>
                <h2>Choose a challenge</h2>
              </div>
              <p className="section-copy">Each problem opens into the coding workspace with samples, verdicts, and submission history.</p>
            </div>

            <div className="problem-grid">
              {problems.map((problem, index) => (
                <Link key={problem.id} to={`/problem/${problem.id}`} className="problem-card">
                  <span className="problem-card__index">{String(index + 1).padStart(2, "0")}</span>
                  <h3>{problem.title}</h3>
                  <p>Open the statement, code in Monaco, and submit against the checker.</p>
                  <span className="problem-card__cta">Open workspace</span>
                </Link>
              ))}

              {problems.length === 0 && (
                <div className="empty-inline">
                  <p>No problems were returned yet.</p>
                </div>
              )}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

export default Home;
