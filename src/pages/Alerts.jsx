/* eslint-disable react-hooks/set-state-in-effect */
import { useState, useEffect, useCallback } from "react";
import { useAuth } from "../context/AuthContext";
import {
  getAlerts,
  cancelSOSAlert,
  resolveSOSAlert,
  getAlertNotifications,
  getLocationHistory
} from "../services/api";
import Map, { MultiMarkerMap, MiniMap } from "../components/Map";
import "./Dashboard.css";

export default function Alerts() {
  const { user } = useAuth();
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedAlert, setExpandedAlert] = useState(null);
  const [notifications, setNotifications] = useState([]);

  // UseCallback for stable function reference
  const fetchAlerts = useCallback(async () => {
    try {
      const data = await getAlerts();
      setAlerts(data.data || data);
    } catch (error) {
      console.error("Failed to fetch alerts:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  // Fetch alerts on component mount and when fetchAlerts changes
  useEffect(() => {
    fetchAlerts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCancelAlert = async (alertId) => {
    try {
      await cancelSOSAlert(alertId);
      fetchAlerts();
    } catch {
      alert("Failed to cancel alert");
    }
  };

  const handleResolveAlert = async (alertId) => {
    try {
      await resolveSOSAlert(alertId);
      fetchAlerts();
    } catch {
      alert("Failed to resolve alert");
    }
  };

  const [locationHistory, setLocationHistory] = useState([]);

  const toggleExpandAlert = async (alertId) => {
    if (expandedAlert === alertId) {
      setExpandedAlert(null);
      setLocationHistory([]);
      return;
    }

    try {
      const [notificationsData, locationData] = await Promise.all([
        getAlertNotifications(alertId),
        getLocationHistory(alertId),
      ]);
      setNotifications(notificationsData.data || notificationsData);
      setLocationHistory(locationData.data || locationData);
      setExpandedAlert(alertId);
    } catch (error) {
      console.error("Failed to fetch details:", error);
    }
  };

  if (loading) {
    return (
      <div className="alerts-container" style={{ padding: "20px" }}>
        <p>Loading alerts...</p>
      </div>
    );
  }

  // user is not used yet but may be needed for future features
  // eslint-disable-next-line no-unused-vars
  const { email } = user || {};

  return (
    <div className="alerts-container">
      <h1 style={{ textAlign: "center", marginBottom: "30px" }}>Alert History</h1>

      {alerts.length === 0 ? (
        <p style={{ textAlign: "center" }}>No alerts yet. Your SOS alerts will appear here.</p>
      ) : (
        <ul className="alerts-list">
          {alerts.map(alert => (
            <li key={alert._id} className="alert-item">
              <div>
                <strong>
                  {new Date(alert.triggeredAt).toLocaleString()}
                </strong>
                <p>Status: <span className={`status ${alert.status.toLowerCase()}`}>{alert.status}</span></p>
                {alert.latitude && alert.longitude && (
                  <>
                    <p>Location: {alert.latitude.toFixed(4)}, {alert.longitude.toFixed(4)}</p>
                    <MiniMap
                      latitude={alert.latitude}
                      longitude={alert.longitude}
                      height={100}
                      label="Alert Location"
                    />
                  </>
                )}
                {alert.notificationCount > 0 && (
                  <p>Notifications: {alert.notificationCount} contacts</p>
                )}
                <button
                  onClick={() => toggleExpandAlert(alert._id)}
                  style={{
                    marginTop: "10px",
                    padding: "5px 10px",
                    fontSize: "12px",
                    background: "#f3f5f9",
                    border: "1px solid #ddd",
                    borderRadius: "4px",
                    cursor: "pointer"
                  }}
                >
                  {expandedAlert === alert._id ? "Hide Details" : "View Notifications"}
                </button>
              </div>
              <div>
                {alert.status === "Created" && (
                  <>
                    <button onClick={() => handleResolveAlert(alert._id)}>Resolve</button>
                    <button onClick={() => handleCancelAlert(alert._id)}>Cancel</button>
                  </>
                )}
                {alert.status === "Sent" && (
                  <button onClick={() => handleResolveAlert(alert._id)}>Resolve</button>
                )}
                {alert.status === "Cancelled" && (
                  <button onClick={() => handleResolveAlert(alert._id)}>Mark Resolved</button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      {/* Notifications Detail */}
      {expandedAlert && (
        <div style={{
          background: "#fff",
          borderRadius: "8px",
          padding: "15px",
          marginTop: "10px",
          border: "1px solid #eee"
        }}>
          {expandedAlert && (
            <>
              {/* Location Map */}
              {(() => {
                const alert = alerts.find(a => a._id === expandedAlert);
                if (alert?.latitude && alert?.longitude) {
                  return (
                    <div style={{ marginBottom: "20px" }}>
                      <h4 style={{ marginBottom: "10px" }}>📍 Alert Location</h4>
                      <Map
                        latitude={alert.latitude}
                        longitude={alert.longitude}
                        accuracy={alert.accuracy}
                        label="Alert Triggered Here"
                        height={200}
                        zoom={15}
                      />
                    </div>
                  );
                }
                return null;
              })()}

              {/* Location History */}
              {locationHistory.length > 0 && (
                <div style={{ marginBottom: "20px" }}>
                  <h4 style={{ marginBottom: "10px" }}>📍 Location History ({locationHistory.length} updates)</h4>
                  <MultiMarkerMap
                    locations={locationHistory.map(l => ({
                      latitude: l.latitude,
                      longitude: l.longitude,
                      label: `Update ${new Date(l.recordedAt).toLocaleTimeString()}`,
                      accuracy: l.accuracy,
                      timestamp: l.recordedAt,
                    }))}
                    height={200}
                    fitBounds={true}
                  />
                </div>
              )}

              {/* Notification Details */}
              {notifications.length > 0 && (
                <div>
                  <h4>Notification Details</h4>
                  <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
                    {notifications.map(notification => (
                      <li key={notification._id} style={{
                        padding: "10px",
                        marginBottom: "8px",
                        background: "#f8f9fa",
                        borderRadius: "4px",
                        fontSize: "13px"
                      }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                          <span>{notification.channel.toUpperCase()}</span>
                          <span className={`status ${notification.status.toLowerCase()}`}>
                            {notification.status}
                          </span>
                        </div>
                        {notification.recipientInfo?.phone && (
                          <small style={{ color: "#697589" }}>To: {notification.recipientInfo.phone}</small>
                        )}
                        {notification.recipientInfo?.email && (
                          <small style={{ color: "#697589" }}>To: {notification.recipientInfo.email}</small>
                        )}
                        {notification.errorMessage && (
                          <small style={{ color: "#c62845" }}>Error: {notification.errorMessage}</small>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}