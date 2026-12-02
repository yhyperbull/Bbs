const DB_NAME = "afterdark-local-v1";
const STORE = "videos";
let db;
let currentObjectURL = null;
const $ = id => document.getElementById(id);

function toast(message) {
  $("toast").textContent = message;
  $("toast").classList.remove("hidden");
  setTimeout(() => $("toast").classList.add("hidden"), 2600);
}
function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: "id" });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
function tx(mode = "readonly") { return db.transaction(STORE, mode).objectStore(STORE); }
function allVideos() {
  return new Promise((resolve, reject) => {
    const req = tx().getAll(); req.onsuccess = () => resolve(req.result); req.onerror = () => reject(req.error);
  });
}
function putVideo(item) {
  return new Promise((resolve, reject) => {
    const req = tx("readwrite").put(item); req.onsuccess = resolve; req.onerror = () => reject(req.error);
  });
}
function deleteVideo(id) {
  return new Promise((resolve, reject) => {
    const req = tx("readwrite").delete(id); req.onsuccess = resolve; req.onerror = () => reject(req.error);
  });
}
function bytes(n) {
  if (n < 1024) return n + " B";
  if (n < 1048576) return (n/1024).toFixed(1) + " KB";
  return (n/1048576).toFixed(1) + " MB";
}
async function renderLibrary() {
  const items = await allVideos();
  const term = $("search").value.toLowerCase();
  const list = $("videoList"); list.innerHTML = "";
  const filtered = items.filter(v => v.name.toLowerCase().includes(term));
  if (!filtered.length) {
    list.innerHTML = `<div class="privacy-card"><strong>No videos found</strong><span>Import videos from Files to begin your private library.</span></div>`;
    return;
  }
  filtered.sort((a,b) => b.added - a.added).forEach(item => {
    const row = document.createElement("div"); row.className = "video-row";
    const thumb = document.createElement("div"); thumb.className = "thumb"; thumb.textContent = "▶";
    const meta = document.createElement("div"); meta.className = "video-meta";
    const name = document.createElement("strong"); name.textContent = item.name;
    const detail = document.createElement("small"); detail.textContent = `${bytes(item.size)} · ${new Date(item.added).toLocaleDateString()}`;
    meta.append(name, detail);
    const play = document.createElement("button"); play.className = "play-row"; play.textContent = "▶"; play.setAttribute("aria-label", "Play " + item.name);
    play.onclick = () => playLocal(item);
    const del = document.createElement("button"); del.className = "delete-row"; del.textContent = "×"; del.setAttribute("aria-label", "Delete " + item.name);
    del.onclick = async () => { if (confirm(`Delete "${item.name}" from AFTERDARK?`)) { await deleteVideo(item.id); renderLibrary(); } };
    row.append(thumb, meta, play, del); list.append(row);
  });
}
function playLocal(item) {
  if (currentObjectURL) URL.revokeObjectURL(currentObjectURL);
  currentObjectURL = URL.createObjectURL(item.blob);
  $("playerTitle").textContent = item.name;
  $("localPlayer").src = currentObjectURL;
  $("playerModal").classList.remove("hidden");
  $("localPlayer").play().catch(() => {});
}
$("closePlayer").onclick = () => {
  $("localPlayer").pause(); $("localPlayer").removeAttribute("src"); $("localPlayer").load();
  $("playerModal").classList.add("hidden");
  if (currentObjectURL) URL.revokeObjectURL(currentObjectURL);
  currentObjectURL = null;
};
$("filePicker").addEventListener("change", async e => {
  const files = [...e.target.files];
  for (const file of files) {
    if (!file.type.startsWith("video/")) continue;
    try {
      await putVideo({ id: crypto.randomUUID(), name: file.name, size: file.size, type: file.type, added: Date.now(), blob: file });
    } catch (err) {
      toast("Import failed. Browser storage may be full.");
      break;
    }
  }
  e.target.value = ""; await renderLibrary(); toast("Import complete");
});
$("search").addEventListener("input", renderLibrary);
document.querySelectorAll(".tab").forEach(btn => btn.onclick = () => {
  document.querySelectorAll(".tab").forEach(b => b.classList.toggle("active", b === btn));
  ["library","online","privacy"].forEach(name => $(name+"Panel").classList.toggle("hidden", name !== btn.dataset.tab));
});
function checkedURL() {
  try {
    const url = new URL($("onlineUrl").value.trim());
    if (!["http:","https:"].includes(url.protocol)) throw new Error();
    return url;
  } catch { toast("Enter a valid HTTP or HTTPS address."); return null; }
}
$("openSite").onclick = () => {
  const url = checkedURL(); if (url) window.open(url.href, "_blank", "noopener,noreferrer");
};
$("playStream").onclick = () => {
  const url = checkedURL(); if (!url) return;
  $("onlinePlayer").src = url.href;
  $("onlinePlayerWrap").classList.remove("hidden");
  $("onlinePlayer").play().catch(() => toast("Playback may require a compatible direct media URL."));
};

