import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { changePassword, deleteAccount } from "../services/api";
import "./Dashboard.css";

export default function Settings() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  // Change Password state
  const [showChangePassword, setShowChangePassword] = useState(false);
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [passwordError, setPasswordError] = useState("");
  const [passwordSuccess, setPasswordSuccess] = useState("");
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Delete Account state
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const handlePasswordChange = (e) => {
    const { name, value } = e.target;
    setPasswordForm((prev) => ({ ...prev, [name]: value }));
    setPasswordError("");
    setPasswordSuccess("");
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setPasswordError("");
    setPasswordSuccess("");

    const { currentPassword, newPassword, confirmPassword } = passwordForm;

    if (!currentPassword || !newPassword || !confirmPassword) {
      setPasswordError("All fields are required");
      return;
    }

    if (newPassword.length < 12 || newPassword.length > 72) {
      setPasswordError("New password must be 12-72 characters");
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError("New passwords do not match");
      return;
    }

    if (currentPassword === newPassword) {
      setPasswordError("New password must be different from current password");
      return;
    }

    try {
      setPasswordLoading(true);
      await changePassword({ currentPassword, newPassword });
      setPasswordSuccess("Password changed successfully");
      setPasswordForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
      setShowChangePassword(false);
    } catch (err) {
      setPasswordError(err.message || "Failed to change password");
    } finally {
      setPasswordLoading(false);
    }
  };

  const handleDeleteConfirmChange = (e) => {
    setDeleteConfirmText(e.target.value);
    setDeleteError("");
  };

  const handleDeleteAccount = async () => {
    if (deleteConfirmText !== "DELETE") {
      setDeleteError("Please type DELETE to confirm");
      return;
    }

    try {
      setDeleteLoading(true);
      await deleteAccount();
      logout();
      navigate("/login", { replace: true, state: { message: "Account deleted successfully" } });
    } catch (err) {
      setDeleteError(err.message || "Failed to delete account");
    } finally {
      setDeleteLoading(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <div className="settings-container" style={{ padding: "20px" }}>
      <h1 style={{ textAlign: "center", marginBottom: "30px" }}>Settings</h1>

      <div style={{
        background: "#fff",
        borderRadius: "12px",
        padding: "25px",
        maxWidth: "500px",
        margin: "0 auto",
        border: "1px solid #eee"
      }}>
        <h3 style={{ marginTop: "0", marginBottom: "20px" }}>Account Settings</h3>

        {user && (
          <p style={{ marginBottom: "20px", color: "#697589" }}>
            Signed in as <strong>{user.email}</strong>
          </p>
        )}

        {/* Change Password Section */}
        <div style={{ marginBottom: "25px", paddingBottom: "20px", borderBottom: "1px solid #eee" }}>
          {!showChangePassword ? (
            <button
              onClick={() => setShowChangePassword(true)}
              style={{
                padding: "12px 20px",
                width: "100%",
                background: "#f3f5f9",
                border: "1px solid #ddd",
                borderRadius: "7px",
                cursor: "pointer",
                fontSize: "14px",
                color: "#14213d",
                fontWeight: "500"
              }}
            >
              Change Password
            </button>
          ) : (
            <form onSubmit={handlePasswordSubmit}>
              <h4 style={{ marginTop: 0, marginBottom: "20px" }}>Change Password</h4>

              {passwordError && (
                <div style={{
                  background: "#fee",
                  border: "1px solid #fcc",
                  color: "#c00",
                  padding: "12px",
                  borderRadius: "6px",
                  marginBottom: "16px"
                }}>
                  {passwordError}
                </div>
              )}
              {passwordSuccess && (
                <div style={{
                  background: "#efe",
                  border: "1px solid #cfc",
                  color: "#080",
                  padding: "12px",
                  borderRadius: "6px",
                  marginBottom: "16px"
                }}>
                  {passwordSuccess}
                </div>
              )}

              <div style={{ marginBottom: "16px" }}>
                <label htmlFor="currentPassword" style={{ display: "block", color: "#697589", fontSize: "14px", marginBottom: "6px" }}>
                  Current Password
                </label>
                <div style={{ position: "relative" }}>
                  <input
                    id="currentPassword"
                    name="currentPassword"
                    type={showCurrentPassword ? "text" : "password"}
                    value={passwordForm.currentPassword}
                    onChange={handlePasswordChange}
                    style={{
                      width: "100%",
                      padding: "12px",
                      border: "1px solid #ddd",
                      borderRadius: "7px",
                      fontSize: "16px",
                      boxSizing: "border-box"
                    }}
                    autoComplete="current-password"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                    style={{
                      position: "absolute",
                      right: "12px",
                      top: "50%",
                      transform: "translateY(-50%)",
                      background: "none",
                      border: "none",
                      color: "#697589",
                      cursor: "pointer",
                      fontSize: "13px"
                    }}
                  >
                    {showCurrentPassword ? "Hide" : "Show"}
                  </button>
                </div>
              </div>

              <div style={{ marginBottom: "16px" }}>
                <label htmlFor="newPassword" style={{ display: "block", color: "#697589", fontSize: "14px", marginBottom: "6px" }}>
                  New Password
                </label>
                <div style={{ position: "relative" }}>
                  <input
                    id="newPassword"
                    name="newPassword"
                    type={showNewPassword ? "text" : "password"}
                    value={passwordForm.newPassword}
                    onChange={handlePasswordChange}
                    style={{
                      width: "100%",
                      padding: "12px",
                      border: "1px solid #ddd",
                      borderRadius: "7px",
                      fontSize: "16px",
                      boxSizing: "border-box"
                    }}
                    autoComplete="new-password"
                    required
                    minLength={12}
                    maxLength={72}
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    style={{
                      position: "absolute",
                      right: "12px",
                      top: "50%",
                      transform: "translateY(-50%)",
                      background: "none",
                      border: "none",
                      color: "#697589",
                      cursor: "pointer",
                      fontSize: "13px"
                    }}
                  >
                    {showNewPassword ? "Hide" : "Show"}
                  </button>
                </div>
                <small style={{ color: "#697589", fontSize: "12px" }}>Must be 12-72 characters</small>
              </div>

              <div style={{ marginBottom: "20px" }}>
                <label htmlFor="confirmPassword" style={{ display: "block", color: "#697589", fontSize: "14px", marginBottom: "6px" }}>
                  Confirm New Password
                </label>
                <div style={{ position: "relative" }}>
                  <input
                    id="confirmPassword"
                    name="confirmPassword"
                    type={showConfirmPassword ? "text" : "password"}
                    value={passwordForm.confirmPassword}
                    onChange={handlePasswordChange}
                    style={{
                      width: "100%",
                      padding: "12px",
                      border: "1px solid #ddd",
                      borderRadius: "7px",
                      fontSize: "16px",
                      boxSizing: "border-box"
                    }}
                    autoComplete="new-password"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    style={{
                      position: "absolute",
                      right: "12px",
                      top: "50%",
                      transform: "translateY(-50%)",
                      background: "none",
                      border: "none",
                      color: "#697589",
                      cursor: "pointer",
                      fontSize: "13px"
                    }}
                  >
                    {showConfirmPassword ? "Hide" : "Show"}
                  </button>
                </div>
              </div>

              <div style={{ display: "flex", gap: "10px" }}>
                <button
                  type="submit"
                  disabled={passwordLoading}
                  style={{
                    flex: 1,
                    padding: "12px",
                    background: "#e94f83",
                    color: "white",
                    border: "none",
                    borderRadius: "7px",
                    cursor: passwordLoading ? "not-allowed" : "pointer",
                    fontSize: "14px",
                    fontWeight: "600"
                  }}
                >
                  {passwordLoading ? "Changing..." : "Change Password"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowChangePassword(false);
                    setPasswordForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
                    setPasswordError("");
                    setPasswordSuccess("");
                  }}
                  disabled={passwordLoading}
                  style={{
                    flex: 1,
                    padding: "12px",
                    background: "#f3f5f9",
                    color: "#14213d",
                    border: "1px solid #ddd",
                    borderRadius: "7px",
                    cursor: passwordLoading ? "not-allowed" : "pointer",
                    fontSize: "14px",
                    fontWeight: "600"
                  }}
                >
                  Cancel
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Delete Account Section */}
        <div style={{ marginBottom: "25px", paddingBottom: "20px", borderBottom: "1px solid #eee" }}>
          {!showDeleteConfirm ? (
            <button
              onClick={() => setShowDeleteConfirm(true)}
              style={{
                padding: "12px 20px",
                width: "100%",
                background: "#fef2f2",
                border: "1px solid #fecaca",
                borderRadius: "7px",
                cursor: "pointer",
                fontSize: "14px",
                color: "#dc2626",
                fontWeight: "500"
              }}
            >
              Delete Account
            </button>
          ) : (
            <div style={{ background: "#fef2f2", border: "1px solid #fecaca", borderRadius: "8px", padding: "20px" }}>
              <h4 style={{ marginTop: 0, marginBottom: "12px", color: "#dc2626" }}>Delete Account</h4>
              <p style={{ color: "#697589", marginBottom: "16px", fontSize: "14px" }}>
                This action is irreversible. All your data including contacts, alerts, and notification history will be permanently deleted.
              </p>
              <p style={{ color: "#697589", marginBottom: "16px", fontSize: "14px" }}>
                Type <strong>DELETE</strong> to confirm:
              </p>
              <input
                type="text"
                value={deleteConfirmText}
                onChange={handleDeleteConfirmChange}
                placeholder="DELETE"
                style={{
                  width: "100%",
                  padding: "12px",
                  border: "1px solid #fecaca",
                  borderRadius: "7px",
                  fontSize: "16px",
                  boxSizing: "border-box",
                  marginBottom: "16px",
                  textTransform: "uppercase"
                }}
              />
              {deleteError && (
                <div style={{
                  background: "#fee",
                  border: "1px solid #fcc",
                  color: "#c00",
                  padding: "12px",
                  borderRadius: "6px",
                  marginBottom: "16px"
                }}>
                  {deleteError}
                </div>
              )}
              <div style={{ display: "flex", gap: "10px" }}>
                <button
                  onClick={handleDeleteAccount}
                  disabled={deleteLoading}
                  style={{
                    flex: 1,
                    padding: "12px",
                    background: "#dc2626",
                    color: "white",
                    border: "none",
                    borderRadius: "7px",
                    cursor: deleteLoading ? "not-allowed" : "pointer",
                    fontSize: "14px",
                    fontWeight: "600"
                  }}
                >
                  {deleteLoading ? "Deleting..." : "Delete My Account"}
                </button>
                <button
                  onClick={() => {
                    setShowDeleteConfirm(false);
                    setDeleteConfirmText("");
                    setDeleteError("");
                  }}
                  disabled={deleteLoading}
                  style={{
                    flex: 1,
                    padding: "12px",
                    background: "#f3f5f9",
                    color: "#14213d",
                    border: "1px solid #ddd",
                    borderRadius: "7px",
                    cursor: deleteLoading ? "not-allowed" : "pointer",
                    fontSize: "14px",
                    fontWeight: "600"
                  }}
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Logout */}
        <button
          onClick={handleLogout}
          style={{
            padding: "12px 20px",
            width: "100%",
            background: "#e94f83",
            color: "white",
            border: "none",
            borderRadius: "7px",
            cursor: "pointer",
            fontSize: "14px",
            fontWeight: "600"
          }}
        >
          Logout
        </button>
      </div>
    </div>
  );
}