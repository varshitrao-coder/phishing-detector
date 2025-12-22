// ---- WHITELIST ----
const WHITELIST = [
  { domain: "127.0.0.1:5000", includeSubdomains: false },
  { domain: "www.mybank.com", includeSubdomains: false }
];

function isWhitelisted(url) {
  try {
    const u = new URL(url);
    const host = u.host;

    return WHITELIST.some(entry =>
      entry.domain === host ||
      (entry.includeSubdomains && host.endsWith("." + entry.domain))
    );
  } catch {
    return false;
  }
}

// ---- QR scanning ----
const video = document.getElementById("cam");

// Ask for camera
navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }})
  .then(stream => {
    video.srcObject = stream;
  })
  .catch(err => {
    alert("Camera access blocked: " + err);
  });

// Continuously scan QR frames
function scanFrame() {
  if (video.readyState !== video.HAVE_ENOUGH_DATA) {
    return requestAnimationFrame(scanFrame);
  }

  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");

  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;

  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);

  const qr = jsQR(imageData.data, canvas.width, canvas.height);

  if (qr) {
    const scannedURL = qr.data;

    if (!isWhitelisted(scannedURL)) {
      alert("⚠️ SCAM ALERT!!\nQR NOT WHITELISTED:\n" + scannedURL);
    } else {
      alert("✅ SAFE QR:\n" + scannedURL);
    }
  }

  requestAnimationFrame(scanFrame);
}

video.addEventListener("playing", () => {
  scanFrame();
});
