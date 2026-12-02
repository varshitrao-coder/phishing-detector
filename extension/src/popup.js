// Opens the QR scanner in its own tab (camera prompts do not work inside popups).
document.getElementById("open-scan").addEventListener("click", () => {
  chrome.tabs.create({ url: chrome.runtime.getURL("scan.html") });
});
