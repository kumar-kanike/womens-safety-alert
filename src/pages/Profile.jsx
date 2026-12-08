import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { getProfile, updateProfile } from "../services/api";
import AppLayout from "../components/AppLayout";
import Notice from "../components/Notice";

const FIELDS = [
  ["name", "Full name", "text"],
  ["email", "Email", "email"],
  ["phone", "Phone", "tel"],
];

export default function Profile() {
  const { updateUser } = useAuth();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", phone: "" });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const res = await getProfile();
        const p = res.data || res;
        setProfile(p);
        setForm({ name: p.name || "", email: p.email || "", phone: p.phone || "" });
      } catch (err) {
        setError(err.message || "Failed to load profile.");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const change = (e) => {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
    setError("");
    setSuccess("");
  };

  const cancel = () => {
    setEditing(false);
    setForm({ name: profile?.name || "", email: profile?.email || "", phone: profile?.phone || "" });
    setError("");
  };

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setSaving(true);
    try {
      const res = await updateProfile({ name: form.name.trim(), email: form.email.trim(), phone: form.phone.trim() });
      const updated = res.data || res;
      setProfile(updated);
      updateUser({ name: updated.name, email: updated.email, phone: updated.phone });
      setEditing(false);
      setSuccess("Profile updated successfully.");
    } catch (err) {
      setError(err.message || "Failed to update profile.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppLayout title="Profile" subtitle="Your account details" narrow>
      {loading ? (
        <div className="loading-block"><div className="spinner" role="status" aria-label="Loading" /></div>
      ) : (
        <section className="card">
          <Notice type="error">{error}</Notice>
          <Notice type="success">{success}</Notice>

          {!editing ? (
            <>
              {FIELDS.map(([key, label]) => (
                <div className="kv" key={key}>
                  <div className="label">{label}</div>
                  <p>{profile?.[key] || "Not set"}</p>
                </div>
              ))}
              <div className="kv">
                <div className="label">Member since</div>
                <p>{profile?.createdAt ? new Date(profile.createdAt).toLocaleDateString() : "Unknown"}</p>
              </div>
              <button type="button" className="btn btn-primary" onClick={() => setEditing(true)}>Edit profile</button>
            </>
          ) : (
            <form onSubmit={submit}>
              {FIELDS.map(([key, label, type]) => (
                <div className="field" key={key}>
                  <label htmlFor={key}>{label}</label>
                  <input id={key} name={key} type={type} className="input" value={form[key]} onChange={change} required maxLength={key === "name" ? 100 : undefined} />
                </div>
              ))}
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={cancel} disabled={saving}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? "Saving…" : "Save changes"}</button>
              </div>
            </form>
          )}
        </section>
      )}
    </AppLayout>
  );
}
