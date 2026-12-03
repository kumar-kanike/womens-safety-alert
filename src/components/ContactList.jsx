/* eslint-disable react-hooks/set-state-in-effect */
import { useState, useEffect, useCallback } from "react";
import { useAuth } from "../context/AuthContext";
import { getContacts, addContact, deleteContact } from "../services/api";
import { useGeolocation } from "../hooks/useGeolocation";

export default function ContactList() {
  const { user } = useAuth();
  useGeolocation(); // Hook usage for location tracking
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    email: "",
    relationship: "",
  });
  const [error, setError] = useState("");

  // UseCallback for stable function reference
  const fetchContacts = useCallback(async () => {
    try {
      const data = await getContacts();
      setContacts(data.data || data);
    } catch (error) {
      console.error("Failed to fetch contacts:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  // Fetch contacts on component mount and when fetchContacts changes
  useEffect(() => {
    fetchContacts();
  }, [fetchContacts]);

  const handleAddContact = async (e) => {
    e.preventDefault();
    setError("");

    // Validation
    if (!formData.name.trim() || !formData.phone.trim()) {
      setError("Name and phone are required.");
      return;
    }

    try {
      const newContact = await addContact({
        name: formData.name.trim(),
        phone: formData.phone.trim(),
        email: formData.email.trim() || undefined,
        relationship: formData.relationship.trim() || undefined,
      });

      setContacts([...contacts, newContact.data || newContact]);
      setShowAddForm(false);
      setFormData({ name: "", phone: "", email: "", relationship: "" });
    } catch (error) {
      setError(error.message || "Failed to add contact");
    }
  };

  const handleDeleteContact = async (contactId) => {
    if (!window.confirm("Are you sure you want to delete this contact?")) return;

    try {
      await deleteContact(contactId);
      setContacts(contacts.filter(c => c._id !== contactId));
    } catch (error) {
      console.error("Failed to delete contact:", error);
      alert("Failed to delete contact");
    }
  };

  if (loading) {
    return <div className="contacts-container"><p>Loading contacts...</p></div>;
  }

  // user is not used yet but may be needed for future features
  // eslint-disable-next-line no-unused-vars
  const { phone } = user || {};

  return (
    <div className="contacts-container">
      <div className="contacts-header">
        <h2>Trusted Contacts</h2>
        <button onClick={() => setShowAddForm(true)}>Add Contact</button>
      </div>

      {contacts.length === 0 ? (
        <p>No trusted contacts yet. Add someone important to you.</p>
      ) : (
        <ul className="contacts-list">
          {contacts.map(contact => (
            <li key={contact._id} className="contact-item">
              <div>
                <strong>{contact.name}</strong>
                <p>{contact.phone}</p>
                {contact.relationship && <p>{contact.relationship}</p>}
              </div>
              <button
                onClick={() => handleDeleteContact(contact._id)}
                className="delete-contact"
                aria-label="Delete contact"
              >
                ✕
              </button>
            </li>
          ))}
        </ul>
      )}

      {showAddForm && (
        <div className="add-contact-form-overlay">
          <div className="add-contact-form">
            <h3>Add Trusted Contact</h3>
            {error && <p className="form-error">{error}</p>}
            <form onSubmit={handleAddContact}>
              <div className="form-group">
                <label>Name *</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={e => setFormData({...formData, name: e.target.value})}
                  required
                />
              </div>
              <div className="form-group">
                <label>Phone *</label>
                <input
                  type="tel"
                  value={formData.phone}
                  onChange={e => setFormData({...formData, phone: e.target.value})}
                  required
                />
              </div>
              <div className="form-group">
                <label>Relationship</label>
                <input
                  type="text"
                  value={formData.relationship}
                  onChange={e => setFormData({...formData, relationship: e.target.value})}
                />
              </div>
              <div className="form-group">
                <label>Email (optional)</label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={e => setFormData({...formData, email: e.target.value})}
                />
              </div>
              <div className="form-actions">
                <button type="button" onClick={() => setShowAddForm(false)}>Cancel</button>
                <button type="submit">Add</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}