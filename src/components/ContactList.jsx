/* eslint-disable react-hooks/set-state-in-effect */
import { useState, useEffect, useCallback, useRef } from "react";
import { getContacts, addContact, deleteContact } from "../services/api";
import Notice from "./Notice";

const EMPTY = { name: "", phone: "", email: "", relationship: "" };

export default function ContactList() {
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [formError, setFormError] = useState("");
  const [pageError, setPageError] = useState("");
  const [saving, setSaving] = useState(false);
  const [pendingDelete, setPendingDelete] = useState(null);
  const nameRef = useRef(null);

  const load = useCallback(async () => {
    try {
      const data = await getContacts();
      setContacts(data.data || data);
    } catch (err) {
      setPageError(err.message || "Failed to load contacts.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (showForm) nameRef.current?.focus();
  }, [showForm]);

  const closeForm = () => {
    setShowForm(false);
    setForm(EMPTY);
    setFormError("");
  };

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const handleAdd = async (e) => {
    e.preventDefault();
    setFormError("");
    if (!form.name.trim() || !form.phone.trim()) {
      setFormError("Name and phone are required.");
      return;
    }
    setSaving(true);
    try {
      const created = await addContact({
        name: form.name.trim(),
        phone: form.phone.trim(),
        email: form.email.trim() || undefined,
        relationship: form.relationship.trim() || undefined,
      });
      setContacts((prev) => [...prev, created.data || created]);
      closeForm();
    } catch (err) {
      setFormError(err.message || "Failed to add contact.");
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    const id = pendingDelete._id;
    setPendingDelete(null);
    try {
      await deleteContact(id);
      setContacts((prev) => prev.filter((c) => c._id !== id));
    } catch (err) {
      setPageError(err.message || "Failed to delete contact.");
    }
  };

  if (loading) return <div className="loading-block"><div className="spinner" role="status" aria-label="Loading" /></div>;

  return (
    <>
      <Notice type="error" onClose={() => setPageError("")}>{pageError}</Notice>

      <div className="row" style={{ marginBottom: 16 }}>
        <span className="row-meta">{contacts.length} contact{contacts.length === 1 ? "" : "s"}</span>
        <button type="button" className="btn btn-primary" onClick={() => setShowForm(true)}>+ Add contact</button>
      </div>

      {contacts.length === 0 ? (
        <div className="card empty">No trusted contacts yet. Add someone you trust so they can be alerted in an emergency.</div>
      ) : (
        <ul className="list">
          {contacts.map((c) => (
            <li key={c._id} className="item row">
              <div className="contact-row">
                <div className="avatar" aria-hidden="true">{c.name.charAt(0).toUpperCase()}</div>
                <div className="row-main">
                  <div className="row-title">{c.name}</div>
                  <div className="row-meta">{c.phone}{c.email ? ` · ${c.email}` : ""}</div>
                  {c.relationship && <div className="row-meta">{c.relationship}</div>}
                </div>
              </div>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setPendingDelete(c)} aria-label={`Delete ${c.name}`}>
                Delete
              </button>
            </li>
          ))}
        </ul>
      )}

      {showForm && (
        <div className="modal-overlay" onMouseDown={(e) => e.target === e.currentTarget && closeForm()}>
          <div className="modal" role="dialog" aria-modal="true" aria-labelledby="add-title">
            <h3 id="add-title">Add trusted contact</h3>
            <Notice type="error">{formError}</Notice>
            <form onSubmit={handleAdd} noValidate>
              <div className="field">
                <label htmlFor="c-name">Name *</label>
                <input ref={nameRef} id="c-name" className="input" value={form.name} onChange={set("name")} maxLength={100} autoComplete="off" />
              </div>
              <div className="field">
                <label htmlFor="c-phone">Phone * (with country code)</label>
                <input id="c-phone" className="input" type="tel" placeholder="+919876543210" value={form.phone} onChange={set("phone")} autoComplete="off" />
              </div>
              <div className="field">
                <label htmlFor="c-rel">Relationship</label>
                <input id="c-rel" className="input" value={form.relationship} onChange={set("relationship")} maxLength={50} />
              </div>
              <div className="field">
                <label htmlFor="c-email">Email (optional)</label>
                <input id="c-email" className="input" type="email" value={form.email} onChange={set("email")} autoComplete="off" />
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={closeForm}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? "Adding…" : "Add contact"}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {pendingDelete && (
        <div className="modal-overlay" onMouseDown={(e) => e.target === e.currentTarget && setPendingDelete(null)}>
          <div className="modal" role="alertdialog" aria-modal="true" aria-labelledby="del-title">
            <h3 id="del-title">Delete {pendingDelete.name}?</h3>
            <p className="row-meta">They will no longer be notified when you send an SOS.</p>
            <div className="modal-actions">
              <button type="button" className="btn btn-secondary" onClick={() => setPendingDelete(null)}>Cancel</button>
              <button type="button" className="btn btn-danger" onClick={confirmDelete}>Delete</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
