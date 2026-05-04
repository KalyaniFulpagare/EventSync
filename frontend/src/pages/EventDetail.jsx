import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  api,
  buildCommentTree,
  formatDateTime,
  formatTimeRange,
  getInitials,
  getRelativeDueLabel,
  toDateTimeLocalInput,
} from "../api";
import { useAuth } from "../context/AuthContext";

const emptyTaskForm = {
  title: "",
  description: "",
  status: "TODO",
  priority: "MEDIUM",
  dueAt: "",
  assigneeId: "",
};

export default function EventDetail() {
  const { eventId } = useParams();
  const navigate = useNavigate();
  const { token, user } = useAuth();
  const [event, setEvent] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [members, setMembers] = useState([]);
  const [comments, setComments] = useState([]);
  const [activity, setActivity] = useState([]);
  const [taskForm, setTaskForm] = useState(emptyTaskForm);
  const [inviteForm, setInviteForm] = useState({ username: "", role: "VIEWER" });
  const [inviteSuggestions, setInviteSuggestions] = useState([]);
  const [inviteLoading, setInviteLoading] = useState(false);
  const [commentText, setCommentText] = useState("");
  const [replyDrafts, setReplyDrafts] = useState({});
  const [editingCommentId, setEditingCommentId] = useState(null);
  const [editCommentText, setEditCommentText] = useState("");
  const [eventForm, setEventForm] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [taskFilter, setTaskFilter] = useState("");
  const deferredInviteQuery = useDeferredValue(inviteForm.username);

  const canManage = event?.currentUserRole === "ADMIN" || event?.currentUserRole === "EDITOR";
  const canAdmin = event?.currentUserRole === "ADMIN";
  const acceptedMembers = useMemo(
    () => members.filter((member) => member.status === "ACCEPTED"),
    [members]
  );
  const commentTree = useMemo(() => buildCommentTree(comments), [comments]);
  const visibleTasks = useMemo(
    () =>
      tasks.filter((task) => !taskFilter || task.status === taskFilter).sort((left, right) => {
        if (!left.dueAt && !right.dueAt) {
          return left.id - right.id;
        }
        if (!left.dueAt) {
          return 1;
        }
        if (!right.dueAt) {
          return -1;
        }
        return new Date(left.dueAt) - new Date(right.dueAt);
      }),
    [taskFilter, tasks]
  );

  const taskSummary = useMemo(() => {
    const completed = tasks.filter((task) => task.status === "COMPLETED").length;
    const blocked = tasks.filter((task) => task.status === "BLOCKED").length;
    const inProgress = tasks.filter((task) => task.status === "IN_PROGRESS").length;
    return {
      completed,
      blocked,
      inProgress,
      completionRate: tasks.length === 0 ? 0 : Math.round((completed / tasks.length) * 100),
    };
  }, [tasks]);

  useEffect(() => {
    loadEventSpace();
  }, [eventId]);

  useEffect(() => {
    let ignore = false;

    async function loadSuggestions() {
      if (!canAdmin || deferredInviteQuery.trim().length < 2) {
        setInviteSuggestions([]);
        return;
      }

      setInviteLoading(true);
      try {
        const results = await api(`/users/search?query=${encodeURIComponent(deferredInviteQuery)}`, {
          token,
        });
        if (!ignore) {
          const existingIds = new Set(members.map((member) => member.user.id));
          setInviteSuggestions(results.filter((candidate) => !existingIds.has(candidate.id)));
        }
      } catch {
        if (!ignore) {
          setInviteSuggestions([]);
        }
      } finally {
        if (!ignore) {
          setInviteLoading(false);
        }
      }
    }

    loadSuggestions();
    return () => {
      ignore = true;
    };
  }, [canAdmin, deferredInviteQuery, members, token]);

  async function loadEventSpace() {
    setLoading(true);
    setError("");
    try {
      const [eventData, taskData, memberData, commentData, activityData] = await Promise.all([
        api(`/events/${eventId}`, { token }),
        api(`/events/${eventId}/tasks`, { token }),
        api(`/events/${eventId}/members`, { token }),
        api(`/events/${eventId}/comments`, { token }),
        api(`/events/${eventId}/activity`, { token }),
      ]);
      setEvent(eventData);
      setTasks(taskData);
      setMembers(memberData);
      setComments(commentData);
      setActivity(activityData);
      setEventForm({
        title: eventData.title,
        description: eventData.description || "",
        location: eventData.location || "",
        startAt: toDateTimeLocalInput(eventData.startAt),
        endAt: toDateTimeLocalInput(eventData.endAt),
        status: eventData.status,
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function updateEvent(eventObj) {
    eventObj.preventDefault();
    try {
      await api(`/events/${eventId}`, {
        method: "PUT",
        token,
        body: eventForm,
      });
      await loadEventSpace();
    } catch (err) {
      setError(err.message);
    }
  }

  async function deleteEvent() {
    if (!window.confirm("Delete this event and all its data?")) {
      return;
    }

    try {
      await api(`/events/${eventId}`, {
        method: "DELETE",
        token,
      });
      navigate("/dashboard");
    } catch (err) {
      setError(err.message);
    }
  }

  async function createTask(eventObj) {
    eventObj.preventDefault();
    try {
      await api(`/events/${eventId}/tasks`, {
        method: "POST",
        token,
        body: {
          ...taskForm,
          assigneeId: taskForm.assigneeId ? Number(taskForm.assigneeId) : null,
        },
      });
      setTaskForm(emptyTaskForm);
      await loadEventSpace();
    } catch (err) {
      setError(err.message);
    }
  }

  async function updateTaskStatus(task, status) {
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
      await loadEventSpace();
    } catch (err) {
      setError(err.message);
    }
  }

  async function deleteTask(taskId) {
    if (!window.confirm("Delete this task?")) {
      return;
    }

    try {
      await api(`/tasks/${taskId}`, {
        method: "DELETE",
        token,
      });
      await loadEventSpace();
    } catch (err) {
      setError(err.message);
    }
  }

  async function inviteMember(eventObj) {
    eventObj.preventDefault();
    try {
      await api(`/events/${eventId}/members/invite`, {
        method: "POST",
        token,
        body: inviteForm,
      });
      setInviteForm({ username: "", role: "VIEWER" });
      setInviteSuggestions([]);
      await loadEventSpace();
    } catch (err) {
      setError(err.message);
    }
  }

  async function changeMemberRole(memberId, role) {
    try {
      await api(`/events/${eventId}/members/${memberId}/role`, {
        method: "PUT",
        token,
        body: { role },
      });
      await loadEventSpace();
    } catch (err) {
      setError(err.message);
    }
  }

  async function removeMember(memberId) {
    if (!window.confirm("Remove this member from the event?")) {
      return;
    }

    try {
      await api(`/events/${eventId}/members/${memberId}`, {
        method: "DELETE",
        token,
      });
      await loadEventSpace();
    } catch (err) {
      setError(err.message);
    }
  }

  async function addComment(eventObj) {
    eventObj.preventDefault();
    try {
      await api(`/events/${eventId}/comments`, {
        method: "POST",
        token,
        body: { content: commentText, taskId: null, parentId: null },
      });
      setCommentText("");
      await loadEventSpace();
    } catch (err) {
      setError(err.message);
    }
  }

  async function addReply(parentId) {
    const content = replyDrafts[parentId]?.trim();
    if (!content) {
      return;
    }

    try {
      await api(`/events/${eventId}/comments`, {
        method: "POST",
        token,
        body: { content, taskId: null, parentId },
      });
      setReplyDrafts((current) => ({ ...current, [parentId]: "" }));
      await loadEventSpace();
    } catch (err) {
      setError(err.message);
    }
  }

  function startEditing(comment) {
    setEditingCommentId(comment.id);
    setEditCommentText(comment.content);
  }

  async function saveEditedComment(comment) {
    try {
      await api(`/comments/${comment.id}`, {
        method: "PUT",
        token,
        body: {
          content: editCommentText,
          taskId: comment.taskId,
          parentId: comment.parentId,
        },
      });
      setEditingCommentId(null);
      setEditCommentText("");
      await loadEventSpace();
    } catch (err) {
      setError(err.message);
    }
  }

  async function deleteComment(commentId) {
    if (!window.confirm("Delete this comment?")) {
      return;
    }

    try {
      await api(`/comments/${commentId}`, {
        method: "DELETE",
        token,
      });
      await loadEventSpace();
    } catch (err) {
      setError(err.message);
    }
  }

  function renderCommentNode(comment, depth = 0) {
    const canEditComment = comment.author.id === user?.id || canAdmin;
    const replyText = replyDrafts[comment.id] || "";

    return (
      <div key={comment.id} className={`comment-node depth-${Math.min(depth, 3)}`}>
        <div className="comment-card">
          <div className="comment-header">
            <div className="comment-author">
              <div className="avatar-badge small-avatar">{getInitials(comment.author.fullName)}</div>
              <div>
                <strong>{comment.author.fullName}</strong>
                <small>{formatDateTime(comment.createdAt)}</small>
              </div>
            </div>
            <div className="action-row">
              <button
                type="button"
                className="ghost-button"
                onClick={() =>
                  setReplyDrafts((current) => ({
                    ...current,
                    [comment.id]: current[comment.id] ?? "",
                  }))
                }
              >
                Reply
              </button>
              {canEditComment ? (
                <button type="button" className="ghost-button" onClick={() => startEditing(comment)}>
                  Edit
                </button>
              ) : null}
              {canEditComment ? (
                <button type="button" className="ghost-button danger-link" onClick={() => deleteComment(comment.id)}>
                  Delete
                </button>
              ) : null}
            </div>
          </div>

          {editingCommentId === comment.id ? (
            <div className="comment-editor">
              <textarea value={editCommentText} onChange={(event) => setEditCommentText(event.target.value)} />
              <div className="action-row">
                <button type="button" className="secondary-button" onClick={() => setEditingCommentId(null)}>
                  Cancel
                </button>
                <button type="button" className="primary-button" onClick={() => saveEditedComment(comment)}>
                  Save
                </button>
              </div>
            </div>
          ) : (
            <p>{comment.content}</p>
          )}

          {replyDrafts[comment.id] !== undefined ? (
            <div className="reply-box">
              <textarea
                value={replyText}
                onChange={(event) =>
                  setReplyDrafts((current) => ({ ...current, [comment.id]: event.target.value }))
                }
                placeholder="Write a reply..."
              />
              <div className="action-row">
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() =>
                    setReplyDrafts((current) => {
                      const next = { ...current };
                      delete next[comment.id];
                      return next;
                    })
                  }
                >
                  Close
                </button>
                <button type="button" className="primary-button" onClick={() => addReply(comment.id)}>
                  Post Reply
                </button>
              </div>
            </div>
          ) : null}
        </div>

        {comment.children?.length ? (
          <div className="comment-children">
            {comment.children.map((child) => renderCommentNode(child, depth + 1))}
          </div>
        ) : null}
      </div>
    );
  }

  if (loading) {
    return <div className="page-shell centered-panel">Loading event workspace...</div>;
  }

  if (!event) {
    return <div className="page-shell centered-panel">Event not found.</div>;
  }

  return (
    <div className="page-shell detail-page">
      <section className="hero-banner event-hero">
        <div className="hero-copy">
          <span className="eyebrow">{event.status}</span>
          <h2>{event.title}</h2>
          <p>{event.description || "No event description yet."}</p>
          <div className="hero-inline-notes">
            <span>{formatTimeRange(event.startAt, event.endAt)}</span>
            <span>{event.location || "Location to be decided"}</span>
            <span>{event.currentUserRole} access</span>
          </div>
        </div>
        <div className="hero-stats">
          <div>
            <strong>{taskSummary.completionRate}%</strong>
            <span>completion rate</span>
          </div>
          <div>
            <strong>{taskSummary.inProgress}</strong>
            <span>in progress</span>
          </div>
          <div>
            <strong>{taskSummary.blocked}</strong>
            <span>blocked tasks</span>
          </div>
        </div>
      </section>

      {error ? <p className="error-text panel">{error}</p> : null}

      <section className="metric-grid">
        <article className="metric-card">
          <span className="metric-label">Team</span>
          <strong>{event.memberCount} members</strong>
          <p>Accepted collaborators visible in the workspace right now.</p>
        </article>
        <article className="metric-card accent-card">
          <span className="metric-label">Execution</span>
          <strong>{taskSummary.completed} completed tasks</strong>
          <p>Track momentum at a glance without digging into every item.</p>
        </article>
        <article className="metric-card">
          <span className="metric-label">Ownership</span>
          <strong>{event.owner.fullName}</strong>
          <p>Event owner with final control over membership and event lifecycle.</p>
        </article>
      </section>

      <section className="two-column-layout detail-layout">
        <div className="stacked-panels">
          <div className="panel">
            <div className="section-header">
              <div>
                <span className="eyebrow subtle-eyebrow">Overview</span>
                <h3>Event Snapshot</h3>
              </div>
              {canAdmin ? (
                <button type="button" className="secondary-button danger-button" onClick={deleteEvent}>
                  Delete Event
                </button>
              ) : null}
            </div>
            <div className="info-grid">
              <div>
                <span>Owner</span>
                <strong>{event.owner.fullName}</strong>
              </div>
              <div>
                <span>Location</span>
                <strong>{event.location || "To be decided"}</strong>
              </div>
              <div>
                <span>Starts</span>
                <strong>{formatDateTime(event.startAt)}</strong>
              </div>
              <div>
                <span>Ends</span>
                <strong>{formatDateTime(event.endAt)}</strong>
              </div>
            </div>
          </div>

          {canManage && eventForm ? (
            <form className="panel form-grid" onSubmit={updateEvent}>
              <div className="section-header">
                <div>
                  <span className="eyebrow subtle-eyebrow">Control panel</span>
                  <h3>Edit Event</h3>
                </div>
              </div>
              <label>
                Title
                <input
                  value={eventForm.title}
                  onChange={(eventObj) => setEventForm({ ...eventForm, title: eventObj.target.value })}
                />
              </label>
              <label>
                Description
                <textarea
                  value={eventForm.description}
                  onChange={(eventObj) => setEventForm({ ...eventForm, description: eventObj.target.value })}
                />
              </label>
              <label>
                Location
                <input
                  value={eventForm.location}
                  onChange={(eventObj) => setEventForm({ ...eventForm, location: eventObj.target.value })}
                />
              </label>
              <div className="form-split">
                <label>
                  Start
                  <input
                    type="datetime-local"
                    value={eventForm.startAt}
                    onChange={(eventObj) => setEventForm({ ...eventForm, startAt: eventObj.target.value })}
                  />
                </label>
                <label>
                  End
                  <input
                    type="datetime-local"
                    value={eventForm.endAt}
                    onChange={(eventObj) => setEventForm({ ...eventForm, endAt: eventObj.target.value })}
                  />
                </label>
              </div>
              <label>
                Status
                <select
                  value={eventForm.status}
                  onChange={(eventObj) => setEventForm({ ...eventForm, status: eventObj.target.value })}
                >
                  <option value="PLANNED">Planned</option>
                  <option value="ONGOING">Ongoing</option>
                  <option value="COMPLETED">Completed</option>
                  <option value="CANCELLED">Cancelled</option>
                </select>
              </label>
              <button className="primary-button">Save Event Changes</button>
            </form>
          ) : null}

          <div className="panel">
            <div className="section-header">
              <div>
                <span className="eyebrow subtle-eyebrow">Execution board</span>
                <h3>Tasks</h3>
              </div>
              <select value={taskFilter} onChange={(eventObj) => setTaskFilter(eventObj.target.value)}>
                <option value="">All statuses</option>
                <option value="TODO">TODO</option>
                <option value="IN_PROGRESS">IN PROGRESS</option>
                <option value="COMPLETED">COMPLETED</option>
                <option value="BLOCKED">BLOCKED</option>
              </select>
            </div>
            <div className="stack-list">
              {visibleTasks.map((task) => (
                <article key={task.id} className="list-card task-card-strong">
                  <div className="task-card-body">
                    <div className="card-badges">
                      <span className={`priority-pill priority-${task.priority.toLowerCase()}`}>{task.priority}</span>
                      <span className={`status-badge status-${task.status.toLowerCase()}`}>
                        {task.status.replaceAll("_", " ")}
                      </span>
                    </div>
                    <strong>{task.title}</strong>
                    <p>{task.description || "No task description."}</p>
                    <small>
                      {task.assignee?.fullName || "Unassigned"} - {getRelativeDueLabel(task.dueAt)}
                    </small>
                  </div>
                  <div className="task-controls stacked-controls">
                    <select value={task.status} onChange={(eventObj) => updateTaskStatus(task, eventObj.target.value)}>
                      <option value="TODO">TODO</option>
                      <option value="IN_PROGRESS">IN PROGRESS</option>
                      <option value="COMPLETED">COMPLETED</option>
                      <option value="BLOCKED">BLOCKED</option>
                    </select>
                    {canManage ? (
                      <button type="button" className="secondary-button" onClick={() => deleteTask(task.id)}>
                        Delete
                      </button>
                    ) : null}
                  </div>
                </article>
              ))}
              {visibleTasks.length === 0 ? (
                <div className="empty-state">
                  <strong>No tasks in this view.</strong>
                  <p>Change the filter or add a task to kick off execution.</p>
                </div>
              ) : null}
            </div>
          </div>

          {canManage ? (
            <form className="panel form-grid" onSubmit={createTask}>
              <div className="section-header">
                <div>
                  <span className="eyebrow subtle-eyebrow">Quick action</span>
                  <h3>Create Task</h3>
                </div>
              </div>
              <label>
                Title
                <input
                  value={taskForm.title}
                  onChange={(eventObj) => setTaskForm({ ...taskForm, title: eventObj.target.value })}
                  placeholder="Confirm venue checklist"
                />
              </label>
              <label>
                Description
                <textarea
                  value={taskForm.description}
                  onChange={(eventObj) => setTaskForm({ ...taskForm, description: eventObj.target.value })}
                />
              </label>
              <div className="form-split">
                <label>
                  Assignee
                  <select
                    value={taskForm.assigneeId}
                    onChange={(eventObj) => setTaskForm({ ...taskForm, assigneeId: eventObj.target.value })}
                  >
                    <option value="">Unassigned</option>
                    {acceptedMembers.map((member) => (
                      <option key={member.id} value={member.user.id}>
                        {member.user.fullName}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Priority
                  <select
                    value={taskForm.priority}
                    onChange={(eventObj) => setTaskForm({ ...taskForm, priority: eventObj.target.value })}
                  >
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                    <option value="URGENT">Urgent</option>
                  </select>
                </label>
              </div>
              <label>
                Due
                <input
                  type="datetime-local"
                  value={taskForm.dueAt}
                  onChange={(eventObj) => setTaskForm({ ...taskForm, dueAt: eventObj.target.value })}
                />
              </label>
              <button className="primary-button">Add Task</button>
            </form>
          ) : null}
        </div>

        <div className="stacked-panels">
          <div className="panel">
            <div className="section-header">
              <div>
                <span className="eyebrow subtle-eyebrow">Collaboration</span>
                <h3>Members</h3>
              </div>
            </div>
            <div className="stack-list">
              {members.map((member) => (
                <article key={member.id} className="list-card member-card">
                  <div className="member-card-main">
                    <div className="avatar-badge small-avatar">{getInitials(member.user.fullName)}</div>
                    <div>
                      <strong>{member.user.fullName}</strong>
                      <p>
                        @{member.user.username} - {member.status}
                      </p>
                    </div>
                  </div>
                  <div className="task-controls stacked-controls">
                    {canAdmin ? (
                      <select
                        value={member.role}
                        onChange={(eventObj) => changeMemberRole(member.id, eventObj.target.value)}
                        disabled={member.user.id === event.owner.id}
                      >
                        <option value="ADMIN">Admin</option>
                        <option value="EDITOR">Editor</option>
                        <option value="VIEWER">Viewer</option>
                      </select>
                    ) : (
                      <span className="role-badge">{member.role}</span>
                    )}
                    {canAdmin && member.user.id !== event.owner.id ? (
                      <button type="button" className="secondary-button" onClick={() => removeMember(member.id)}>
                        Remove
                      </button>
                    ) : null}
                  </div>
                </article>
              ))}
            </div>
          </div>

          {canAdmin ? (
            <form className="panel form-grid invite-panel" onSubmit={inviteMember}>
              <div className="section-header">
                <div>
                  <span className="eyebrow subtle-eyebrow">Grow the team</span>
                  <h3>Invite Member</h3>
                </div>
              </div>
              <label>
                Username or email
                <input
                  value={inviteForm.username}
                  onChange={(eventObj) => setInviteForm({ ...inviteForm, username: eventObj.target.value })}
                  placeholder="Search by username or email"
                />
              </label>
              {inviteLoading ? <small className="muted-text">Looking up matching users...</small> : null}
              {inviteSuggestions.length > 0 ? (
                <div className="suggestion-list">
                  {inviteSuggestions.map((candidate) => (
                    <button
                      key={candidate.id}
                      type="button"
                      className="suggestion-item"
                      onClick={() => setInviteForm({ ...inviteForm, username: candidate.username })}
                    >
                      <span>{candidate.fullName}</span>
                      <small>@{candidate.username}</small>
                    </button>
                  ))}
                </div>
              ) : null}
              <label>
                Role
                <select
                  value={inviteForm.role}
                  onChange={(eventObj) => setInviteForm({ ...inviteForm, role: eventObj.target.value })}
                >
                  <option value="VIEWER">Viewer</option>
                  <option value="EDITOR">Editor</option>
                  <option value="ADMIN">Admin</option>
                </select>
              </label>
              <button className="primary-button">Send Invitation</button>
            </form>
          ) : null}

          <div className="panel">
            <div className="section-header">
              <div>
                <span className="eyebrow subtle-eyebrow">Discussion</span>
                <h3>Comments</h3>
              </div>
            </div>
            <form className="inline-form" onSubmit={addComment}>
              <textarea
                value={commentText}
                onChange={(eventObj) => setCommentText(eventObj.target.value)}
                placeholder="Share an update, blocker, or next step..."
              />
              <button className="primary-button">Post Comment</button>
            </form>
            <div className="comment-thread">
              {commentTree.map((comment) => renderCommentNode(comment))}
              {commentTree.length === 0 ? (
                <div className="empty-state">
                  <strong>No comments yet.</strong>
                  <p>Use this thread to keep decisions and updates attached to the event itself.</p>
                </div>
              ) : null}
            </div>
          </div>

          <div className="panel">
            <div className="section-header">
              <div>
                <span className="eyebrow subtle-eyebrow">Audit trail</span>
                <h3>Activity</h3>
              </div>
            </div>
            <div className="timeline">
              {activity.map((entry) => (
                <div key={entry.id} className="timeline-item">
                  <strong>{entry.action.replaceAll("_", " ")}</strong>
                  <p>{entry.details}</p>
                  <small>
                    {entry.actorUsername} - {formatDateTime(entry.createdAt)}
                  </small>
                </div>
              ))}
              {activity.length === 0 ? <p>No activity recorded yet.</p> : null}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
