import { useState, useEffect, useRef } from "react";

function ModalBody({ onClose, onConfirm }) {
  const [busy, setBusy] = useState(false);
  const cancelRef = useRef(null);

  useEffect(() => {
    cancelRef.current?.focus();
    const onKey = (e) => e.key === "Escape" && !busy && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [busy, onClose]);

  return (
    <div className="modal-overlay" onMouseDown={(e) => e.target === e.currentTarget && !busy && onClose()}>
      <div className="modal sos-modal" role="dialog" aria-modal="true" aria-labelledby="sos-title">
        <div className="sos-modal-icon" aria-hidden="true">!</div>
        <h2 id="sos-title">Send emergency alert?</h2>
        <p>
          This sends your live location to all of your trusted contacts by SMS and email.
        </p>
        <div className="modal-actions">
          <button ref={cancelRef} type="button" className="btn btn-secondary" onClick={onClose} disabled={busy}>
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={busy}
            onClick={() => {
              setBusy(true);
              onConfirm();
            }}
          >
            {busy ? "Sending…" : "Send SOS Alert"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ModalBody is mounted only while open, so its "busy" state resets every time.
export default function SOSConfirmationModal({ isOpen, onClose, onConfirm }) {
  if (!isOpen) return null;
  return <ModalBody onClose={onClose} onConfirm={onConfirm} />;
}
