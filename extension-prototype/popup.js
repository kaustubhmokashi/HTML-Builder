const captureBtn = document.getElementById("captureBtn");
const status = document.getElementById("status");

captureBtn.addEventListener("click", async () => {
  captureBtn.disabled = true;
  status.textContent = "Capturing current tab...";

  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id) {
      throw new Error("No active tab found.");
    }

    const response = await chrome.tabs.sendMessage(tab.id, { type: "capture-page" });
    if (!response?.ok) {
      throw new Error(response?.error || "Could not read the current page.");
    }

    const upload = await fetch("http://127.0.0.1:8010/import-snapshot", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(response.payload),
    });

    if (!upload.ok) {
      throw new Error(`Prototype server returned ${upload.status}. Start python3 prototype_server.py first.`);
    }

    await chrome.tabs.create({ url: "http://127.0.0.1:8010/viewer.html" });
    status.textContent = "Snapshot opened in prototype editor.";
    window.close();
  } catch (error) {
    status.textContent = error.message || "Prototype capture failed.";
    captureBtn.disabled = false;
  }
});
