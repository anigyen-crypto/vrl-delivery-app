// ============================================================
// 🚀 VRL DELIVERY APP - Local Storage Version (IndexedDB)
// ============================================================

// ===== DATABASE SETUP =====
const DB_NAME = "VRLDeliveryDB";
const DB_VERSION = 1;
const STORE_NAME = "companies";
const INVOICE_STORE = "invoices";

let db = null;

// Open IndexedDB
function openDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (e) => {
      const database = e.target.result;

      // Companies store
      if (!database.objectStoreNames.contains(STORE_NAME)) {
        const store = database.createObjectStore(STORE_NAME, { keyPath: "id", autoIncrement: true });
        store.createIndex("name", "name", { unique: false });
        store.createIndex("lastVisited", "lastVisited", { unique: false });
      }

      // Invoices store (separate for large images)
      if (!database.objectStoreNames.contains(INVOICE_STORE)) {
        database.createObjectStore(INVOICE_STORE, { keyPath: "id", autoIncrement: true });
      }
    };

    request.onsuccess = (e) => {
      db = e.target.result;
      resolve(db);
    };

    request.onerror = (e) => reject(e.target.error);
  });
}

// ============================================================
// 📦 CRUD OPERATIONS
// ============================================================

// Save company with invoice
async function saveCompanyData(companyData, invoiceBlob) {
  const tx = db.transaction([STORE_NAME, INVOICE_STORE], "readwrite");
  const companyStore = tx.objectStore(STORE_NAME);
  const invoiceStore = tx.objectStore(INVOICE_STORE);

  // Save invoice first if exists
  let invoiceId = null;
  if (invoiceBlob) {
    const invoiceReq = invoiceStore.add({
      data: invoiceBlob,
      createdAt: new Date(),
    });
    invoiceId = await new Promise((resolve, reject) => {
      invoiceReq.onsuccess = () => resolve(invoiceReq.result);
      invoiceReq.onerror = () => reject(invoiceReq.error);
    });
  }

  // Save company
  const company = {
    ...companyData,
    invoiceId: invoiceId,
    visitCount: 0,
    createdAt: new Date(),
    lastVisited: new Date(),
    updatedAt: new Date(),
  };

  const companyReq = companyStore.add(company);
  const companyId = await new Promise((resolve, reject) => {
    companyReq.onsuccess = () => resolve(companyReq.result);
    companyReq.onerror = () => reject(companyReq.error);
  });

  return companyId;
}

// Update company
async function updateCompanyData(id, companyData, invoiceBlob) {
  const tx = db.transaction([STORE_NAME, INVOICE_STORE], "readwrite");
  const companyStore = tx.objectStore(STORE_NAME);
  const invoiceStore = tx.objectStore(INVOICE_STORE);

  // Get existing company
  const existing = await new Promise((resolve, reject) => {
    const req = companyStore.get(id);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });

  if (!existing) throw new Error("Company not found");

  // Save new invoice if provided
  let invoiceId = existing.invoiceId;
  if (invoiceBlob) {
    // Delete old invoice if exists
    if (existing.invoiceId) {
      invoiceStore.delete(existing.invoiceId);
    }
    const invoiceReq = invoiceStore.add({
      data: invoiceBlob,
      createdAt: new Date(),
    });
    invoiceId = await new Promise((resolve, reject) => {
      invoiceReq.onsuccess = () => resolve(invoiceReq.result);
      invoiceReq.onerror = () => reject(invoiceReq.error);
    });
  }

  // Update company
  const updated = {
    ...existing,
    ...companyData,
    invoiceId: invoiceId,
    updatedAt: new Date(),
  };

  const updateReq = companyStore.put(updated);
  await new Promise((resolve, reject) => {
    updateReq.onsuccess = () => resolve();
    updateReq.onerror = () => reject(updateReq.error);
  });

  return id;
}

// Get all companies
async function getAllCompanies() {
  const tx = db.transaction(STORE_NAME, "readonly");
  const store = tx.objectStore(STORE_NAME);
  const request = store.getAll();

  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result || []);
    request.onerror = () => reject(request.error);
  });
}

