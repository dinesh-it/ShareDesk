"use strict";

const $ = (id) => document.getElementById(id);

async function load() {
  const cfg = await new Promise((resolve) =>
    chrome.storage.sync.get(
      { serverUrl: "", password: "", deviceName: "", enabled: true, lastSync: null },
      resolve
    )
  );

  $("serverUrl").value = cfg.serverUrl;
  $("password").value = cfg.password;
  $("deviceName").value = cfg.deviceName;
  $("enabledToggle").checked = cfg.enabled;

  updateStatus(cfg);
}

function updateStatus(cfg) {
  const dot = $("statusDot");
  const text = $("statusText");
  const lastSync = $("lastSync");

  if (!cfg.serverUrl) {
    dot.className = "dot dot-gray";
    text.textContent = "Not configured";
    lastSync.textContent = "";
    return;
  }

  if (!cfg.enabled) {
    dot.className = "dot dot-gray";
    text.textContent = "Sync disabled";
    lastSync.textContent = "";
    return;
  }

  dot.className = "dot dot-green";
  text.textContent = "Active — " + (cfg.deviceName || "Chrome");
  if (cfg.lastSync) {
    const d = new Date(cfg.lastSync);
    lastSync.textContent = d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }
}

$("saveBtn").addEventListener("click", async () => {
  const cfg = {
    serverUrl: $("serverUrl").value.trim().replace(/\/$/, ""),
    password: $("password").value,
    deviceName: $("deviceName").value.trim() || "Chrome",
    enabled: $("enabledToggle").checked,
  };

  await new Promise((resolve) => chrome.storage.sync.set(cfg, resolve));
  updateStatus(cfg);

  // Kick a sync immediately after saving.
  chrome.runtime.sendMessage({ type: "sync-now" });

  $("saveBtn").textContent = "Saved ✓";
  setTimeout(() => ($("saveBtn").textContent = "Save"), 1500);
});

$("syncBtn").addEventListener("click", () => {
  $("syncBtn").disabled = true;
  $("syncBtn").textContent = "Syncing…";
  chrome.runtime.sendMessage({ type: "sync-now" }, () => {
    $("syncBtn").disabled = false;
    $("syncBtn").textContent = "Sync Now";
    // Refresh lastSync display.
    chrome.storage.sync.get({ lastSync: null }, (cfg) => {
      if (cfg.lastSync) {
        const d = new Date(cfg.lastSync);
        $("lastSync").textContent = d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      }
    });
  });
});

$("enabledToggle").addEventListener("change", async () => {
  const enabled = $("enabledToggle").checked;
  await new Promise((resolve) => chrome.storage.sync.set({ enabled }, resolve));
  const cfg = await new Promise((resolve) =>
    chrome.storage.sync.get({ serverUrl: "", deviceName: "", lastSync: null, enabled }, resolve)
  );
  updateStatus(cfg);
});

load();
