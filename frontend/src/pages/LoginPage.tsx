import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { authApi } from "../api/services";
import { MdSmartToy } from "react-icons/md";

export default function LoginPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const { data } = await authApi.login(username, password);
      login(data.access_token, data.user);
      navigate("/");
    } catch {
      setError("Invalid credentials. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-header">
          <MdSmartToy size={48} className="text-primary" />
          <h2>AI Fleet Intelligence</h2>
          <p className="text-muted">Smart Equipment Rental Tracking</p>
        </div>

        {error && <div className="alert alert-danger">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="mb-3">
            <label className="form-label">Username</label>
            <input
              type="text"
              className="form-control"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Enter username"
              required
            />
          </div>
          <div className="mb-3">
            <label className="form-label">Password</label>
            <input
              type="password"
              className="form-control"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              required
            />
          </div>
          <button type="submit" className="btn btn-primary w-100" disabled={loading}>
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>

        <div className="demo-credentials">
          <p className="text-muted mb-2">Demo Credentials:</p>
          <div className="credential-list">
            <button className="btn btn-sm btn-outline-secondary" onClick={() => { setUsername("admin"); setPassword("admin123"); }}>
              Admin
            </button>
            <button className="btn btn-sm btn-outline-secondary" onClick={() => { setUsername("fleet_manager"); setPassword("fleet123"); }}>
              Fleet Manager
            </button>
            <button className="btn btn-sm btn-outline-secondary" onClick={() => { setUsername("site_manager"); setPassword("site123"); }}>
              Site Manager
            </button>
            <button className="btn btn-sm btn-outline-secondary" onClick={() => { setUsername("operator"); setPassword("op123"); }}>
              Operator
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
