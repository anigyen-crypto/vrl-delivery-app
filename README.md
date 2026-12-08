# 🚛 VRL Delivery - Saved Locations App (PWA)

A Progressive Web App (PWA) for delivery drivers to save company locations with details and invoice images. **Installable on mobile!**

---

## 📁 Project Structure

```
vrl-location app/
├── index.html          ← Main HTML
├── styles.css          ← Styling
├── app.js              ← Application logic
├── manifest.json       ← PWA manifest
├── service-worker.js   ← Offline support
├── generate-icons.html ← Icon generator tool
├── icons/              ← App icons (generate first!)
│   ├── icon-192.png
│   └── icon-512.png
└── README.md
```

---

## 🚀 Quick Start

### Step 1: Generate App Icons
1. Open `generate-icons.html` in browser
2. Click **"Download Both"** buttons
3. Move downloaded files to `icons/` folder:
   - `icon-192.png`
   - `icon-512.png`

### Step 2: Run the App

```bash
# Option A: Local server (REQUIRED for PWA)
npx serve .

# Option B: Python
python -m http.server 8000

# Option C: VS Code Live Server extension

# Option D: Just open index.html (limited PWA features)
```

> ⚠️ **PWA requires HTTPS or localhost** — use a local server!

### Step 3: Install on Mobile
1. Open app in Chrome (Android) or Safari (iOS)
2. Tap **"Install App"** button (appears automatically)
3. Or tap browser menu → **"Add to Home Screen"**

---

## 📱 Features

### Core Features
| Feature | Description |
|---|---|
| 📍 Save Location | Manual entry or GPS |
| 📝 Company Details | Name, address, phone, notes |
| 🧾 Invoice Upload | Camera capture |
| 📒 Company Directory | Search, sort, filter |
| 🗺️ Map View | All companies on map |
| 🧭 Navigation | Opens Google Maps |
| ✏️ Edit / 🗑️ Delete | Full CRUD |
| 💾 Export / Import | JSON backup |

### PWA Features
| Feature | Description |
|---|---|
| 📲 Install to Home Screen | Looks like native app |
| 🌐 Works Offline | Service worker caching |
| ⚡ Fast Loading | Cached assets |
| 🎨 App Icon | Custom truck icon |
| 📱 Full Screen | No browser UI |
| 🔄 Auto Update | Refreshes when online |

---

## 🔧 Google Maps (Optional)

Map features need a free API key:

1. Get key: [Google Cloud Console](https://console.cloud.google.com)
2. Enable **Maps JavaScript API**
3. Open `index.html` → Replace `YOUR_GOOGLE_MAPS_API_KEY`

**Without key:** Manual entry + GPS still work!

---

## 🌐 Deploy to Web (Free)

### Option 1: Netlify (Easiest)
1. Go to [netlify.com](https://netlify.com)
2. Drag & drop your folder
3. Get free URL like `vrl-delivery.netlify.app`

### Option 2: GitHub Pages
1. Create GitHub repository
2. Upload all files
3. Settings → Pages → Enable

### Option 3: Vercel
1. Go to [vercel.com](https://vercel.com)
2. Import from GitHub
3. Auto-deploy

> ⚠️ HTTPS is required for PWA install — these services provide it free!

---

## 📦 Install Instructions by Platform

### Android (Chrome)
1. Open app URL in Chrome
2. Tap **⋮** menu → **"Add to Home screen"**
3. Confirm → App icon appears

### iPhone (Safari)
1. Open app URL in Safari
2. Tap **Share** button (square with arrow)
3. Tap **"Add to Home Screen"**
4. Confirm → App icon appears

### Desktop (Chrome/Edge)
1. Open app URL
2. Click **Install** icon in address bar
3. Confirm → App installs

---

## 🗄️ How Data is Stored

**IndexedDB** (browser database):

| Store | Data |
|---|---|
| `companies` | Company details |
| `invoices` | Invoice images |

**Limits:** ~50-100MB (varies by browser)

---

## 💾 Backup Your Data

**Important:** Data is stored in your browser only!

1. Open app → Home tab
2. Click **"Export Data"**
3. Save the JSON file
4. Use **"Import Data"** to restore

---

## 🐛 Troubleshooting

| Problem | Solution |
|---|---|
| Can't install | Use HTTPS (deploy to Netlify) |
| Icons not showing | Generate icons first (Step 1) |
| Offline not working | Use local server or HTTPS |
| Map not showing | Add Google Maps API key |
| Data lost | Restore from Export backup |

---

## 📱 Browser Support

| Browser | PWA Support |
|---|---|
| Chrome (Android/Desktop) | ✅ Full |
| Edge (Desktop) | ✅ Full |
| Safari (iPhone) | ✅ Basic |
| Firefox | ⚠️ Limited |
| Samsung Internet | ✅ Full |

---

## 🚀 Future Enhancements

- [ ] Push notifications
- [ ] Background sync
- [ ] Cloud backup (Supabase)
- [ ] Delivery history
- [ ] Route optimization
- [ ] Multi-language support
