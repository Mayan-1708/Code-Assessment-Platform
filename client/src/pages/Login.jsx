import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import API from "../api";
import Navbar from "../components/Navbar";

function Login() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const navigate = useNavigate();

  const login = async () => {
    try {
      const res = await API.post("/auth/login", {
        username,
        password,
      });

      localStorage.setItem("token", res.data.token);
      navigate("/");
    } catch {
      alert("Invalid credentials");
    }
  };

  return (
    <div className="page-shell auth-page">
      <Navbar title="Code Checker" subtitle="Secure sign in for problem access." />

      <main className="page-content auth-layout">
        <section className="auth-panel auth-panel--feature">
          <span className="eyebrow">Welcome back</span>
          <h1>Sign in and jump straight into the coding workspace.</h1>
          <p>
            Your existing authentication flow stays the same. This page just makes it clearer, cleaner, and easier to use.
          </p>
        </section>

        <section className="auth-panel">
          <h2>Login</h2>
          <div className="field-stack">
            <label className="field-label" htmlFor="login-username">Username</label>
            <input id="login-username" className="text-input" placeholder="Enter your username" value={username} onChange={(e) => setUsername(e.target.value)} />
          </div>

          <div className="field-stack">
            <label className="field-label" htmlFor="login-password">Password</label>
            <input id="login-password" className="text-input" type="password" placeholder="Enter your password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>

          <button type="button" onClick={login} className="button button--primary button--full">Login</button>

          <p className="auth-switch">
            New here? <Link to="/signup">Create an account</Link>
          </p>
        </section>
      </main>
    </div>
  );
}

export default Login;