// Delete company
async function deleteCompanyData(id) {
  const tx = db.transaction([STORE_NAME, INVOICE_STORE], "readwrite");
  const companyStore = tx.objectStore(STORE_NAME);
  const invoiceStore = tx.objectStore(INVOICE_STORE);

  // Get company to find invoice
  const company = await new Promise((resolve, reject) => {
    const req = companyStore.get(id);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });

  // Delete invoice if exists
  if (company && company.invoiceId) {
    invoiceStore.delete(company.invoiceId);
  }

  // Delete company
  const deleteReq = companyStore.delete(id);
  await new Promise((resolve, reject) => {
    deleteReq.onsuccess = () => resolve();
    deleteReq.onerror = () => reject(deleteReq.error);
  });
}

// Get invoice image
async function getInvoiceImage(invoiceId) {
  if (!invoiceId) return null;

  const tx = db.transaction(INVOICE_STORE, "readonly");
  const store = tx.objectStore(INVOICE_STORE);
  const request = store.get(invoiceId);

  return new Promise((resolve, reject) => {
    request.onsuccess = () => {
      const result = request.result;
      if (result) {
        // Convert blob to data URL
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(result.data);
      } else {
        resolve(null);
      }
    };
    request.onerror = () => reject(request.error);
  });
}

// Update visit count
async function updateVisit(id) {
  const tx = db.transaction(STORE_NAME, "readwrite");
  const store = tx.objectStore(STORE_NAME);

  const company = await new Promise((resolve, reject) => {
    const req = store.get(id);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });

  if (!company) return;

  company.visitCount = (company.visitCount || 0) + 1;
  company.lastVisited = new Date();
  company.updatedAt = new Date();

  const updateReq = store.put(company);
  await new Promise((resolve, reject) => {
    updateReq.onsuccess = () => resolve();
    updateReq.onerror = () => reject(updateReq.error);
  });
}

// ============================================================
// 🌐 GLOBAL STATE
// ============================================================
let companies = [];
let selectedLat = null;
let selectedLng = null;
let pickerMap = null;
let pickerMarker = null;
let fullMap = null;
let fullMapMarkers = [];
let invoiceFile = null;
let editingId = null;

// ============================================================
// 🚀 INIT
// ============================================================
document.addEventListener("DOMContentLoaded", async () => {
  try {
    await openDB();
    initTabs();
    initConnectionListener();
    initPickerMap();
    await loadCompanies();
  } catch (err) {
    console.error("Init error:", err);
    showToast("Failed to initialize database", "error");
  }
});

// Re-init maps when Google Maps loads
document.addEventListener("googleMapsReady", () => {
  console.log("Google Maps loaded successfully");
  // Re-initialize picker map if we're on the add tab
  const addTab = document.getElementById("add");
  if (addTab && addTab.classList.contains("active")) {
    const mapEl = document.getElementById("pickerMap");
    if (mapEl && !pickerMap) {
      initPickerMap();
    }
  }
});

document.addEventListener("googleMapsFailed", () => {
  console.warn("Google Maps failed to load - using manual entry only");
});

// ============================================================
// 📑 TAB NAVIGATION
// ============================================================
function initTabs() {
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab));
  });
}

function switchTab(tabName) {
  document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
  document.querySelector(`[data-tab="${tabName}"]`).classList.add("active");

  document.querySelectorAll(".tab-content").forEach((c) => c.classList.remove("active"));
  document.getElementById(tabName).classList.add("active");

  if (tabName === "map") initFullMap();
  if (tabName === "add") {
    setTimeout(() => {
      if (pickerMap && typeof google !== "undefined" && google.maps) {
        google.maps.event.trigger(pickerMap, "resize");
      }
    }, 100);
  }
}

// ============================================================
// 🌐 CONNECTION STATUS
// ============================================================
function initConnectionListener() {
  const dot = document.getElementById("connectionStatus");

  function updateStatus() {
    if (navigator.onLine) {
      dot.classList.remove("offline");
      dot.classList.add("online");
      dot.title = "Online - Local Storage Active";
    } else {
      dot.classList.remove("online");
      dot.classList.add("offline");
      dot.title = "Offline - Still works! Data saved locally";
    }
  }

  window.addEventListener("online", updateStatus);
  window.addEventListener("offline", updateStatus);
  updateStatus();
}

