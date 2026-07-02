(function () {
  "use strict";

  const { apiFetch, showToast } = window.ShareDesk;
  const form = document.getElementById("settingsForm");
  const alertEl = document.getElementById("settingsAlert");

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const formData = new FormData(form);
    const payload = {};

    for (const [key, value] of formData.entries()) {
      payload[key] = value;
    }
    // Checkboxes are absent from FormData when unchecked.
    ["password_enabled", "lan_only", "enable_qr_code", "enable_device_presence", "enable_auto_clipboard", "enable_shared_clipboard"].forEach((key) => {
      payload[key] = form.querySelector(`[name="${key}"]`).checked ? "true" : "false";
    });

    apiFetch("/api/settings", {
      method: "PUT",
      body: JSON.stringify(payload),
    })
      .then((r) => {
        if (!r.ok) throw new Error("save failed");
        return r.json();
      })
      .then(() => {
        showToast("Settings saved", "success");
        alertEl.classList.add("d-none");
        setTimeout(() => window.location.reload(), 600);
      })
      .catch(() => {
        alertEl.textContent = "Failed to save settings.";
        alertEl.classList.remove("d-none", "alert-success");
        alertEl.classList.add("alert-danger");
      });
  });

  // Show/hide the extension status section when the toggle changes.
  const sharedToggle = document.getElementById("enableSharedClipboard");
  const statusEl = document.getElementById("sharedClipboardStatus");
  if (sharedToggle && statusEl) {
    sharedToggle.addEventListener("change", () => {
      statusEl.classList.toggle("d-none", !sharedToggle.checked);
      if (sharedToggle.checked) checkExtension();
    });
    if (sharedToggle.checked) checkExtension();
  }

  function checkExtension() {
    const detectedEl = document.getElementById("extensionDetected");
    const missingEl = document.getElementById("extensionMissing");
    // The extension injects a <meta name="sharedesk-extension"> tag on pages it can reach,
    // but from settings.html we detect it via a custom DOM marker set by the extension
    // via a content script, or via a window message.
    const marker = document.getElementById("sharedesk-ext-marker");
    if (marker) {
      detectedEl.classList.remove("d-none");
      missingEl.classList.add("d-none");
    } else {
      // Wait briefly for a content-script marker that may arrive just after DOMContentLoaded.
      setTimeout(() => {
        const late = document.getElementById("sharedesk-ext-marker");
        detectedEl.classList.toggle("d-none", !late);
        missingEl.classList.toggle("d-none", !!late);
      }, 600);
    }
  }
})();
