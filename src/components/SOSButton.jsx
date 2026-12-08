export default function SOSButton({ onClick, disabled, children }) {
  return (
    <button type="button" className="sos-button" onClick={onClick} disabled={disabled} aria-label="Send SOS emergency alert">
      {children || "SOS"}
    </button>
  );
}