// ============================================================
// 📍 PICKER MAP (Add Company Form)
// ============================================================
function initPickerMap() {
  const mapEl = document.getElementById("pickerMap");

  // Check if Google Maps is available
  if (typeof google === "undefined" || !google.maps) {
    showMapFallback(mapEl, "Map unavailable — use manual entry below ⬇️");
    return;
  }

  const defaultLat = 12.9716;
  const defaultLng = 77.5946;

  pickerMap = new google.maps.Map(mapEl, {
    center: { lat: defaultLat, lng: defaultLng },
    zoom: 12,
    mapTypeControl: false,
    streetViewControl: false,
  });

  pickerMap.addListener("click", (e) => {
    setPickerPin(e.latLng.lat(), e.latLng.lng());
  });
}

function showMapFallback(mapEl, message) {
  mapEl.innerHTML = `
    <div style="
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      height: 100%;
      background: #f5f7fa;
      color: #5f6368;
      text-align: center;
      padding: 20px;
      border: 2px dashed #dadce0;
      border-radius: 8px;
    ">
      <span style="font-size: 40px; margin-bottom: 8px;">🗺️</span>
      <p style="font-size: 14px; font-weight: 600;">${message}</p>
      <p style="font-size: 11px; margin-top: 4px; color: #9aa0a6;">
        Add Google Maps API key in index.html to enable map
      </p>
    </div>
  `;
}

function setPickerPin(lat, lng) {
  selectedLat = lat;
  selectedLng = lng;

  // Update map if available
  if (pickerMap && typeof google !== "undefined" && google.maps) {
    if (pickerMarker) pickerMarker.setMap(null);

    pickerMarker = new google.maps.Marker({
      position: { lat, lng },
      map: pickerMap,
      draggable: true,
    });

    pickerMarker.addListener("dragend", (e) => {
      selectedLat = e.latLng.lat();
      selectedLng = e.latLng.lng();
      updateCoordDisplay();
    });

    pickerMap.setCenter({ lat, lng });
  }

  updateCoordDisplay();
}

function updateCoordDisplay() {
  document.getElementById("latDisplay").textContent = `Lat: ${selectedLat?.toFixed(6) || "--"}`;
  document.getElementById("lngDisplay").textContent = `Lng: ${selectedLng?.toFixed(6) || "--"}`;
}

// ============================================================
// ✍️ MANUAL LOCATION ENTRY
// ============================================================
function manualLocationChange() {
  const lat = parseFloat(document.getElementById("manualLat").value);
  const lng = parseFloat(document.getElementById("manualLng").value);

  if (!isNaN(lat) && !isNaN(lng)) {
    selectedLat = lat;
    selectedLng = lng;
    updateCoordDisplay();
  }
}

function applyManualLocation() {
  const lat = parseFloat(document.getElementById("manualLat").value);
  const lng = parseFloat(document.getElementById("manualLng").value);

  if (isNaN(lat) || isNaN(lng)) {
    showToast("Enter valid latitude and longitude!", "error");
    return;
  }

  if (lat < -90 || lat > 90) {
    showToast("Latitude must be between -90 and 90!", "error");
    return;
  }

  if (lng < -180 || lng > 180) {
    showToast("Longitude must be between -180 and 180!", "error");
    return;
  }

  setPickerPin(lat, lng);
  showToast("Location applied!", "success");
}

function copyFromMap() {
  if (selectedLat === null || selectedLng === null) {
    showToast("No location set on map yet!", "error");
    return;
  }

  document.getElementById("manualLat").value = selectedLat.toFixed(6);
  document.getElementById("manualLng").value = selectedLng.toFixed(6);
  showToast("Coordinates copied!", "success");
}

// ============================================================
// 🔗 GOOGLE MAPS LINK PARSER
// ============================================================
let currentMapsLink = "";