function showGate(which) {
  $("ageGate").classList.toggle("hidden", which !== "age");
  $("lockScreen").classList.toggle("hidden", which !== "lock");
  $("mainView").classList.toggle("hidden", which !== "main");
}
async function derivePinHash(pin, saltBytes) {
  const material = await crypto.subtle.importKey("raw", new TextEncoder().encode(pin), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: saltBytes, iterations: 150000, hash: "SHA-256" },
    material, 256
  );
  return [...new Uint8Array(bits)].map(b => b.toString(16).padStart(2, "0")).join("");
}
function fromHex(hex) {
  return new Uint8Array((hex.match(/.{1,2}/g) || []).map(x => parseInt(x, 16)));
}
async function setupPin() {
  const pin = prompt("Create a passcode (4–8 digits):");
  if (!pin) return;
  if (!/^\d{4,8}$/.test(pin)) { toast("Use 4–8 digits."); return; }
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await derivePinHash(pin, salt);
  const saltHex = [...salt].map(b => b.toString(16).padStart(2, "0")).join("");
  localStorage.setItem("afterdark-pin-record", JSON.stringify({ salt: saltHex, hash }));
  toast("Passcode verifier saved on this device.");
}
$("confirmAge").onclick = async () => {
  localStorage.setItem("afterdark-age-confirmed", "yes");
  if (!localStorage.getItem("afterdark-pin-record")) await setupPin();
  showGate(localStorage.getItem("afterdark-pin-record") ? "lock" : "main");
};
$("unlockBtn").onclick = async () => {
  const saved = localStorage.getItem("afterdark-pin-record");
  if (!saved) { await setupPin(); showGate("main"); return; }
  try {
    const record = JSON.parse(saved);
    const candidate = await derivePinHash($("pinInput").value, fromHex(record.salt));
    if (candidate === record.hash) {
      $("pinInput").value = ""; $("lockMessage").textContent = ""; showGate("main");
    } else { $("lockMessage").textContent = "Incorrect passcode."; }
  } catch { $("lockMessage").textContent = "Could not verify passcode."; }
};
$("resetPinBtn").onclick = setupPin;
$("changePin").onclick = setupPin;
function lockApp() { showGate("lock"); $("pinInput").value = ""; }
$("lockBtn").onclick = lockApp;
$("lockNow").onclick = lockApp;
document.addEventListener("visibilitychange", () => { if (document.hidden && localStorage.getItem("afterdark-age-confirmed") === "yes") lockApp(); });
$("clearLibrary").onclick = async () => {
  if (!confirm("Permanently delete all videos imported into this browser's AFTERDARK library?")) return;
  const items = await allVideos();
  for (const item of items) await deleteVideo(item.id);
  await renderLibrary(); toast("Local library cleared.");
};

(async function init() {
  try { db = await openDB(); } catch { toast("Local storage unavailable in this browser."); }
  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  }
  if (!localStorage.getItem("afterdark-age-confirmed")) showGate("age");
  else if (localStorage.getItem("afterdark-pin-record")) showGate("lock");
  else showGate("main");
  if (db) await renderLibrary();
})();
