import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import API from "../api";
import Navbar from "../components/Navbar";

function Signup() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const navigate = useNavigate();

  const signup = async () => {
    try {
      await API.post("/auth/signup", {
        username,
        password,
      });

      alert("Signup successful!");
      navigate("/login");
    } catch {
      alert("Signup failed");
    }
  };

  return (
    <div className="page-shell auth-page">
      <Navbar title="Code Checker" subtitle="Create an account to start solving." />

      <main className="page-content auth-layout">
        <section className="auth-panel auth-panel--feature">
          <span className="eyebrow">Get started</span>
          <h1>Create your account and start testing solutions with confidence.</h1>
          <p>
            The backend auth flow remains untouched. This screen now matches the rest of the product visually and responsively.
          </p>
        </section>

        <section className="auth-panel">
          <h2>Signup</h2>
          <div className="field-stack">
            <label className="field-label" htmlFor="signup-username">Username</label>
            <input id="signup-username" className="text-input" placeholder="Choose a username" value={username} onChange={(e) => setUsername(e.target.value)} />
          </div>

          <div className="field-stack">
            <label className="field-label" htmlFor="signup-password">Password</label>
            <input id="signup-password" className="text-input" type="password" placeholder="Choose a password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>

          <button type="button" onClick={signup} className="button button--primary button--full">Create account</button>

          <p className="auth-switch">
            Already have an account? <Link to="/login">Login</Link>
          </p>
        </section>
      </main>
    </div>
  );
}

export default Signup;
