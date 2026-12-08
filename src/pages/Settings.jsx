import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { changePassword, deleteAccount } from "../services/api";
import AppLayout from "../components/AppLayout";
import Notice from "../components/Notice";

function PasswordField({ id, label, value, onChange, autoComplete }) {
  const [show, setShow] = useState(false);
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="input-group">
        <input id={id} name={id} type={show ? "text" : "password"} className="input" value={value} onChange={onChange} autoComplete={autoComplete} />
        <button type="button" className="toggle" onClick={() => setShow((s) => !s)} aria-label={`${show ? "Hide" : "Show"} ${label.toLowerCase()}`}>
          {show ? "Hide" : "Show"}
        </button>
      </div>
    </div>
  );
}

const EMPTY_PW = { currentPassword: "", newPassword: "", confirmPassword: "" };

export default function Settings() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [showPw, setShowPw] = useState(false);
  const [pw, setPw] = useState(EMPTY_PW);
  const [pwError, setPwError] = useState("");
  const [pwSuccess, setPwSuccess] = useState("");
  const [pwLoading, setPwLoading] = useState(false);

  const [showDelete, setShowDelete] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const [delError, setDelError] = useState("");
  const [delLoading, setDelLoading] = useState(false);

  const onPw = (e) => {
    setPw((p) => ({ ...p, [e.target.name]: e.target.value }));
    setPwError("");
    setPwSuccess("");
  };

  const submitPw = async (e) => {
    e.preventDefault();
    const { currentPassword, newPassword, confirmPassword } = pw;
    if (!currentPassword || !newPassword || !confirmPassword) return setPwError("All fields are required.");
    if (newPassword.length < 12 || newPassword.length > 72) return setPwError("New password must be 12–72 characters.");
    if (newPassword !== confirmPassword) return setPwError("New passwords do not match.");
    if (currentPassword === newPassword) return setPwError("New password must differ from the current one.");

    setPwLoading(true);
    try {
      await changePassword({ currentPassword, newPassword });
      setPw(EMPTY_PW);
      setShowPw(false);
      setPwSuccess("Password changed successfully.");
    } catch (err) {
      setPwError(err.message || "Failed to change password.");
    } finally {
      setPwLoading(false);
    }
  };

  const removeAccount = async () => {
    if (confirmText !== "DELETE") return setDelError("Please type DELETE to confirm.");
    setDelLoading(true);
    try {
      await deleteAccount();
      logout();
      navigate("/login", { replace: true, state: { message: "Account deleted successfully" } });
    } catch (err) {
      setDelError(err.message || "Failed to delete account.");
      setDelLoading(false);
    }
  };

  return (
    <AppLayout title="Settings" subtitle={user?.email ? `Signed in as ${user.email}` : "Manage your account"} narrow>
      <section className="card">
        <h2 className="card-title">Password</h2>
        <p className="card-sub">Use at least 12 characters.</p>
        <Notice type="success">{pwSuccess}</Notice>
        {!showPw ? (
          <button type="button" className="btn btn-secondary" onClick={() => setShowPw(true)}>Change password</button>
        ) : (
          <form onSubmit={submitPw} noValidate>
            <Notice type="error">{pwError}</Notice>
            <PasswordField id="currentPassword" label="Current password" value={pw.currentPassword} onChange={onPw} autoComplete="current-password" />
            <PasswordField id="newPassword" label="New password" value={pw.newPassword} onChange={onPw} autoComplete="new-password" />
            <PasswordField id="confirmPassword" label="Confirm new password" value={pw.confirmPassword} onChange={onPw} autoComplete="new-password" />
            <div className="form-actions">
              <button type="button" className="btn btn-secondary" disabled={pwLoading} onClick={() => { setShowPw(false); setPw(EMPTY_PW); setPwError(""); }}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={pwLoading}>{pwLoading ? "Updating…" : "Update password"}</button>
            </div>
          </form>
        )}
      </section>

      <section className="card">
        <h2 className="card-title">Session</h2>
        <p className="card-sub">Sign out of SafeHer on this device.</p>
        <button type="button" className="btn btn-secondary" onClick={logout}>Logout</button>
      </section>

      <section className="card danger-zone">
        <h2 className="card-title">Delete account</h2>
        <p className="card-sub">Permanently removes your account, contacts and alert history. This cannot be undone.</p>
        {!showDelete ? (
          <button type="button" className="btn btn-danger" onClick={() => setShowDelete(true)}>Delete my account</button>
        ) : (
          <>
            <Notice type="error">{delError}</Notice>
            <div className="field">
              <label htmlFor="confirmDelete">Type DELETE to confirm</label>
              <input id="confirmDelete" className="input" value={confirmText} onChange={(e) => { setConfirmText(e.target.value); setDelError(""); }} autoComplete="off" />
            </div>
            <div className="form-actions">
              <button type="button" className="btn btn-secondary" disabled={delLoading} onClick={() => { setShowDelete(false); setConfirmText(""); setDelError(""); }}>Cancel</button>
              <button type="button" className="btn btn-danger" disabled={delLoading || confirmText !== "DELETE"} onClick={removeAccount}>{delLoading ? "Deleting…" : "Delete permanently"}</button>
            </div>
          </>
        )}
      </section>
    </AppLayout>
  );
}
