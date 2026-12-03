export default function SOSButton({ onClick, disabled, children }) {
  return (
    <button
      className="sos-button"
      onClick={onClick}
      disabled={disabled}
      aria-label="Trigger emergency SOS alert"
    >
      {children || "SOS"}
    </button>
  );
}