function parseMapsLink() {
  const linkInput = document.getElementById("mapsLink");
  const link = linkInput.value.trim();

  if (!link) {
    currentMapsLink = "";
    return;
  }

  currentMapsLink = link;

  // Try to extract coordinates from various Google Maps URL formats
  let lat = null;
  let lng = null;

  // Format 1: ?q=lat,lng or ?destination=lat,lng
  const coordMatch = link.match(/(?:q|destination|center)=(-?\d+\.?\d*),(-?\d+\.?\d*)/);
  if (coordMatch) {
    lat = parseFloat(coordMatch[1]);
    lng = parseFloat(coordMatch[2]);
  }

  // Format 2: /@lat,lng,zoom
  if (lat === null) {
    const atMatch = link.match(/@(-?\d+\.?\d*),(-?\d+\.?\d*)/);
    if (atMatch) {
      lat = parseFloat(atMatch[1]);
      lng = parseFloat(atMatch[2]);
    }
  }

  // Format 3: !3d lat !4d lng
  if (lat === null) {
    const dMatch = link.match(/!3d(-?\d+\.?\d*)!4d(-?\d+\.?\d*)/);
    if (dMatch) {
      lat = parseFloat(dMatch[1]);
      lng = parseFloat(dMatch[2]);
    }
  }

  // If coordinates found, update location
  if (lat !== null && lng !== null && !isNaN(lat) && !isNaN(lng)) {
    selectedLat = lat;
    selectedLng = lng;

    // Update manual inputs
    document.getElementById("manualLat").value = lat.toFixed(6);
    document.getElementById("manualLng").value = lng.toFixed(6);

    // Update map pin
    setPickerPin(lat, lng);

    showToast("📍 Location extracted from link!", "success");
  } else {
    showToast("⚠️ Link saved, but couldn't extract coordinates. Enter manually.", "error");
  }
}

function getMapsLink() {
  return currentMapsLink;
}

function useCurrentLocation() {
  if (!navigator.geolocation) {
    showToast("Geolocation not supported", "error");
    return;
  }

  showToast("Getting your location...");

  navigator.geolocation.getCurrentPosition(
    (pos) => {
      const { latitude, longitude } = pos.coords;
      setPickerPin(latitude, longitude);

      // Fill manual inputs too
      document.getElementById("manualLat").value = latitude.toFixed(6);
      document.getElementById("manualLng").value = longitude.toFixed(6);

      // Try to get address (only if Google Maps available)
      if (typeof google !== "undefined" && google.maps && google.maps.Geocoder) {
        const geocoder = new google.maps.Geocoder();
        geocoder.geocode({ location: { lat: latitude, lng: longitude } }, (results, status) => {
          if (status === "OK" && results[0]) {
            document.getElementById("companyAddress").value = results[0].formatted_address;
          }
        });
      }

      showToast("Location set!", "success");
    },
    (err) => {
      showToast("Failed to get location: " + err.message, "error");
    },
    { enableHighAccuracy: true, timeout: 10000 }
  );
}

// ============================================================
// 🧾 INVOICE IMAGE
// ============================================================
function previewInvoice(event) {
  const file = event.target.files[0];
  if (!file) return;

  if (file.size > 5 * 1024 * 1024) {
    showToast("Image too large! Max 5MB.", "error");
    event.target.value = "";
    return;
  }

  invoiceFile = file;

  const reader = new FileReader();
  reader.onload = (e) => {
    document.getElementById("invoiceImg").src = e.target.result;
    document.getElementById("invoicePreview").classList.remove("hidden");
  };
  reader.readAsDataURL(file);
}

function removeInvoice() {
  invoiceFile = null;
  document.getElementById("invoiceInput").value = "";
  document.getElementById("invoicePreview").classList.add("hidden");
  document.getElementById("invoiceImg").src = "";
}

// ============================================================
// 💾 SAVE COMPANY
// ============================================================
async function saveCompany(event) {
  event.preventDefault();

  const name = document.getElementById("companyName").value.trim();
  const address = document.getElementById("companyAddress").value.trim();
  const phone = document.getElementById("companyPhone").value.trim();
  const landmark = document.getElementById("companyLandmark").value.trim();
  const notes = document.getElementById("companyNotes").value.trim();
  const mapsLink = document.getElementById("mapsLink").value.trim();

  if (!name) {
    showToast("Company name is required!", "error");
    return;
  }

  if (selectedLat === null && selectedLng === null && !mapsLink) {
    showToast("Please set location (map, GPS, manual, or link)!", "error");
    return;
  }

  const saveBtn = document.getElementById("saveBtn");
  saveBtn.disabled = true;
  saveBtn.textContent = "⏳ Saving...";

  try {
    const companyData = {
      name,
      address,
      phone,
      landmark,
      notes,
      lat: selectedLat || 0,
      lng: selectedLng || 0,
      mapsLink: mapsLink || "",
    };

    if (editingId) {
      await updateCompanyData(editingId, companyData, invoiceFile);
      showToast("Company updated!", "success");
    } else {
      await saveCompanyData(companyData, invoiceFile);
      showToast("Company saved!", "success");
    }

    clearForm();
    editingId = null;
    await loadCompanies();
    switchTab("companies");
  } catch (err) {
    console.error("Save error:", err);
    showToast("Error saving: " + err.message, "error");
  } finally {
    saveBtn.disabled = false;
    saveBtn.textContent = "💾 Save Company";
  }
}

