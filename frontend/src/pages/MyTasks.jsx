import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { api, formatDateTime, getRelativeDueLabel } from "../api";
import { useAuth } from "../context/AuthContext";

export default function MyTasks() {
  const { token } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const deferredStatus = useDeferredValue(statusFilter);
  const deferredSearch = useDeferredValue(search);

  useEffect(() => {
    async function loadTasks() {
      setLoading(true);
      setError("");
      try {
        const query = deferredStatus ? `?status=${encodeURIComponent(deferredStatus)}` : "";
        const data = await api(`/tasks/my${query}`, { token });
        setTasks(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    loadTasks();
  }, [deferredStatus, token]);

  const filteredTasks = useMemo(
    () =>
      tasks.filter((task) => {
        const haystack = `${task.title} ${task.description || ""} ${task.eventTitle}`.toLowerCase();
        return haystack.includes(deferredSearch.toLowerCase());
      }),
    [deferredSearch, tasks]
  );

  const overview = useMemo(() => {
    const completed = filteredTasks.filter((task) => task.status === "COMPLETED").length;
    const dueSoon = filteredTasks.filter(
      (task) => task.status !== "COMPLETED" && task.dueAt && new Date(task.dueAt) >= new Date()
    ).length;
    const blocked = filteredTasks.filter((task) => task.status === "BLOCKED").length;
    return { completed, dueSoon, blocked };
  }, [filteredTasks]);

  async function updateStatus(task, status) {
    try {
      await api(`/tasks/${task.id}`, {
        method: "PUT",
        token,
        body: {
          title: task.title,
          description: task.description,
          status,
          priority: task.priority,
          dueAt: task.dueAt,
          assigneeId: task.assignee?.id ?? null,
        },
      });
      setTasks((current) =>
        current.map((entry) => (entry.id === task.id ? { ...entry, status } : entry))
      );
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="page-shell">
      <section className="hero-banner">
        <div className="hero-copy">
          <span className="eyebrow">Execution desk</span>
          <h2>My Tasks</h2>
          <p>Work through assigned deliverables with deadline visibility and fast status updates.</p>
        </div>
        <div className="hero-stats">
          <div>
            <strong>{filteredTasks.length}</strong>
            <span>visible tasks</span>
          </div>
          <div>
            <strong>{overview.completed}</strong>
            <span>completed</span>
          </div>
          <div>
            <strong>{overview.blocked}</strong>
            <span>blocked</span>
          </div>
        </div>
      </section>

      <section className="metric-grid">
        <article className="metric-card">
          <span className="metric-label">Due soon</span>
          <strong>{overview.dueSoon}</strong>
          <p>Upcoming items that still need momentum before their deadline arrives.</p>
        </article>
        <article className="metric-card accent-card">
          <span className="metric-label">Completion</span>
          <strong>
            {filteredTasks.length === 0 ? 0 : Math.round((overview.completed / filteredTasks.length) * 100)}%
          </strong>
          <p>Visible task completion rate across your current filtered workload.</p>
        </article>
      </section>

      <section className="panel">
        <div className="section-header">
          <div>
            <span className="eyebrow">Personal workload</span>
            <h3>Task Board</h3>
          </div>
          <div className="filter-row">
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search title, event, or description"
            />
            <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
              <option value="">All statuses</option>
              <option value="TODO">TODO</option>
              <option value="IN_PROGRESS">IN PROGRESS</option>
              <option value="COMPLETED">COMPLETED</option>
              <option value="BLOCKED">BLOCKED</option>
            </select>
          </div>
        </div>
        {error ? <p className="error-text">{error}</p> : null}
        {loading ? <p>Loading your tasks...</p> : null}
        <div className="stack-list">
          {filteredTasks.map((task) => (
            <div key={task.id} className="list-card task-focus-card task-card-strong">
              <div>
                <div className="card-badges">
                  <span className={`priority-pill priority-${task.priority.toLowerCase()}`}>{task.priority}</span>
                  <span className={`status-badge status-${task.status.toLowerCase()}`}>
                    {task.status.replaceAll("_", " ")}
                  </span>
                </div>
                <strong>{task.title}</strong>
                <p>
                  {task.eventTitle} | {task.description || "No task description."}
                </p>
                <small>
                  {getRelativeDueLabel(task.dueAt)} | {task.dueAt ? formatDateTime(task.dueAt) : "No deadline"}
                </small>
              </div>
              <div className="task-controls">
                <select value={task.status} onChange={(event) => updateStatus(task, event.target.value)}>
                  <option value="TODO">TODO</option>
                  <option value="IN_PROGRESS">IN PROGRESS</option>
                  <option value="COMPLETED">COMPLETED</option>
                  <option value="BLOCKED">BLOCKED</option>
                </select>
              </div>
            </div>
          ))}
          {!loading && filteredTasks.length === 0 ? (
            <div className="empty-state">
              <strong>No tasks match this filter.</strong>
              <p>Try a different search or wait for more assignments to come in.</p>
            </div>
          ) : null}
        </div>
      </section>
    </div>
  );
}
