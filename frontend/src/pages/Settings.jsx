import { useEffect, useState } from "react";
import { api, getInitials } from "../api";
import { useAuth } from "../context/AuthContext";

export default function Settings() {
  const { token, user, refreshProfile } = useAuth();
  const [profileForm, setProfileForm] = useState({
    fullName: "",
    email: "",
    bio: "",
    profilePictureUrl: "",
  });
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
  });
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user) {
      return;
    }
    setProfileForm({
      fullName: user.fullName || "",
      email: user.email || "",
      bio: user.bio || "",
      profilePictureUrl: user.profilePictureUrl || "",
    });
  }, [user]);

  async function saveProfile(event) {
    event.preventDefault();
    setMessage("");
    setError("");
    try {
      await api("/users/me", {
        method: "PUT",
        token,
        body: profileForm,
      });
      await refreshProfile();
      setMessage("Profile updated.");
    } catch (err) {
      setError(err.message);
    }
  }

  async function changePassword(event) {
    event.preventDefault();
    setMessage("");
    setError("");
    try {
      await api("/users/me/password", {
        method: "POST",
        token,
        body: passwordForm,
      });
      setPasswordForm({ currentPassword: "", newPassword: "" });
      setMessage("Password updated.");
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="page-shell">
      <section className="two-column-layout">
        <div className="stacked-panels">
          <div className="panel profile-overview-card">
            <div className="profile-overview-top">
              <div className="avatar-badge profile-avatar">{getInitials(user?.fullName)}</div>
              <div>
                <span className="eyebrow subtle-eyebrow">Account</span>
                <h2>{user?.fullName}</h2>
                <p>@{user?.username}</p>
              </div>
            </div>
            <div className="profile-overview-stats">
              <div>
                <span>Email</span>
                <strong>{user?.email}</strong>
              </div>
              <div>
                <span>Bio</span>
                <strong>{user?.bio || "Add a short profile note"}</strong>
              </div>
            </div>
          </div>

          <form className="panel form-grid" onSubmit={changePassword}>
            <div className="section-header">
              <div>
                <span className="eyebrow subtle-eyebrow">Security</span>
                <h3>Change Password</h3>
              </div>
            </div>
            <label>
              Current password
              <input
                type="password"
                value={passwordForm.currentPassword}
                onChange={(event) =>
                  setPasswordForm({ ...passwordForm, currentPassword: event.target.value })
                }
              />
            </label>
            <label>
              New password
              <input
                type="password"
                value={passwordForm.newPassword}
                onChange={(event) =>
                  setPasswordForm({ ...passwordForm, newPassword: event.target.value })
                }
              />
            </label>
            <button className="primary-button">Update Password</button>
            {message ? <p className="success-text">{message}</p> : null}
            {error ? <p className="error-text">{error}</p> : null}
          </form>
        </div>

        <form className="panel form-grid" onSubmit={saveProfile}>
          <div className="section-header">
            <div>
              <span className="eyebrow">Profile</span>
              <h2>Settings</h2>
            </div>
          </div>
          <label>
            Full name
            <input
              value={profileForm.fullName}
              onChange={(event) => setProfileForm({ ...profileForm, fullName: event.target.value })}
            />
          </label>
          <label>
            Email
            <input
              value={profileForm.email}
              onChange={(event) => setProfileForm({ ...profileForm, email: event.target.value })}
            />
          </label>
          <label>
            Bio
            <textarea
              value={profileForm.bio}
              onChange={(event) => setProfileForm({ ...profileForm, bio: event.target.value })}
            />
          </label>
          <label>
            Profile picture URL
            <input
              value={profileForm.profilePictureUrl}
              onChange={(event) =>
                setProfileForm({ ...profileForm, profilePictureUrl: event.target.value })
              }
            />
          </label>
          <button className="primary-button">Save Profile</button>
        </form>
      </section>
    </div>
  );
}
