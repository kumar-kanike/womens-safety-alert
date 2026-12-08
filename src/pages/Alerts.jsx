/* eslint-disable react-hooks/set-state-in-effect */
import { useState, useEffect, useCallback } from "react";
import { getAlerts, cancelSOSAlert, resolveSOSAlert, getAlertNotifications, getLocationHistory } from "../services/api";
import Map, { MultiMarkerMap } from "../components/Map";
import AppLayout from "../components/AppLayout";
import Notice from "../components/Notice";

const OPEN = ["Created", "Processing", "Sent", "Failed"];

export default function Alerts() {
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [expanded, setExpanded] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [history, setHistory] = useState([]);
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async () => {
    try {
      const data = await getAlerts();
      setAlerts(data.data || data);
    } catch (err) {
      setError(err.message || "Failed to load alerts.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const act = async (fn, id, failMsg) => {
    setBusyId(id);
    setError("");
    try {
      await fn(id);
      await load();
    } catch (err) {
      setError(err.message || failMsg);
    } finally {
      setBusyId(null);
    }
  };

  const toggle = async (id) => {
    if (expanded === id) {
      setExpanded(null);
      return;
    }
    setBusyId(id);
    try {
      const [n, l] = await Promise.all([getAlertNotifications(id), getLocationHistory(id)]);
      setNotifications(n.data || n);
      setHistory(l.data || l);
      setExpanded(id);
    } catch (err) {
      setError(err.message || "Failed to load alert details.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <AppLayout title="Alert History" subtitle="Every SOS you have sent" narrow>
      <Notice type="error" onClose={() => setError("")}>{error}</Notice>

      {loading ? (
        <div className="loading-block"><div className="spinner" role="status" aria-label="Loading" /></div>
      ) : alerts.length === 0 ? (
        <div className="card empty">No alerts yet. Your SOS alerts will appear here.</div>
      ) : (
        <ul className="list">
          {alerts.map((a) => {
            const isOpen = expanded === a._id;
            const canAct = OPEN.includes(a.status);
            return (
              <li key={a._id} className="item">
                <div className="row">
                  <div className="row-main">
                    <div className="row-title">{new Date(a.triggeredAt).toLocaleString()}</div>
                    <div className="row-meta">
                      <span className={`status ${a.status.toLowerCase()}`}>{a.status}</span>
                      {a.notificationCount > 0 && <> · {a.notificationCount} contact{a.notificationCount === 1 ? "" : "s"}</>}
                    </div>
                    {a.latitude != null && a.longitude != null && (
                      <div className="row-meta">{a.latitude.toFixed(4)}, {a.longitude.toFixed(4)}</div>
                    )}
                  </div>
                  <div className="item-actions">
                    <button type="button" className="btn btn-secondary btn-sm" disabled={busyId === a._id} onClick={() => toggle(a._id)}>
                      {isOpen ? "Hide details" : "View details"}
                    </button>
                    {canAct && (
                      <>
                        <button type="button" className="btn btn-primary btn-sm" disabled={busyId === a._id} onClick={() => act(resolveSOSAlert, a._id, "Failed to resolve alert.")}>Resolve</button>
                        <button type="button" className="btn btn-secondary btn-sm" disabled={busyId === a._id} onClick={() => act(cancelSOSAlert, a._id, "Failed to cancel alert.")}>Cancel</button>
                      </>
                    )}
                  </div>
                </div>

                {isOpen && (
                  <div className="detail">
                    {a.latitude != null && a.longitude != null && (
                      <div>
                        <h4>Alert location</h4>
                        <div className="map-box" style={{ marginTop: 0 }}>
                          <Map latitude={a.latitude} longitude={a.longitude} accuracy={a.accuracy} label="Alert triggered here" height={200} zoom={15} />
                        </div>
                      </div>
                    )}
                    {history.length > 0 && (
                      <div>
                        <h4>Location history ({history.length} updates)</h4>
                        <MultiMarkerMap
                          height={200}
                          fitBounds
                          locations={history.map((l) => ({
                            latitude: l.latitude,
                            longitude: l.longitude,
                            label: `Update ${new Date(l.recordedAt).toLocaleTimeString()}`,
                            accuracy: l.accuracy,
                            timestamp: l.recordedAt,
                          }))}
                        />
                      </div>
                    )}
                    <div>
                      <h4>Notifications</h4>
                      {notifications.length === 0 ? (
                        <p className="row-meta">No notifications were sent for this alert.</p>
                      ) : (
                        notifications.map((n) => (
                          <div key={n._id} className="notif">
                            <div className="row">
                              <strong>{n.channel.toUpperCase()}</strong>
                              <span className={`status ${n.status.toLowerCase()}`}>{n.status}</span>
                            </div>
                            <div className="row-meta">To: {n.recipientInfo?.phone || n.recipientInfo?.email || "—"}</div>
                            {n.errorMessage && <div className="row-meta" style={{ color: "var(--bad)" }}>Error: {n.errorMessage}</div>}
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </AppLayout>
  );
}
