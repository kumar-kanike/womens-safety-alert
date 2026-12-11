import { useState, useEffect, useCallback, useRef } from "react";
import { getContacts, getAlerts, createSOSAlert, addLocationUpdate, resolveSOSAlert } from "../services/api";
import { useGeolocation } from "../hooks/useGeolocation";
import AppLayout from "../components/AppLayout";
import Notice from "../components/Notice";
import SOSButton from "../components/SOSButton";
import SOSConfirmationModal from "../components/SOSConfirmationModal";
import Map from "../components/Map";

const ACTIVE = ["Processing", "Sent"];
const TRACKING_WINDOW_MS = 2 * 60 * 60 * 1000; // only auto-resume tracking for alerts < 2h old
const UPDATE_EVERY_MS = 30 * 1000;

export default function Dashboard() {
  const { location, error: locationError, getPosition } = useGeolocation();
  const [contacts, setContacts] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sosLoading, setSosLoading] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [banner, setBanner] = useState(null);
  const [trackingId, setTrackingId] = useState(null);

  const timerRef = useRef(null);
  const trackedRef = useRef(null);
  const dismissedRef = useRef(new Set());

  const refreshAlerts = useCallback(async () => {
    const data = await getAlerts();
    setAlerts(data.data || data);
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const [c, a] = await Promise.all([getContacts(), getAlerts()]);
        setContacts(c.data || c);
        setAlerts(a.data || a);
      } catch (err) {
        setBanner({ type: "error", text: err.message || "Failed to load dashboard data." });
      } finally {
        setLoading(false);
      }
    })();
    // Show the user's position on the map without waiting for an emergency.
    getPosition().catch(() => {});
  }, [getPosition]);

  const stopTracking = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = null;
    trackedRef.current = null;
    setTrackingId(null);
  }, []);

  const startTracking = useCallback(
    (alertId) => {
      if (!alertId || trackedRef.current === alertId || dismissedRef.current.has(alertId)) return;
      if (timerRef.current) clearInterval(timerRef.current);
      trackedRef.current = alertId;
      setTrackingId(alertId);

      const send = async () => {
        try {
          const coords = await getPosition({ fresh: true });
          await addLocationUpdate(alertId, coords);
        } catch (err) {
          // The server answers 404 once the alert was resolved or cancelled elsewhere: stop sending.
          if (/alert not found/i.test(err.message || "")) {
            dismissedRef.current.add(alertId);
            if (timerRef.current) clearInterval(timerRef.current);
            timerRef.current = null;
            trackedRef.current = null;
            setTrackingId(null);
            return;
          }
          console.error("Location update failed:", err.message);
        }
      };
      send();
      timerRef.current = setInterval(send, UPDATE_EVERY_MS);
    },
    [getPosition]
  );

  // Resume tracking for a recent, still-active alert (e.g. after a page refresh).
  useEffect(() => {
    const recent = alerts.find(
      (a) => ACTIVE.includes(a.status) && Date.now() - new Date(a.triggeredAt).getTime() < TRACKING_WINDOW_MS
    );
    if (recent?._id) startTracking(recent._id);
  }, [alerts, startTracking]);

  useEffect(() => stopTracking, [stopTracking]);

  const handleConfirmSOS = async () => {
    setShowConfirmation(false);
    setSosLoading(true);
    setBanner(null);
    try {
      const coords = await getPosition({ fresh: true });
      const result = await createSOSAlert(coords);
      const info = result.data || {};

      if (!info.contactsTotal) {
        setBanner({ type: "warning", text: "Alert saved, but you have no trusted contacts yet. Add contacts so they can be notified." });
      } else if (!info.contactsNotified) {
        setBanner({ type: "error", text: "Alert saved, but no contact could be notified. Please call someone directly." });
      } else {
        setBanner({ type: "success", text: `SOS sent. ${info.contactsNotified} of ${info.contactsTotal} contacts notified.` });
      }

      await refreshAlerts().catch(() => {});
      if (info.alertId) startTracking(info.alertId);
    } catch (err) {
      setBanner({ type: "error", text: err.message || "Failed to send SOS alert. Please try again." });
    } finally {
      setSosLoading(false);
    }
  };

  const handleImSafe = async () => {
    const id = trackedRef.current;
    if (id) dismissedRef.current.add(id);
    stopTracking();
    try {
      if (id) await resolveSOSAlert(id);
      await refreshAlerts();
      setBanner({ type: "success", text: "Location sharing stopped and the alert was marked resolved." });
    } catch (err) {
      setBanner({ type: "error", text: err.message || "Sharing stopped, but the alert could not be marked resolved." });
    }
  };

  const activeAlerts = alerts.filter((a) => ACTIVE.includes(a.status));
  const recent = alerts.slice(0, 5);

  return (
    <AppLayout title="Dashboard" subtitle="Confidence in every step">
      {loading ? (
        <div className="loading-block"><div className="spinner" role="status" aria-label="Loading" /></div>
      ) : (
        <>
          {banner && <Notice type={banner.type} onClose={() => setBanner(null)}>{banner.text}</Notice>}

          <section className="card sos-card" aria-labelledby="sos-heading">
            <h2 id="sos-heading" className="card-title">Emergency Alert</h2>
            <p className="card-sub">Press and confirm to notify your trusted contacts with your live location.</p>
            <SOSButton onClick={() => setShowConfirmation(true)} disabled={sosLoading}>
              {sosLoading ? "Sending…" : "SOS"}
            </SOSButton>

            {location && (
              <p className="location-line">
                Location: {location.latitude.toFixed(4)}, {location.longitude.toFixed(4)} · Accuracy ±{Math.round(location.accuracy)} m
              </p>
            )}
            {locationError && <Notice type="warning">{locationError}</Notice>}

            {location && (
              <div className="map-box">
                <Map latitude={location.latitude} longitude={location.longitude} accuracy={location.accuracy} label="Your current location" height={260} zoom={15} />
              </div>
            )}

            {trackingId && (
              <div className="tracking">
                <div>
                  <strong><span className="pulse" />Live location sharing is on</strong>
                  <p>Your position is sent to your contacts every 30 seconds.</p>
                </div>
                <button type="button" className="btn btn-primary btn-sm" onClick={handleImSafe}>I’m safe – stop sharing</button>
              </div>
            )}
          </section>

          <section className="stats" aria-label="Summary">
            <div className="stat"><strong>{contacts.length}</strong><span>Trusted contacts</span></div>
            <div className="stat"><strong>{activeAlerts.length}</strong><span>Active alerts</span></div>
            <div className="stat"><strong>{alerts.length}</strong><span>Total alerts</span></div>
          </section>

          <section className="section">
            <h2>Recent activity</h2>
            {recent.length === 0 ? (
              <div className="card empty">No alerts yet. Stay safe!</div>
            ) : (
              <ul className="list">
                {recent.map((a) => (
                  <li key={a._id} className="item row">
                    <span className={`status ${a.status.toLowerCase()}`}>{a.status}</span>
                    <span className="row-meta">{new Date(a.triggeredAt).toLocaleString()}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}

      <SOSConfirmationModal isOpen={showConfirmation} onClose={() => setShowConfirmation(false)} onConfirm={handleConfirmSOS} />
    </AppLayout>
  );
}
