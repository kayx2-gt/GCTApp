// QRLogin.jsx
import React, { useEffect, useRef, useState, useCallback } from "react";
import { Html5Qrcode } from "html5-qrcode";
import jsQR from "jsqr";
import API_URL from "../config";
import "../Library.css";

export default function QRLogin({ isOpen, closeQRModal, onLoginSuccess }) {
  const scannerRef = useRef(null);
  const isRunningRef = useRef(false);
  const lastScanRef = useRef("");

  const [error, setError] = useState("");
  const [cameraLoading, setCameraLoading] = useState(false);


  const stopScanner = useCallback(async () => {
    if (scannerRef.current && isRunningRef.current) {
      try {
        await scannerRef.current.stop();
      } catch {}
      isRunningRef.current = false;
    }
  }, []);

  const startScanner = useCallback(async () => {
  if (!isOpen) return;
  setCameraLoading(true); // <== only for camera
  setCameraLoading(true);

  if (!scannerRef.current) {
    scannerRef.current = new Html5Qrcode("qr-login-reader");
  }

  try {
    await scannerRef.current.start(
      { facingMode: "environment" },
      { fps: 10, qrbox: 230 },
      async (qrText) => {
        if (!qrText || qrText === lastScanRef.current) return;

        lastScanRef.current = qrText;
        setTimeout(() => (lastScanRef.current = ""), 4000);

        try {
          let parsed;
          try {
            parsed = JSON.parse(qrText);
          } catch {
            parsed = { libraryCardNo: qrText };
          }

          const idValue = parsed.libraryCardNo || parsed.studentNo;
          if (!idValue) throw new Error("Invalid QR");

          const res = await fetch(`${API_URL}/api/student/login-qr`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id: idValue }),
          });

          const data = await res.json();

          if (!data.success) {
            setError("Invalid or inactive student QR");
            return;
          }

          localStorage.setItem("isUser", "true");
          localStorage.setItem("student", JSON.stringify(data.student));
          await stopScanner();
          onLoginSuccess(data.student);
          closeQRModal();
          window.location.reload();
        } catch (err) {
          console.error(err);
          setError("Invalid QR Code");
        }
      },
      () => {}
    );

    isRunningRef.current = true;
    setError("");
  } catch {
    setError("Camera permission denied.");
  } finally {
    setCameraLoading(false);
    setCameraLoading(false);
  }
}, [isOpen, onLoginSuccess, closeQRModal, stopScanner]);


  // ✅ NEW: Handle QR upload from file

const handleFileScan = async (event) => {
  const file = event.target.files[0];
  if (!file) return;

  setError("");
  setCameraLoading(true);

  try {
    const img = new Image();
    img.src = URL.createObjectURL(file);

    await new Promise((resolve) => {
      img.onload = resolve;
    });

    const canvas = document.createElement("canvas");
    canvas.width = img.width;
    canvas.height = img.height;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(img, 0, 0);

    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const code = jsQR(imageData.data, canvas.width, canvas.height);

    if (!code) throw new Error("QR code not found in image");

    let parsed;
    try {
      parsed = JSON.parse(code.data);
    } catch {
      parsed = { libraryCardNo: code.data };
    }

    const idValue = parsed.libraryCardNo || parsed.studentNo;
    if (!idValue) throw new Error("Invalid QR");

    const res = await fetch(`${API_URL}/api/student/login-qr`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: idValue }),
    });

    const data = await res.json();

    if (!data.success) {
      setError("Invalid or inactive student QR");
      return;
    }

    localStorage.setItem("isUser", "true");
    localStorage.setItem("student", JSON.stringify(data.student));
    onLoginSuccess(data.student);
    closeQRModal();
    window.location.reload();
  } catch (err) {
    console.error(err);
    setError("Invalid QR image");
  }

  setCameraLoading(false);
};


  useEffect(() => {
    if (isOpen) startScanner();
    return () => stopScanner();
  }, [isOpen, startScanner, stopScanner]);

  if (!isOpen) return null;

  return (
    <div className="login-overlay" onMouseDown={(e) => e.target === e.currentTarget && closeQRModal()}>
      <div className="login-modal">
        <button className="closeUser" onClick={closeQRModal}>✕</button>

        <div className="inner-frame">
          <h2 className="title">QR Login</h2>

          {/* Only show this when the camera is starting */}
        {cameraLoading && <p className="scanner-status">📷 Starting camera...</p>}

        {/* Show any errors */}
        {error && <p className="error-text">⚠️ {error}</p>}

          <div id="qr-login-reader" style={{ width: "260px", margin: "auto" }}></div>

          {/* ✅ Upload QR Image */}
          <input
            type="file"
            accept="image/*"
            onChange={handleFileScan}
            style={{ marginTop: "15px", display: "block", width: "100%", cursor: "pointer" }}
          />
          <p style={{ fontSize: "12px", textAlign: "center", marginTop: "5px" }}>
            Or upload a QR image
          </p>
        </div>
      </div>
    </div>
  );
}