function clearForm() {
  document.getElementById("companyForm").reset();
  document.getElementById("invoicePreview").classList.add("hidden");
  document.getElementById("formTitle").textContent = "📍 Save New Company";
  document.getElementById("manualLat").value = "";
  document.getElementById("manualLng").value = "";
  document.getElementById("mapsLink").value = "";
  invoiceFile = null;
  selectedLat = null;
  selectedLng = null;
  currentMapsLink = "";
  document.getElementById("latDisplay").textContent = "Lat: --";
  document.getElementById("lngDisplay").textContent = "Lng: --";
  if (pickerMarker) {
    pickerMarker.setMap(null);
    pickerMarker = null;
  }
}

// ============================================================
// 📒 LOAD & RENDER COMPANIES
// ============================================================
async function loadCompanies() {
  try {
    companies = await getAllCompanies();

    // Sort by updated date (newest first)
    companies.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));

    // Load invoice images for each company
    for (let c of companies) {
      if (c.invoiceId) {
        c.invoiceDataUrl = await getInvoiceImage(c.invoiceId);
      }
    }

    renderCompanies();
    renderRecentList();
    renderHomeStats();
  } catch (err) {
    console.error("Load error:", err);
    document.getElementById("companyList").innerHTML =
      '<p class="empty-msg">❌ Failed to load companies.</p>';
  }
}

function renderCompanies() {
  const container = document.getElementById("companyList");
  const search = document.getElementById("companySearch").value.toLowerCase();
  const sortBy = document.getElementById("sortSelect").value;

  let filtered = companies.filter(
    (c) =>
      c.name.toLowerCase().includes(search) ||
      (c.address && c.address.toLowerCase().includes(search)) ||
      (c.landmark && c.landmark.toLowerCase().includes(search))
  );

  if (sortBy === "recent") {
    filtered.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  } else if (sortBy === "alphabetical") {
    filtered.sort((a, b) => a.name.localeCompare(b.name));
  } else if (sortBy === "nearest") {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const { latitude, longitude } = pos.coords;
          filtered.sort((a, b) => {
            const distA = getDistance(latitude, longitude, a.lat, a.lng);
            const distB = getDistance(latitude, longitude, b.lat, b.lng);
            return distA - distB;
          });
          displayCompanyList(filtered, container);
        },
        () => displayCompanyList(filtered, container),
        { timeout: 5000 }
      );
      return;
    }
  }

  displayCompanyList(filtered, container);
}

function displayCompanyList(list, container) {
  if (list.length === 0) {
    container.innerHTML = '<p class="empty-msg">No companies found. Add one!</p>';
    return;
  }

  container.innerHTML = list
    .map(
      (c) => `
    <div class="company-card" onclick="showDetail(${c.id})">
      <div class="company-avatar">${c.name.charAt(0).toUpperCase()}</div>
      <div class="company-info">
        <h3>${escapeHtml(c.name)}</h3>
        <p>${escapeHtml(c.landmark || c.address || "No address")}</p>
        <div class="company-meta">
          <span class="visited">👁 ${c.visitCount || 0} visits</span>
          ${c.lastVisited ? `<span>📅 ${formatDate(c.lastVisited)}</span>` : ""}
          ${c.invoiceId ? `<span>🧾 Invoice</span>` : ""}
        </div>
      </div>
      <div class="company-actions">
        <button class="btn-navigate" onclick="event.stopPropagation(); navigateTo(${c.lat}, ${c.lng}, ${c.id}, '${c.mapsLink || ''}')">
          🧭 Navigate
        </button>
      </div>
    </div>
  `
    )
    .join("");
}

