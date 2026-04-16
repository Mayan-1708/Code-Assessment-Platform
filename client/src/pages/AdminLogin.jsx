import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { jwtDecode } from "jwt-decode";
import API from "../api";
import Navbar from "../components/Navbar";

function AdminLogin() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const navigate = useNavigate();

  const login = async () => {
    try {
      const res = await API.post("/auth/login", {
        username,
        password,
      });

      const token = res.data.token;
      const decoded = jwtDecode(token);

      if (decoded.role !== "ADMIN") {
        alert("Access denied. Not an admin.");
        return;
      }

      localStorage.setItem("token", token);
      navigate("/create");
    } catch {
      alert("Invalid admin credentials");
    }
  };

  return (
    <div className="page-shell auth-page">
      <Navbar title="Code Checker Admin" subtitle="Restricted access for problem management." />

      <main className="page-content auth-layout">
        <section className="auth-panel auth-panel--feature">
          <span className="eyebrow">Admin access</span>
          <h1>Manage the problem bank from a cleaner control screen.</h1>
          <p>
            Only the presentation changes here. The existing role validation and token handling remain exactly as before.
          </p>
        </section>

        <section className="auth-panel">
          <h2>Admin Login</h2>
          <div className="field-stack">
            <label className="field-label" htmlFor="admin-username">Admin username</label>
            <input id="admin-username" className="text-input" placeholder="Enter admin username" value={username} onChange={(e) => setUsername(e.target.value)} />
          </div>

          <div className="field-stack">
            <label className="field-label" htmlFor="admin-password">Password</label>
            <input id="admin-password" className="text-input" type="password" placeholder="Enter password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>

          <button type="button" onClick={login} className="button button--primary button--full">Login as Admin</button>
        </section>
      </main>
    </div>
  );
}

export default AdminLogin;
