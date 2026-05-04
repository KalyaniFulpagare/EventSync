import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { getInitials } from "../api";

export default function Layout() {
  const { user, logout } = useAuth();

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-top">
          <div className="brand-lockup">
            <div className="brand-mark">ES</div>
            <div>
              <h1>EventSync</h1>
              <p className="sidebar-copy">
                Plan events with the speed of a launch board and the clarity of a shared ops room.
              </p>
            </div>
          </div>

          <div className="sidebar-spotlight">
            <span className="eyebrow subtle-eyebrow">Live Workspace</span>
            <strong>One place for schedules, owners, tasks, and team decisions.</strong>
            <p>
              Track what is moving, what is blocked, and who needs a follow-up before event day arrives.
            </p>
          </div>
        </div>

        <nav className="nav-links">
          <NavLink to="/dashboard" className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}>
            <span className="nav-label">Dashboard</span>
            <small>Overview and event feed</small>
          </NavLink>
          <NavLink to="/tasks" className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}>
            <span className="nav-label">My Tasks</span>
            <small>Execution and deadlines</small>
          </NavLink>
          <NavLink to="/settings" className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}>
            <span className="nav-label">Settings</span>
            <small>Profile and account</small>
          </NavLink>
        </nav>

        <div className="user-pill">
          <div className="user-pill-top">
            <div className="avatar-badge">{getInitials(user?.fullName)}</div>
            <div>
              <strong>{user?.fullName}</strong>
              <span>@{user?.username}</span>
            </div>
          </div>
          <button className="secondary-button full-width-button" onClick={logout}>
            Log Out
          </button>
        </div>
      </aside>

      <main className="content-area">
        <Outlet />
      </main>
    </div>
  );
}