function renderRecentList() {
  const container = document.getElementById("recentList");
  const recent = companies
    .filter((c) => c.lastVisited)
    .sort((a, b) => new Date(b.lastVisited) - new Date(a.lastVisited))
    .slice(0, 3);

  if (recent.length === 0) {
    container.innerHTML = '<p class="empty-msg">No visits yet. Add your first company!</p>';
    return;
  }

  container.innerHTML = recent
    .map(
      (c) => `
    <div class="company-card" onclick="showDetail(${c.id})">
      <div class="company-avatar">${c.name.charAt(0).toUpperCase()}</div>
      <div class="company-info">
        <h3>${escapeHtml(c.name)}</h3>
        <p>Last visited: ${formatDate(c.lastVisited)}</p>
      </div>
      <div class="company-actions">
        <button class="btn-navigate" onclick="event.stopPropagation(); navigateTo(${c.lat}, ${c.lng}, ${c.id}, '${c.mapsLink || ''}')">
          🧭 Go
        </button>
      </div>
    </div>
  `
    )
    .join("");
}

function renderHomeStats() {
  document.getElementById("totalCompanies").textContent = companies.length;

  const totalInvoices = companies.filter((c) => c.invoiceId).length;
  document.getElementById("totalInvoices").textContent = totalInvoices;

  const oneMonthAgo = new Date();
  oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1);
  const recent = companies.filter((c) => c.lastVisited && new Date(c.lastVisited) >= oneMonthAgo);
  document.getElementById("recentVisits").textContent = recent.length;
}

// ============================================================
// 🗺️ FULL MAP (Map Tab)
// ============================================================
function initFullMap() {
  const mapEl = document.getElementById("fullMap");

  // Check if Google Maps is available
  if (typeof google === "undefined" || !google.maps) {
    showMapFallback(mapEl, "Map requires Google Maps API key");
    return;
  }

  if (!fullMap) {
    fullMap = new google.maps.Map(mapEl, {
      center: { lat: 12.9716, lng: 77.5946 },
      zoom: 11,
      mapTypeControl: true,
      streetViewControl: false,
    });
  }

  fullMapMarkers.forEach((m) => m.setMap(null));
  fullMapMarkers = [];

  companies.forEach((c) => {
    const marker = new google.maps.Marker({
      position: { lat: c.lat, lng: c.lng },
      map: fullMap,
      title: c.name,
      icon: {
        url: "https://maps.google.com/mapfiles/ms/icons/blue-dot.png",
      },
    });

    const infoWindow = new google.maps.InfoWindow({
      content: `
        <div style="padding:8px;max-width:200px;">
          <strong>${escapeHtml(c.name)}</strong>
          <p style="font-size:12px;color:#666;margin:4px 0;">${escapeHtml(c.landmark || c.address || "")}</p>
          <a href="https://www.google.com/maps/dir/?api=1&destination=${c.lat},${c.lng}" 
             target="_blank" 
             style="color:#1a73e8;font-size:12px;">
            🧭 Navigate →
          </a>
        </div>
      `,
    });

    marker.addListener("click", () => infoWindow.open(fullMap, marker));
    fullMapMarkers.push(marker);
  });

  if (fullMapMarkers.length > 0) {
    const bounds = new google.maps.LatLngBounds();
    fullMapMarkers.forEach((m) => bounds.extend(m.getPosition()));
    fullMap.fitBounds(bounds);
    if (fullMapMarkers.length === 1) fullMap.setZoom(15);
  }

  setTimeout(() => google.maps.event.trigger(fullMap, "resize"), 100);
}

// ============================================================
// 🧭 NAVIGATION
// ============================================================
function navigateTo(lat, lng, companyId, mapsLink) {
  if (companyId) {
    updateVisit(companyId);
  }

  // Use saved maps link if available
  if (mapsLink) {
    window.open(mapsLink, "_blank");
  } else {
    // Fallback to coordinates
    const url = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
    window.open(url, "_blank");
  }
}

