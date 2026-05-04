import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Register() {
  const navigate = useNavigate();
  const { register } = useAuth();
  const [form, setForm] = useState({
    username: "",
    fullName: "",
    email: "",
    password: "",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      await register(form);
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
        <span className="eyebrow">Build with your team</span>
        <h1>Start a sharper event workspace in a minute.</h1>
        <p>
          Create your account to invite members, organize deadlines, and keep every planning decision visible from kickoff to wrap-up.
        </p>
        <div className="auth-feature-list">
          <div>
            <strong>Invite by role</strong>
            <span>Bring in admins, editors, and viewers with clear access levels.</span>
          </div>
          <div>
            <strong>Track every action</strong>
            <span>Audit trail and discussion threads stay tied to the event, not scattered outside it.</span>
          </div>
        </div>
      </section>

      <form className="panel auth-form" onSubmit={handleSubmit}>
        <div className="auth-form-header">
          <span className="eyebrow subtle-eyebrow">Create workspace access</span>
          <h2>Create Account</h2>
        </div>
        <label>
          Full name
          <input
            value={form.fullName}
            onChange={(event) => setForm({ ...form, fullName: event.target.value })}
            placeholder="Kalyani Fulpagre"
          />
        </label>
        <label>
          Username
          <input
            value={form.username}
            onChange={(event) => setForm({ ...form, username: event.target.value })}
            placeholder="planner01"
          />
        </label>
        <label>
          Email
          <input
            value={form.email}
            onChange={(event) => setForm({ ...form, email: event.target.value })}
            placeholder="planner@email.com"
          />
        </label>
        <label>
          Password
          <input
            type="password"
            value={form.password}
            onChange={(event) => setForm({ ...form, password: event.target.value })}
            placeholder="At least 6 characters"
          />
        </label>
        {error ? <p className="error-text">{error}</p> : null}
        <button className="primary-button" disabled={loading}>
          {loading ? "Creating..." : "Create Account"}
        </button>
        <p className="helper-text">
          Already registered? <Link to="/login">Log in</Link>
        </p>
      </form>
    </div>
  );
}
