"use strict";

// Inject a marker element so the ShareDesk settings page can detect that
// the extension is installed and active on this origin.
if (!document.getElementById("sharedesk-ext-marker")) {
  const el = document.createElement("div");
  el.id = "sharedesk-ext-marker";
  el.style.display = "none";
  document.documentElement.appendChild(el);
}

// Auto-detect the ShareDesk server LAN URL when visiting any ShareDesk page.
// We identify a ShareDesk page by the presence of the <meta name="shared-clipboard"> tag.
// We fetch /api/server-url which returns the server's LAN IP so the extension
// works correctly even when the browser accessed the page via localhost or a hostname.
if (document.querySelector('meta[name="shared-clipboard"]')) {
  chrome.storage.sync.get({ serverUrl: "" }, (cfg) => {
    if (cfg.serverUrl) return; // already configured, don't overwrite
    fetch("/api/server-url")
      .then((r) => r.json())
      .then((data) => {
        if (data.url) chrome.storage.sync.set({ serverUrl: data.url });
      })
      .catch(() => {
        // fallback to page origin if the endpoint is unreachable
        chrome.storage.sync.set({ serverUrl: window.location.origin });
      });
  });
}