// ============================================================
// 📋 COMPANY DETAIL MODAL
// ============================================================
async function showDetail(id) {
  const c = companies.find((comp) => comp.id === id);
  if (!c) return;

  const invoiceHtml = c.invoiceDataUrl
    ? `<div class="detail-invoices">
        <img src="${c.invoiceDataUrl}" alt="Invoice" onclick="window.open('${c.invoiceDataUrl}','_blank')" />
      </div>`
    : '<p style="color:#999;">No invoice</p>';

  document.getElementById("detailBody").innerHTML = `
    <div class="detail-header">
      <div class="company-avatar">${c.name.charAt(0).toUpperCase()}</div>
      <h2>${escapeHtml(c.name)}</h2>
      <p>${c.visitCount || 0} visits • Added ${c.createdAt ? formatDate(c.createdAt) : "unknown"}</p>
    </div>

    ${c.address ? `
      <div class="detail-section">
        <h3>📍 Address</h3>
        <p>${escapeHtml(c.address)}</p>
      </div>` : ""}

    ${c.phone ? `
      <div class="detail-section">
        <h3>📞 Contact</h3>
        <a href="tel:${c.phone}">${escapeHtml(c.phone)}</a>
      </div>` : ""}

    ${c.landmark ? `
      <div class="detail-section">
        <h3>🪧 Landmark</h3>
        <p>${escapeHtml(c.landmark)}</p>
      </div>` : ""}

    ${c.notes ? `
      <div class="detail-section">
        <h3>📝 Notes</h3>
        <p>${escapeHtml(c.notes)}</p>
      </div>` : ""}

    <div class="detail-section">
      <h3>📍 Location</h3>
      ${c.mapsLink ? `
        <p style="word-break: break-all;">${escapeHtml(c.mapsLink)}</p>
        <button onclick="copyToClipboard('${c.mapsLink}')" style="
          margin-top: 6px;
          padding: 4px 10px;
          background: #e8f0fe;
          color: #1a73e8;
          border: none;
          border-radius: 4px;
          font-size: 12px;
          cursor: pointer;
        ">📋 Copy Link</button>
      ` : `
        <p>${c.lat.toFixed(6)}, ${c.lng.toFixed(6)}</p>
      `}
    </div>

    <div class="detail-section">
      <h3>🧾 Invoice</h3>
      ${invoiceHtml}
    </div>

    <div class="detail-actions">
      <button class="btn-navigate-full" onclick="navigateTo(${c.lat}, ${c.lng}, ${c.id}, '${c.mapsLink || ''}'); closeModal();">
        🧭 Navigate
      </button>
      <button class="btn-edit" onclick="editCompany(${c.id})">
        ✏️ Edit
      </button>
      <button class="btn-delete" onclick="deleteCompany(${c.id})">
        🗑️ Delete
      </button>
    </div>
  `;

  document.getElementById("detailModal").classList.remove("hidden");
}

function closeModal() {
  document.getElementById("detailModal").classList.add("hidden");
}

document.getElementById("detailModal").addEventListener("click", (e) => {
  if (e.target.id === "detailModal") closeModal();
});

// ============================================================
// ✏️ EDIT COMPANY
// ============================================================
async function editCompany(id) {
  const c = companies.find((comp) => comp.id === id);
  if (!c) return;

  editingId = id;

  document.getElementById("formTitle").textContent = "✏️ Edit Company";
  document.getElementById("companyName").value = c.name || "";
  document.getElementById("companyAddress").value = c.address || "";
  document.getElementById("companyPhone").value = c.phone || "";
  document.getElementById("companyLandmark").value = c.landmark || "";
  document.getElementById("companyNotes").value = c.notes || "";

  // Fill maps link
  if (c.mapsLink) {
    document.getElementById("mapsLink").value = c.mapsLink;
    currentMapsLink = c.mapsLink;
  }

  setPickerPin(c.lat, c.lng);

  // Fill manual inputs
  document.getElementById("manualLat").value = c.lat.toFixed(6);
  document.getElementById("manualLng").value = c.lng.toFixed(6);

  if (c.invoiceDataUrl) {
    document.getElementById("invoiceImg").src = c.invoiceDataUrl;
    document.getElementById("invoicePreview").classList.remove("hidden");
  }

  closeModal();
  switchTab("add");
  showToast("Editing company - save when done", "success");
}

