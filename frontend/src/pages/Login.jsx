import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [form, setForm] = useState({ username: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      await login(form);
      navigate("/dashboard");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-page">
      <section className="auth-card">
        <span className="eyebrow">Event planning command center</span>
        <h1>Run every event like a high-visibility launch.</h1>
        <p>
          Sign in to manage timelines, assign owners, track comments, and keep every event update attached to the work itself.
        </p>
        <div className="auth-feature-list">
          <div>
            <strong>Shared execution board</strong>
            <span>Events, tasks, comments, and members in one operational view.</span>
          </div>
          <div>
            <strong>Real ownership</strong>
            <span>Assign people, track progress, and see blockers before they affect delivery.</span>
          </div>
        </div>
      </section>

      <form className="panel auth-form" onSubmit={handleSubmit}>
        <div className="auth-form-header">
          <span className="eyebrow subtle-eyebrow">Welcome back</span>
          <h2>Log In</h2>
        </div>
        <label>
          Username or email
          <input
            value={form.username}
            onChange={(event) => setForm({ ...form, username: event.target.value })}
            placeholder="planner01 or planner@email.com"
          />
        </label>
        <label>
          Password
          <input
            type="password"
            value={form.password}
            onChange={(event) => setForm({ ...form, password: event.target.value })}
            placeholder="Your password"
          />
        </label>
        {error ? <p className="error-text">{error}</p> : null}
        <button className="primary-button" disabled={loading}>
          {loading ? "Signing in..." : "Log In"}
        </button>
        <p className="helper-text">
          Need an account? <Link to="/register">Create one</Link>
        </p>
      </form>
    </div>
  );
}
