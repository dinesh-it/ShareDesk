"use strict";

const POLL_MS = 5000;

let _lastRemoteText = null;
let _lastPushedText = null;

// ── Config ────────────────────────────────────────────────────────────────────

function getConfig() {
  return new Promise((resolve) =>
    chrome.storage.sync.get(
      { serverUrl: "", password: "", deviceName: "", enabled: true },
      resolve
    )
  );
}

function apiHeaders(password) {
  const h = { "Content-Type": "application/json" };
  if (password) h["X-ShareDesk-Password"] = password;
  return h;
}

// ── Clipboard (MV2 background page + clipboardRead/Write permission) ──────────
// navigator.clipboard is available in MV2 background pages on both Chrome and
// Firefox when the clipboardRead/clipboardWrite permissions are declared.

async function readOsClipboard() {
  try {
    return await navigator.clipboard.readText();
  } catch {
    return null;
  }
}

async function writeOsClipboard(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

// ── Sync logic ────────────────────────────────────────────────────────────────

async function pullFromServer(cfg) {
  let res;
  try {
    res = await fetch(cfg.serverUrl + "/api/shared-clipboard", {
      headers: apiHeaders(cfg.password),
    });
  } catch {
    return;
  }
  if (!res.ok) return;

  const entry = await res.json();
  if (!entry || !entry.text) return;
  if (entry.text === _lastRemoteText) return;
  _lastRemoteText = entry.text;

  if (entry.text === _lastPushedText) return;

  await writeOsClipboard(entry.text);
  chrome.storage.sync.set({ lastSync: new Date().toISOString() });
  setBadge("↓");
}

async function pushToServer(cfg, text) {
  try {
    await fetch(cfg.serverUrl + "/api/shared-clipboard", {
      method: "POST",
      headers: apiHeaders(cfg.password),
      body: JSON.stringify({ text, device_name: cfg.deviceName || "Browser" }),
    });
    _lastPushedText = text;
    _lastRemoteText = text;
    chrome.storage.sync.set({ lastSync: new Date().toISOString() });
    setBadge("↑");
  } catch {
    // network error — ignore
  }
}

async function syncTick() {
  const cfg = await getConfig();
  if (!cfg.enabled || !cfg.serverUrl) return;

  const osText = await readOsClipboard();
  if (osText && osText !== _lastPushedText && osText !== _lastRemoteText) {
    await pushToServer(cfg, osText);
    return;
  }

  await pullFromServer(cfg);
}

// ── Badge ─────────────────────────────────────────────────────────────────────

function setBadge(text) {
  chrome.browserAction.setBadgeText({ text });
  setTimeout(() => chrome.browserAction.setBadgeText({ text: "" }), 2000);
}

// ── Polling ───────────────────────────────────────────────────────────────────

setInterval(syncTick, POLL_MS);
syncTick();

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg.type === "sync-now") {
    syncTick().then(() => sendResponse({ ok: true }));
    return true;
  }
});