// ============================================================
// 🗑️ DELETE COMPANY
// ============================================================
async function deleteCompany(id) {
  if (!confirm("Delete this company? This cannot be undone.")) return;

  try {
    await deleteCompanyData(id);
    showToast("Company deleted", "success");
    closeModal();
    await loadCompanies();
  } catch (err) {
    console.error("Delete error:", err);
    showToast("Error deleting: " + err.message, "error");
  }
}

// ============================================================
// 💾 EXPORT / IMPORT DATA
// ============================================================
async function exportData() {
  if (companies.length === 0) {
    showToast("No data to export", "error");
    return;
  }

  // Convert invoice images to base64 for export
  const exportArray = [];
  for (const c of companies) {
    exportArray.push({
      name: c.name,
      address: c.address,
      phone: c.phone,
      landmark: c.landmark,
      notes: c.notes,
      lat: c.lat,
      lng: c.lng,
      mapsLink: c.mapsLink || "",
      visitCount: c.visitCount,
      invoiceDataUrl: c.invoiceDataUrl || null,
      createdAt: c.createdAt,
      lastVisited: c.lastVisited,
    });
  }

  const dataStr = JSON.stringify(exportArray, null, 2);
  const blob = new Blob([dataStr], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `vrl-delivery-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
  showToast("Data exported!", "success");
}

async function importData(event) {
  const file = event.target.files[0];
  if (!file) return;

  try {
    const text = await file.text();
    const data = JSON.parse(text);

    if (!Array.isArray(data)) {
      showToast("Invalid file format", "error");
      return;
    }

    let count = 0;
    for (const item of data) {
      if (item.name && item.lat && item.lng) {
        // Convert base64 invoice back to blob if exists
        let invoiceBlob = null;
        if (item.invoiceDataUrl) {
          const response = await fetch(item.invoiceDataUrl);
          invoiceBlob = await response.blob();
        }

        await saveCompanyData(
          {
            name: item.name,
            address: item.address || "",
            phone: item.phone || "",
            landmark: item.landmark || "",
            notes: item.notes || "",
            lat: item.lat,
            lng: item.lng,
            mapsLink: item.mapsLink || "",
          },
          invoiceBlob
        );
        count++;
      }
    }

    showToast(`Imported ${count} companies!`, "success");
    await loadCompanies();
  } catch (err) {
    console.error("Import error:", err);
    showToast("Import failed: " + err.message, "error");
  }

  event.target.value = "";
}

// ============================================================
// 🔍 HOME SEARCH
// ============================================================
document.getElementById("homeSearch").addEventListener("input", (e) => {
  const search = e.target.value.toLowerCase();
  if (!search) {
    renderRecentList();
    return;
  }

  const filtered = companies.filter(
    (c) => c.name.toLowerCase().includes(search) || (c.address && c.address.toLowerCase().includes(search))
  );

  const container = document.getElementById("recentList");
  if (filtered.length === 0) {
    container.innerHTML = '<p class="empty-msg">No matches found</p>';
    return;
  }

  container.innerHTML = filtered
    .map(
      (c) => `
    <div class="company-card" onclick="showDetail(${c.id})">
      <div class="company-avatar">${c.name.charAt(0).toUpperCase()}</div>
      <div class="company-info">
        <h3>${escapeHtml(c.name)}</h3>
        <p>${escapeHtml(c.landmark || c.address || "")}</p>
      </div>
      <div class="company-actions">
        <button class="btn-navigate" onclick="event.stopPropagation(); navigateTo(${c.lat}, ${c.lng}, ${c.id})">
          🧭 Navigate
        </button>
      </div>
    </div>
  `
    )
    .join("");
});

// ============================================================
// 🛠️ UTILITY FUNCTIONS
// ============================================================
function showToast(message, type = "") {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.className = `toast ${type}`;

  setTimeout(() => {
    toast.classList.add("hidden");
  }, 3000);
}

function copyToClipboard(text) {
  navigator.clipboard.writeText(text).then(() => {
    showToast("📋 Link copied!", "success");
  }).catch(() => {
    // Fallback for older browsers
    const textarea = document.createElement("textarea");
    textarea.value = text;
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand("copy");
    document.body.removeChild(textarea);
    showToast("📋 Link copied!", "success");
  });
}

function escapeHtml(text) {
  if (!text) return "";
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

function formatDate(date) {
  if (!date) return "";
  const d = new Date(date);
  return d.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function getDistance(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}
