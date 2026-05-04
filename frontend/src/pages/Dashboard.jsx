import { startTransition, useDeferredValue, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { api, formatDate, formatDateTime, formatTimeRange, getRelativeDueLabel } from "../api";
import { useAuth } from "../context/AuthContext";

const emptyEventForm = {
  title: "",
  description: "",
  location: "",
  startAt: "",
  endAt: "",
  status: "PLANNED",
};

export default function Dashboard() {
  const { token, user } = useAuth();
  const [events, setEvents] = useState([]);
  const [invitations, setInvitations] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [search, setSearch] = useState("");
  const [eventForm, setEventForm] = useState(emptyEventForm);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const deferredSearch = useDeferredValue(search);

  async function loadData() {
    setLoading(true);
    setError("");
    try {
      const [eventData, invitationData] = await Promise.all([
        api(`/events${deferredSearch ? `?search=${encodeURIComponent(deferredSearch)}` : ""}`, {
          token,
        }),
        api("/events/invitations", { token }),
      ]);
      const taskData = await api("/tasks/my", { token });
      setTasks(taskData);
      setEvents(eventData);
      setInvitations(invitationData);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  const totalTaskCount = tasks.length;
  const completedTaskCount = tasks.filter((task) => task.status === "COMPLETED").length;
  const dueSoonTasks = tasks
    .filter((task) => task.status !== "COMPLETED" && task.dueAt)
    .sort((left, right) => new Date(left.dueAt) - new Date(right.dueAt))
    .slice(0, 4);

  const dashboardHighlights = useMemo(() => {
    const urgentTaskCount = tasks.filter(
      (task) => task.priority === "URGENT" && task.status !== "COMPLETED"
    ).length;
    const ongoingEvents = events.filter((event) => event.status === "ONGOING").length;
    const nextEvent = [...events].sort((left, right) => new Date(left.startAt) - new Date(right.startAt))[0];

    return {
      urgentTaskCount,
      ongoingEvents,
      nextEvent,
    };
  }, [events, tasks]);

  useEffect(() => {
    loadData();
  }, [deferredSearch]);

  async function createEvent(event) {
    event.preventDefault();
    setError("");
    setSaving(true);
    try {
      await api("/events", {
        method: "POST",
        token,
        body: eventForm,
      });
      setEventForm(emptyEventForm);
      await loadData();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function respond(eventId, decision) {
    try {
      await api(`/events/${eventId}/members/respond`, {
        method: "POST",
        token,
        body: { decision },
      });
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="page-shell">
      <section className="hero-banner hero-banner-strong">
        <div className="hero-copy">
          <span className="eyebrow">Operations cockpit</span>
          <h2>{user?.fullName}, today&apos;s event flow is under control.</h2>
          <p>
            Keep your planning board moving with one shared workspace for schedules, owners, invites, and execution updates.
          </p>
          <div className="hero-inline-notes">
            <span>{dashboardHighlights.ongoingEvents} ongoing events</span>
            <span>{dashboardHighlights.urgentTaskCount} urgent tasks</span>
            <span>{invitations.length} pending invites</span>
          </div>
        </div>
        <div className="hero-stats">
          <div>
            <strong>{events.length}</strong>
            <span>event spaces</span>
          </div>
          <div>
            <strong>{totalTaskCount}</strong>
            <span>assigned tasks</span>
          </div>
          <div>
            <strong>{completedTaskCount}</strong>
            <span>completed tasks</span>
          </div>
        </div>
      </section>

      {error ? <p className="error-text panel">{error}</p> : null}

      <section className="metric-grid">
        <article className="metric-card accent-card">
          <span className="metric-label">Next milestone</span>
          <strong>{dashboardHighlights.nextEvent?.title || "Create your first event"}</strong>
          <p>
            {dashboardHighlights.nextEvent
              ? formatTimeRange(dashboardHighlights.nextEvent.startAt, dashboardHighlights.nextEvent.endAt)
              : "Once you create an event, upcoming milestones show up here."}
          </p>
        </article>
        <article className="metric-card">
          <span className="metric-label">Due soon</span>
          <strong>{dueSoonTasks.length}</strong>
          <p>Tasks that need attention first, ranked by the nearest deadline.</p>
        </article>
        <article className="metric-card">
          <span className="metric-label">Acceptance queue</span>
          <strong>{invitations.length}</strong>
          <p>Invitations waiting for your response before teams can start moving.</p>
        </article>
      </section>

      <section className="dashboard-grid">
        <div className="stacked-panels">
          <div className="panel">
            <div className="section-header">
              <div>
                <span className="eyebrow subtle-eyebrow">Event feed</span>
                <h3>Your Events</h3>
              </div>
              <input
                value={search}
                onChange={(event) =>
                  startTransition(() => {
                    setSearch(event.target.value);
                  })
                }
                placeholder="Search by title or location"
              />
            </div>

            {loading ? <p>Loading events...</p> : null}
            {!loading && events.length === 0 ? (
              <div className="empty-state">
                <strong>No events yet.</strong>
                <p>Create the first planning board to start assigning members and tasks.</p>
              </div>
            ) : null}

            <div className="event-card-grid">
              {events.map((event) => (
                <Link key={event.id} to={`/events/${event.id}`} className="event-card event-card-strong">
                  <div className="card-badges">
                    <span className={`status-badge status-${event.status.toLowerCase()}`}>{event.status}</span>
                    <span className="role-badge">{event.currentUserRole}</span>
                  </div>
                  <div className="event-card-main">
                    <h4>{event.title}</h4>
                    <p>{event.description || "No description yet."}</p>
                  </div>
                  <dl className="event-card-meta-grid">
                    <div>
                      <dt>Date</dt>
                      <dd>{formatDate(event.startAt)}</dd>
                    </div>
                    <div>
                      <dt>Location</dt>
                      <dd>{event.location || "TBD"}</dd>
                    </div>
                    <div>
                      <dt>Members</dt>
                      <dd>{event.memberCount}</dd>
                    </div>
                    <div>
                      <dt>Tasks</dt>
                      <dd>{event.taskCount}</dd>
                    </div>
                  </dl>
                </Link>
              ))}
            </div>
          </div>

          <div className="section-header">
            <div>
              <span className="eyebrow subtle-eyebrow">Execution radar</span>
              <h3>Upcoming Task Focus</h3>
            </div>
          </div>
          <div className="panel">
            <div className="stack-list">
              {dueSoonTasks.map((task) => (
                <article key={task.id} className="list-card spotlight-card">
                  <div>
                    <div className="card-badges">
                      <span className={`priority-pill priority-${task.priority.toLowerCase()}`}>{task.priority}</span>
                      <span className="role-badge">{task.status.replaceAll("_", " ")}</span>
                    </div>
                    <strong>{task.title}</strong>
                    <p>{task.eventTitle}</p>
                  </div>
                  <div className="spotlight-meta">
                    <span>{getRelativeDueLabel(task.dueAt)}</span>
                    <small>{task.dueAt ? formatDateTime(task.dueAt) : "No deadline"}</small>
                  </div>
                </article>
              ))}
              {!loading && dueSoonTasks.length === 0 ? (
                <div className="empty-state">
                  <strong>No urgent tasks right now.</strong>
                  <p>Your next deadlines will appear here as soon as tasks are assigned.</p>
                </div>
              ) : null}
            </div>
          </div>
        </div>

        <div className="stacked-panels">
          <form className="panel form-grid creation-panel" onSubmit={createEvent}>
            <div className="section-header">
              <div>
                <span className="eyebrow subtle-eyebrow">Quick action</span>
                <h3>Create Event</h3>
              </div>
            </div>
            <label>
              Title
              <input
                value={eventForm.title}
                onChange={(event) => setEventForm({ ...eventForm, title: event.target.value })}
                placeholder="Hackathon kickoff"
              />
            </label>
            <label>
              Description
              <textarea
                value={eventForm.description}
                onChange={(event) => setEventForm({ ...eventForm, description: event.target.value })}
                placeholder="Outline goals, agenda, and owners."
              />
            </label>
            <label>
              Location
              <input
                value={eventForm.location}
                onChange={(event) => setEventForm({ ...eventForm, location: event.target.value })}
                placeholder="Main auditorium"
              />
            </label>
            <label>
              Start
              <input
                type="datetime-local"
                value={eventForm.startAt}
                onChange={(event) => setEventForm({ ...eventForm, startAt: event.target.value })}
              />
            </label>
            <label>
              End
              <input
                type="datetime-local"
                value={eventForm.endAt}
                onChange={(event) => setEventForm({ ...eventForm, endAt: event.target.value })}
              />
            </label>
            <button className="primary-button" disabled={saving}>
              {saving ? "Creating..." : "Create Event"}
            </button>
          </form>

          <div className="panel">
            <div className="section-header">
              <div>
                <span className="eyebrow subtle-eyebrow">Your queue</span>
                <h3>Pending Invitations</h3>
              </div>
            </div>
            {invitations.length === 0 ? (
              <div className="empty-state">
                <strong>No pending invitations.</strong>
                <p>When another planner adds you to an event, it will show up here.</p>
              </div>
            ) : null}
            <div className="stack-list">
              {invitations.map((invitation) => (
                <div key={invitation.id} className="list-card">
                  <div>
                    <strong>{invitation.eventTitle}</strong>
                    <p>
                      Invited as {invitation.role} by {invitation.invitedByUsername || "a teammate"}
                    </p>
                  </div>
                  <div className="action-row">
                    <button
                      type="button"
                      className="secondary-button"
                      onClick={() => respond(invitation.eventId, "REJECT")}
                    >
                      Reject
                    </button>
                    <button
                      type="button"
                      className="primary-button"
                      onClick={() => respond(invitation.eventId, "ACCEPT")}
                    >
                      Accept
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
