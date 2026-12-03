import { useState } from "react";

export default function SOSConfirmationModal({ isOpen, onClose, onConfirm }) {
  const [isProcessing, setIsProcessing] = useState(false);

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" style={{
      position: "fixed",
      top: "0",
      left: "0",
      right: "0",
      bottom: "0",
      backgroundColor: "rgba(0, 0, 0, 0.5)",
      display: "flex",
      justifyContent: "center",
      alignItems: "center",
      zIndex: "1000"
    }}>
      <div className="confirmation-modal" style={{
        background: "#fff",
        borderRadius: "12px",
        padding: "30px",
        maxWidth: "400px",
        textAlign: "center",
        boxShadow: "0 10px 30px rgba(0, 0, 0, 0.3)"
      }}>
        <div style={{
          width: "80px",
          height: "80px",
          borderRadius: "50%",
          background: "#e94f83",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          margin: "0 auto 20px",
          fontSize: "32px"
        }}>
          ⚠️
        </div>

        <h2 style={{ margin: "0 0 15px", color: "#14213d" }}>
          Emergency Alert
        </h2>

        <p style={{ margin: "0 0 25px", color: "#697589", lineHeight: "1.5" }}>
          This will send an emergency alert to your trusted contacts with your current location.
          Are you sure you want to proceed?
        </p>

        <div style={{ display: "flex", gap: "10px", justifyContent: "center" }}>
          <button
            onClick={onClose}
            disabled={isProcessing}
            style={{
              padding: "10px 25px",
              background: "#f3f5f9",
              border: "1px solid #ddd",
              borderRadius: "7px",
              cursor: "pointer",
              fontSize: "14px"
            }}
          >
            Cancel
          </button>
          <button
            onClick={() => {
              setIsProcessing(true);
              onConfirm();
            }}
            disabled={isProcessing}
            style={{
              padding: "10px 25px",
              background: "#e94f83",
              color: "white",
              border: "none",
              borderRadius: "7px",
              cursor: "pointer",
              fontSize: "14px",
              fontWeight: "600"
            }}
          >
            {isProcessing ? "Sending..." : "Send SOS Alert"}
          </button>
        </div>
      </div>
    </div>
  );
}