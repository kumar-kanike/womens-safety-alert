import { useEffect } from "react";
import { MapContainer, TileLayer, Marker, Popup, Circle, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

// Fix for default marker icons in React/Leaflet
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

const isCoord = (v) => typeof v === "number" && Number.isFinite(v);

// MapContainer's center is only read on first render, so follow position changes manually.
function Recenter({ position }) {
  const map = useMap();
  const [lat, lng] = position;
  useEffect(() => {
    map.setView([lat, lng], map.getZoom());
  }, [map, lat, lng]);
  return null;
}

function FitBounds({ points }) {
  const map = useMap();
  const key = points.map((p) => p.join(",")).join(";");
  useEffect(() => {
    if (points.length > 1) map.fitBounds(points, { padding: [24, 24], maxZoom: 17 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, key]);
  return null;
}

function LocationMarker({ position, label, accuracy }) {
  const hasAccuracy = isCoord(accuracy) && accuracy > 0;
  return (
    <>
      <Marker position={position}>
        <Popup>
          <div style={{ textAlign: "center" }}>
            <strong>{label}</strong>
            {hasAccuracy && <p style={{ margin: "4px 0 0", fontSize: "12px", color: "#666" }}>Accuracy: ±{Math.round(accuracy)}m</p>}
          </div>
        </Popup>
      </Marker>
      {hasAccuracy && (
        <Circle
          center={position}
          radius={accuracy}
          color="#e94f83"
          fillColor="#e94f83"
          fillOpacity={0.15}
          weight={1}
          dashArray="5, 5"
        />
      )}
    </>
  );
}

/**
 * Main Map Component
 * @param {Object} props
 * @param {number} props.latitude - Latitude coordinate
 * @param {number} props.longitude - Longitude coordinate
 * @param {number} props.accuracy - GPS accuracy in meters
 * @param {string} props.label - Label for the marker
 * @param {number} props.zoom - Initial zoom level (default: 15)
 * @param {number} props.height - Map height in pixels (default: 300)
 * @param {boolean} props.interactive - Whether map is interactive (default: true)
 * @param {string} props.className - Additional CSS class
 */
export default function Map({
  latitude,
  longitude,
  accuracy = 0,
  label = "Your Location",
  zoom = 15,
  height = 300,
  interactive = true,
  className = "",
}) {
  // Ensure map container has height
  const containerStyle = {
    height: `${height}px`,
    width: "100%",
    borderRadius: "8px",
    overflow: "hidden",
  };

  // 0 is a valid latitude/longitude, so check for real numbers instead of truthiness.
  if (!isCoord(latitude) || !isCoord(longitude)) {
    return (
      <div style={{ ...containerStyle, display: "flex", alignItems: "center", justifyContent: "center", background: "#f5f5f5", color: "#999" }}>
        Location not available
      </div>
    );
  }

  return (
    <div style={containerStyle} className={className}>
      <MapContainer
        center={[latitude, longitude]}
        zoom={zoom}
        zoomControl={interactive}
        scrollWheelZoom={interactive}
        dragging={interactive}
        touchZoom={interactive}
        doubleClickZoom={interactive}
        boxZoom={interactive}
        keyboard={interactive}
        style={{ height: "100%", width: "100%" }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          maxZoom={19}
        />
        <Recenter position={[latitude, longitude]} />
        <LocationMarker position={[latitude, longitude]} label={label} accuracy={accuracy} />
      </MapContainer>
    </div>
  );
}

/**
 * MiniMap - smaller version for compact displays (e.g., alert list items)
 */
export function MiniMap({ latitude, longitude, height = 120, label }) {
  return <Map latitude={latitude} longitude={longitude} height={height} label={label} zoom={14} interactive={false} />;
}

/**
 * MultiMarkerMap - for displaying multiple locations (e.g., location history)
 */
export function MultiMarkerMap({ locations, height = 300, fitBounds = false }) {
  // locations = [{ latitude, longitude, label, accuracy, timestamp }]

  const validLocations = locations.filter((l) => isCoord(l.latitude) && isCoord(l.longitude));

  if (validLocations.length === 0) {
    return (
      <div style={{ height: `${height}px`, width: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#f5f5f5", color: "#999", borderRadius: "8px" }}>
        No location data available
      </div>
    );
  }

  const center = [validLocations[0].latitude, validLocations[0].longitude];

  return (
    <div style={{ height: `${height}px`, width: "100%", borderRadius: "8px", overflow: "hidden" }}>
      <MapContainer
        center={center}
        zoom={14}
        scrollWheelZoom={true}
        style={{ height: "100%", width: "100%" }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          maxZoom={19}
        />
        {fitBounds && <FitBounds points={validLocations.map((l) => [l.latitude, l.longitude])} />}
        {validLocations.map((loc, index) => (
          <LocationMarker
            key={`${loc.timestamp}-${index}`}
            position={[loc.latitude, loc.longitude]}
            label={loc.label || `Point ${index + 1}`}
            accuracy={loc.accuracy}
          />
        ))}
      </MapContainer>
    </div>
  );
}