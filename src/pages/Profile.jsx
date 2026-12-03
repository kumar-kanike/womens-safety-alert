import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { getProfile, updateProfile } from "../services/api";
import "./Dashboard.css";

export default function Profile() {
  // useAuth provides logout for AuthContext consumer, but not needed here
  useAuth();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [formData, setFormData] = useState({ name: "", email: "", phone: "" });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const data = await getProfile();
        setProfile(data.data || data);
        setFormData({
          name: (data.data || data).name || "",
          email: (data.data || data).email || "",
          phone: (data.data || data).phone || "",
        });
      } catch (err) {
        console.error("Failed to fetch profile:", err);
        setError(err.message || "Failed to load profile");
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setError("");
    setSuccess("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setSaving(true);

    try {
      const response = await updateProfile({
        name: formData.name.trim(),
        email: formData.email.trim(),
        phone: formData.phone.trim(),
      });

      const updatedUser = response.data || response;
      setProfile(updatedUser);
      setEditing(false);
      setSuccess("Profile updated successfully");

      // Update AuthContext user
      const token = localStorage.getItem("token");
      if (token) {
        try {
          const payload = JSON.parse(atob(token.split(".")[1]));
          const userData = {
            id: payload.userId,
            email: updatedUser.email,
            name: updatedUser.name,
          };
          // Trigger a re-render by dispatching a storage event
          window.dispatchEvent(new CustomEvent("profile-updated", { detail: userData }));
        } catch {
          console.warn("Could not parse token for profile update");
        }
      }
    } catch (err) {
      setError(err.message || "Failed to update profile");
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setEditing(false);
    setFormData({
      name: profile?.name || "",
      email: profile?.email || "",
      phone: profile?.phone || "",
    });
    setError("");
    setSuccess("");
  };

  if (loading) {
    return (
      <div className="profile-container" style={{ padding: "20px" }}>
        <p style={{ textAlign: "center" }}>Loading profile...</p>
      </div>
    );
  }

  return (
    <div className="profile-container" style={{ padding: "20px" }}>
      <h1 style={{ textAlign: "center", marginBottom: "30px" }}>Profile</h1>

      <div style={{
        background: "#fff",
        borderRadius: "12px",
        padding: "25px",
        maxWidth: "500px",
        margin: "0 auto",
        border: "1px solid #eee"
      }}>
        {error && (
          <div style={{
            background: "#fee",
            border: "1px solid #fcc",
            color: "#c00",
            padding: "12px",
            borderRadius: "6px",
            marginBottom: "20px"
          }}>
            {error}
          </div>
        )}
        {success && (
          <div style={{
            background: "#efe",
            border: "1px solid #cfc",
            color: "#080",
            padding: "12px",
            borderRadius: "6px",
            marginBottom: "20px"
          }}>
            {success}
          </div>
        )}

        {!editing ? (
          <>
            <div style={{ marginBottom: "20px" }}>
              <label style={{ color: "#697589", fontSize: "14px" }}>Full Name</label>
              <p style={{ fontSize: "18px", margin: "5px 0" }}>{profile?.name || "Not set"}</p>
            </div>

            <div style={{ marginBottom: "20px" }}>
              <label style={{ color: "#697589", fontSize: "14px" }}>Email</label>
              <p style={{ fontSize: "18px", margin: "5px 0" }}>{profile?.email || "Not set"}</p>
            </div>

            <div style={{ marginBottom: "20px" }}>
              <label style={{ color: "#697589", fontSize: "14px" }}>Phone</label>
              <p style={{ fontSize: "18px", margin: "5px 0" }}>{profile?.phone || "Not set"}</p>
            </div>

            <div style={{ marginBottom: "20px" }}>
              <label style={{ color: "#697589", fontSize: "14px" }}>Member since</label>
              <p style={{ fontSize: "18px", margin: "5px 0" }}>
                {profile?.createdAt ? new Date(profile.createdAt).toLocaleDateString() : "Unknown"}
              </p>
            </div>

            <button
              onClick={() => setEditing(true)}
              style={{
                padding: "10px 20px",
                background: "#e94f83",
                color: "white",
                border: "none",
                borderRadius: "7px",
                cursor: "pointer",
                fontSize: "14px"
              }}
            >
              Edit Profile
            </button>
          </>
        ) : (
          <form onSubmit={handleSubmit}>
            <div style={{ marginBottom: "20px" }}>
              <label htmlFor="name" style={{ display: "block", color: "#697589", fontSize: "14px", marginBottom: "5px" }}>
                Full Name
              </label>
              <input
                id="name"
                name="name"
                type="text"
                value={formData.name}
                onChange={handleChange}
                style={{
                  width: "100%",
                  padding: "10px",
                  border: "1px solid #ddd",
                  borderRadius: "7px",
                  fontSize: "16px",
                  boxSizing: "border-box"
                }}
                required
                maxLength={100}
              />
            </div>

            <div style={{ marginBottom: "20px" }}>
              <label htmlFor="email" style={{ display: "block", color: "#697589", fontSize: "14px", marginBottom: "5px" }}>
                Email
              </label>
              <input
                id="email"
                name="email"
                type="email"
                value={formData.email}
                onChange={handleChange}
                style={{
                  width: "100%",
                  padding: "10px",
                  border: "1px solid #ddd",
                  borderRadius: "7px",
                  fontSize: "16px",
                  boxSizing: "border-box"
                }}
                required
              />
            </div>

            <div style={{ marginBottom: "20px" }}>
              <label htmlFor="phone" style={{ display: "block", color: "#697589", fontSize: "14px", marginBottom: "5px" }}>
                Phone
              </label>
              <input
                id="phone"
                name="phone"
                type="tel"
                value={formData.phone}
                onChange={handleChange}
                style={{
                  width: "100%",
                  padding: "10px",
                  border: "1px solid #ddd",
                  borderRadius: "7px",
                  fontSize: "16px",
                  boxSizing: "border-box"
                }}
                required
              />
            </div>

            <div style={{ display: "flex", gap: "10px" }}>
              <button
                type="submit"
                disabled={saving}
                style={{
                  flex: 1,
                  padding: "12px",
                  background: "#e94f83",
                  color: "white",
                  border: "none",
                  borderRadius: "7px",
                  cursor: saving ? "not-allowed" : "pointer",
                  fontSize: "14px",
                  fontWeight: "600"
                }}
              >
                {saving ? "Saving..." : "Save Changes"}
              </button>
              <button
                type="button"
                onClick={handleCancel}
                disabled={saving}
                style={{
                  flex: 1,
                  padding: "12px",
                  background: "#f3f5f9",
                  color: "#14213d",
                  border: "1px solid #ddd",
                  borderRadius: "7px",
                  cursor: saving ? "not-allowed" : "pointer",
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
    </div>
  );
}