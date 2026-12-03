/* eslint-disable react-hooks/set-state-in-effect */
import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
  getContacts,
  getAlerts,
  createSOSAlert,
  addLocationUpdate
} from "../services/api";
import { useGeolocation } from "../hooks/useGeolocation";
import SOSButton from "../components/SOSButton";
import SOSConfirmationModal from "../components/SOSConfirmationModal";
import Map from "../components/Map";

export default function Dashboard() {
  const { user, logout } = useAuth();
  const { location, error, loading: locationLoading, getPosition } = useGeolocation();
  const [contacts, setContacts] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sosLoading, setSosLoading] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [locationTrackingInterval, setLocationTrackingInterval] = useState(null);

  // Fetch contacts and alerts on mount
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [contactsData, alertsData] = await Promise.all([
          getContacts(),
          getAlerts(),
        ]);
        setContacts(contactsData.data || contactsData);
        setAlerts(alertsData.data || alertsData);
      } catch (error) {
        console.error("Failed to fetch data:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const handleSOSTrigger = () => {
    setShowConfirmation(true);
  };

  // Live location tracking
  const startLocationTracking = useCallback((alertId) => {
    // Validate alertId
    if (!alertId) {
      console.error("startLocationTracking called with invalid alertId:", alertId);
      return;
    }

    // Stop any existing interval
    if (locationTrackingInterval) {
      clearInterval(locationTrackingInterval);
    }

    const sendLocationUpdate = async () => {
      try {
        const coords = await getPosition();
        await addLocationUpdate(alertId, coords);
      } catch (error) {
        console.error("Failed to send location update:", error);
      }
    };

    // Send immediately
    sendLocationUpdate();

    // Then every 30 seconds
    const interval = setInterval(sendLocationUpdate, 30000);
    setLocationTrackingInterval(interval);
  }, [locationTrackingInterval, getPosition]);

  const stopLocationTracking = useCallback(() => {
    if (locationTrackingInterval) {
      clearInterval(locationTrackingInterval);
      setLocationTrackingInterval(null);
    }
  }, [locationTrackingInterval]);

  const handleConfirmSOS = async () => {
    setShowConfirmation(false);

    if (!navigator.geolocation) {
      alert("Geolocation is not supported by this browser.");
      return;
    }

    try {
      setSosLoading(true);

      // Get current position
      const coords = await getPosition();

      // Create SOS alert
      const result = await createSOSAlert(coords);

      alert("SOS alert sent! Your trusted contacts have been notified.");

      // Refresh alerts
      const alertsData = await getAlerts();
      setAlerts(alertsData.data || alertsData);

      // Start live location tracking for the new alert
      const newAlertId = result.data?.alertId || result.data?.data?.alertId;
      console.log("SOS result:", result);
      if (newAlertId) {
        startLocationTracking(newAlertId);
      } else {
        console.error("No alertId in SOS response:", result);
      }

    } catch (error) {
      console.error("Failed to send SOS:", error);
      alert(error.message || "Failed to send SOS alert. Please try again.");
    } finally {
      setSosLoading(false);
    }
  };

  const handleCloseConfirmation = () => {
    setShowConfirmation(false);
  };

  // Auto-start tracking for existing active alerts
  useEffect(() => {
    const activeAlert = alerts.find(a => a.status === "Processing" || a.status === "Sent");
    if (activeAlert?._id && !locationTrackingInterval) {
      startLocationTracking(activeAlert._id);
    }
  }, [alerts, locationTrackingInterval, startLocationTracking]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (locationTrackingInterval) {
        clearInterval(locationTrackingInterval);
      }
    };
  }, [locationTrackingInterval]);

  const recentAlerts = alerts.slice(0, 5);
  const activeAlerts = alerts.filter(a => a.status === "Sent" || a.status === "Processing");

  if (loading) {
    return (
      <div className="dashboard-container">
        <p>Loading dashboard...</p>
      </div>
    );
  }

  return (
    <div className="dashboard-container">
      {/* Header */}
      <header className="dashboard-header">
        <div className="header-left">
          <h1>SafeHer</h1>
          <p>Welcome, {user?.name || "User"}</p>
        </div>
        <nav className="dashboard-nav">
          <Link to="/contacts">Contacts</Link>
          <Link to="/alerts">Alert History</Link>
          <Link to="/profile">Profile</Link>
          <Link to="/settings">Settings</Link>
          <button onClick={logout} className="logout-btn">Logout</button>
        </nav>
      </header>

      {/* Main Content */}
      <main className="dashboard-main">
        {/* Hero Section */}
        <section className="dashboard-hero">
          <h2>Confidence in every step</h2>
          <p>Safety at every moment</p>
        </section>

        {/* SOS Card */}
        <section className="dashboard-sos">
          <h3>Emergency Alert</h3>
          <SOSButton
            onClick={handleSOSTrigger}
            disabled={sosLoading || locationLoading}
          >
            {sosLoading ? "Sending..." : "SOS"}
          </SOSButton>

          {location && (
            <div className="location-status">
              <p>Location: {location.latitude.toFixed(4)}, {location.longitude.toFixed(4)}</p>
              <p>Accuracy: ±{location.accuracy}m</p>
            </div>
          )}

          {location && (
            <div style={{ marginTop: "15px" }}>
              <Map
                latitude={location.latitude}
                longitude={location.longitude}
                accuracy={location.accuracy}
                label="Your Current Location"
                height={250}
                zoom={15}
              />
            </div>
          )}

          {activeAlerts.length > 0 && (
            <div className="tracking-status" style={{ marginTop: "10px", padding: "10px", background: "#fff3cd", borderRadius: "8px" }}>
              <strong>📍 Live location tracking active</strong>
              <p style={{ margin: "5px 0 0", fontSize: "13px", color: "#856404" }}>
                Your location is being shared with {activeAlerts.reduce((sum, a) => sum + (a.notificationCount || 0), 0)} contacts
              </p>
              <button
                onClick={stopLocationTracking}
                style={{
                  marginTop: "10px",
                  padding: "5px 10px",
                  background: "#e94f83",
                  color: "white",
                  border: "none",
                  borderRadius: "4px",
                  cursor: "pointer"
                }}
              >
                Stop Location Sharing
              </button>
            </div>
          )}

          {error && (
            <p className="location-error" style={{ color: "red" }}>{error}</p>
          )}
        </section>

        {/* Stats */}
        <section className="dashboard-stats">
          <div className="stat-card">
            <h4>{contacts.length}</h4>
            <p>Trusted Contacts</p>
          </div>
          <div className="stat-card">
            <h4>{activeAlerts.length}</h4>
            <p>Active Alerts</p>
          </div>
          <div className="stat-card">
            <h4>{recentAlerts.length}</h4>
            <p>Total Alerts</p>
          </div>
        </section>

        {/* Recent Alerts */}
        <section className="dashboard-recent">
          <h3>Recent Activity</h3>
          {recentAlerts.length === 0 ? (
            <p>No recent alerts</p>
          ) : (
            <ul>
              {recentAlerts.map(alert => (
                <li key={alert._id}>
                  <span className={`status ${alert.status.toLowerCase()}`}>
                    {alert.status}
                  </span>
                  <span>{new Date(alert.triggeredAt).toLocaleString()}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>

      {/* Confirmation Modal */}
      <SOSConfirmationModal
        isOpen={showConfirmation}
        onClose={handleCloseConfirmation}
        onConfirm={handleConfirmSOS}
      />
    </div>
  );
}