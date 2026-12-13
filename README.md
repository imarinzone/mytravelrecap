<p align="center">
  <strong>mytravelrecap</strong>
</p>
<p align="center">
  Turn your Google Maps Timeline into an interactive 3D globe story, animated trip explorer, Instagram-ready Digital Passport, and optional Global Leaderboard.
</p>

<p align="center">
  <a href="https://github.com/imarinzone/mytravelrecap/blob/main/LICENSE"><img src="https://img.shields.io/github/license/imarinzone/mytravelrecap?color=blue" alt="License: MIT"></a>
  <a href="https://github.com/imarinzone/mytravelrecap"><img src="https://img.shields.io/github/package-json/v/imarinzone/mytravelrecap?label=version" alt="Version"></a>
  <a href="https://github.com/imarinzone/mytravelrecap"><img src="https://img.shields.io/github/languages/count/imarinzone/mytravelrecap" alt="Languages"></a>
  <a href="https://github.com/imarinzone/mytravelrecap"><img src="https://img.shields.io/github/repo-size/imarinzone/mytravelrecap" alt="Repo size"></a>
  <a href="https://github.com/imarinzone/mytravelrecap/issues"><img src="https://img.shields.io/github/issues/imarinzone/mytravelrecap" alt="Issues"></a>
</p>

---

**mytravelrecap** turns your exported **Google Maps Timeline JSON** into a scroll-driven travel recap with a live 3D spinning globe, 17 synchronized cartographic themes, animated route playback, highlighted country & state footprint maps, an Instagram-ready **Digital Passport** passbook, and an optional **Global Leaderboard** storing only your highest aggregated stats.

Raw timeline files and GPS coordinates are parsed **100% client-side** in a Web Worker and never uploaded.

## Table of contents

- [Features](#features)
- [Quick start](#quick-start)
- [Usage](#usage)
- [Global Leaderboard & Digital Passport](#global-leaderboard--digital-passport)
- [Caching & local storage](#caching--local-storage)
- [Configuration & environment variables](#configuration--environment-variables)
- [Project structure](#project-structure)
- [Development & testing](#development--testing)
- [Deployment](#deployment)
- [Privacy & security](#privacy--security)
- [Tech stack](#tech-stack)
- [Contributing](#contributing)
- [License](#license)

---

## Features

| Feature | Details |
|---|---|
| **3D Spinning Globe & 17 Cartographic Themes** | Interactive D3 globe background synced live with 17 MapToPoster color palettes via the floating bottom dock |
| **Typography-First Story Cards** | All-time and per-year stats: total distance, unique places, visits, moving vs. stationary time, transport modes, personal records, and CO₂ saved |
| **Animated Trip Explorer** | Automatically detects multi-stop trips and animates routes with direction-aligned transport icons |
| **Highlighted Countries & States Maps** | Dedicated shareable cards highlighting every visited country on Earth and zooming into individual countries to highlight visited states/regions with vector flags |
| **Digital Passport Passbook (Instagram 4:5)** | Luxury `1080 × 1350` notched passbook with randomized geometric customs stamps (14 polygon, circular, scalloped, diamond, shield & ticket silhouettes), holographic Verified Traveler seal, barcode, ICAO MRZ strip, and scannable QR code |
| **Optional Global Leaderboard (`/leaderboard`)** | Opt-in rankings by distance, countries, states, visits, trips, or CO₂ saved backed by Cloud SQL (PostgreSQL + Drizzle ORM) and Google Sign-In via Firebase Auth, with direct `?userId=<id>` spotlight links from passport QR codes |
| **Interactive World Map & Demo Mode** | Explore clustered visits and heatmaps in full screen, or try the built-in sample dataset (`assets/demo-timeline.json`) without uploading a file |
| **Client-Side Web Worker Parsing** | Large Google Timeline exports parse off the main thread (`timeline-worker.js`) so the UI stays responsive |

---

## Quick start

```bash
git clone https://github.com/imarinzone/mytravelrecap.git
cd mytravelrecap
npm install
npm run build
npm run dev
```

Open **http://localhost:3000** in your browser. Click **Try Demo** to explore immediately, or upload your own Google Maps Timeline JSON.

---

## Usage

### Exporting & uploading your Google Timeline

1. **Export your timeline**:
   - **Android**: Settings → Location → Location Services → Timeline → **Export Timeline data** → save locally or to Google Drive.
   - **iOS**: Google Maps → Profile picture → Settings → Personal Content → Location settings → **Export Timeline data** → Save to Files (`location-history.json`).
2. Open **mytravelrecap** in your browser and select your exported JSON file.
3. Scroll through your all-time recap, switch individual years from the top floating bar, switch among 17 themes from the bottom dock, or open the interactive map and shareable cards.

### Shareable cards & Digital Passport

- Use the bottom navigation **Share** button to export 9:16 cards (recap posters, highlighted Countries World Map, focused Single-Country States Map, and animated World Map poster) or your **4:5 Instagram Digital Passport** (`1080 × 1350`).
- Click **Preview Digital Passport** on the passport section, leaderboard score card, or leaderboard page to open the full-resolution image-only preview and save the PNG.

---

## Global Leaderboard & Digital Passport

- On the final recap screen, users who upload their own timeline can **optionally** sign in with Google (Firebase Auth) and submit their **highest all-time aggregated totals** (distance, countries, states, visits, unique places, trips, longest drive/walk, CO₂ saved, and country codes).
- Subsequent submissions only update records when a stat is higher than your previous best, and you can remove your entry at any time from `/leaderboard`.
- Every Digital Passport embeds a scannable **QR code** linking to `/leaderboard?userId=<id>` (or `?search=<name>` before opting in) so anyone scanning the passbook opens that traveler's exact stats spotlight and passport on the leaderboard.

---

## Caching & local storage

- **IndexedDB (`mytravelrecap_geodata`)**: Caches world country and Admin-1 state/province GeoJSON boundaries in the browser so repeat visits skip re-downloading map geometry.
- **localStorage**: Persists lightweight UI preferences only (active MapToPoster theme ID and map style). Raw timeline segments and coordinates are never written to disk.

---

## Configuration & environment variables

### Runtime environment (`.env.example`)

| Variable | Required | Description |
|---|---|---|
| `SQL_HOST`, `SQL_USER`, `SQL_PASSWORD`, `SQL_DB_NAME` | For leaderboard | Cloud SQL (PostgreSQL) connection settings used by Drizzle ORM (`src/db/index.ts`) |
| `GOOGLE_MAPS_API_KEY` / `VITE_GOOGLE_MAPS_API_KEY` | Optional | Enables Google Places enrichment in Favorite Spots via `/api/maps/config` |
| `PORT` | Optional | Server port (defaults to `3000`) |

### Client configuration (`config.js`)

| Key | Default | Description |
|---|---|---|
| `MARKER_CLUSTER_THRESHOLD` | `500` | Switch to marker clustering above this many map locations |
| `HEATMAP_THRESHOLD` | `500` | Switch to heatmap rendering above this many locations |
| `PROBABILITY_THRESHOLD` | `0.8` | Minimum visit confidence (0–1) to include while parsing |
| `MARKER_BATCH_SIZE` | `200` | Markers added per frame during batched rendering |
| `SHARE_IMAGE_WIDTH` / `SHARE_IMAGE_HEIGHT` | `1080 × 1920` | Default story poster dimensions (Digital Passport exports at `1080 × 1350`) |
| `DATA_DEMO_URL` | `assets/demo-timeline.json` | Demo timeline endpoint/file |

---

## Project structure

```text
mytravelrecap/
├── index.html                                 # Main travel recap experience
├── leaderboard.html                           # Global Leaderboard page (/leaderboard)
├── server.ts                                  # Express API (leaderboard, auth config, OSM proxy, static hosting)
├── script.js                                  # Recap UI, maps, share modal, and animations
├── timeline-utils.js                          # Timeline parsing, country/state extraction, trip detection & stats
├── timeline-worker.js                         # Web Worker for off-thread JSON timeline parsing
├── geodata-cache.js                           # IndexedDB cache for GeoJSON boundaries
├── config.js                                  # Client thresholds and runtime defaults
├── src/
│   ├── tailwind.css                           # Tailwind CSS v4 source (@import "tailwindcss", @source)
│   ├── db/
│   │   ├── drizzle.config.ts                  # Drizzle Kit PostgreSQL configuration
│   │   ├── index.ts                           # PostgreSQL pool & Drizzle client
│   │   ├── schema.ts                          # Leaderboard table schema
│   │   └── leaderboard.ts                     # Highest-stats upsert, ranking & userId queries
│   ├── lib/
│   │   └── firebase-admin.ts                  # Firebase Admin SDK ID token verifier
│   └── middleware/
│       └── auth.ts                            # requireAuth & optionalAuth Express middleware
├── components/
│   ├── collection-share-cards.js              # Highlighted country/state map & 4:5 Digital Passport canvas renderer
│   ├── country-flags.js                       # Offline vector country flags & metadata
│   ├── firebase-auth-client.js                # Browser Firebase Google Sign-In & Bearer auth helper
│   ├── globe.js                               # 3D D3 spinning globe component
│   ├── leaderboard-page.js                    # /leaderboard UI, search, spotlight & passport modal controller
│   ├── map-poster-themes.js                   # 17 MapToPoster cartographic color themes
│   ├── qr-canvas.js                           # Pure client-side QR code encoder & canvas renderer
│   ├── recap-collections-leaderboard.js       # Countries/States cards, passport lightbox & score card controller
│   └── trip-explorer.js                       # Animated trip route explorer
├── assets/
│   └── demo-timeline.json                     # Built-in demo timeline dataset
├── public/
│   └── assets/aistudio/
│       └── 1797185267744_087a4c48.png         # Holographic Verified Traveler seal for Digital Passport
├── scripts/
│   └── inject-env.js                          # Optional static-deploy env injection for config.js
├── tests/
│   ├── qr-canvas.test.js                      # QR encoder unit tests
│   └── timeline-utils.test.js                 # Timeline parsing, trip & stats unit tests
├── tailwind.css                               # Compiled Tailwind CSS v4 output (npm run build)
├── firebase-applet-config.json                # Public Firebase web config for Auth
└── package.json
```

---

## Development & testing

```bash
npm install
npm test                 # Run Jest test suites (timeline-utils & qr-canvas)
npm run build            # Rebuild minified tailwind.css from src/tailwind.css
npm run watch:css        # Watch Tailwind CSS v4 changes during development
npm run dev              # Start Express TypeScript server on port 3000
```

---

## Deployment

- **Full-stack (Node.js / Cloud Run / Container)**: Run `npm run build` followed by `npm start` (`tsx server.ts` on `PORT=3000`). Set Cloud SQL credentials and optional `GOOGLE_MAPS_API_KEY` in environment variables.
- **Static fallback (Vercel / Nginx)**: Static files can be served from the repo root with `npm run build`, though the Global Leaderboard API requires the Express server (`server.ts`).

---

## Privacy & security

- **Timeline data stays local**: Your Google Timeline JSON is processed in your browser's Web Worker; raw coordinates, visit timestamps, and place histories are never uploaded.
- **Opt-in aggregated leaderboard only**: Submitting to the Global Leaderboard is optional and requires Google Sign-In; only aggregate numeric totals and visited country ISO codes are stored in PostgreSQL, protected by Firebase ID token verification on every write/delete endpoint.

---

## Tech stack

| Category | Tools |
|---|---|
| Frontend | HTML5, Vanilla JavaScript (ES Modules + Web Worker), Tailwind CSS v4, HTML5 Canvas |
| Maps & 3D Globe | D3.js (orthographic 3D globe), Leaflet.js, CartoDB tiles, OpenStreetMap Overpass proxy |
| Backend & Database | Node.js, Express 5, TypeScript (`tsx`), Drizzle ORM, Cloud SQL (PostgreSQL) |
| Authentication | Firebase Authentication (Google Sign-In) & Firebase Admin SDK |
| Testing | Jest |

---

## Contributing

Contributions are welcome:

1. Open an [issue](https://github.com/imarinzone/mytravelrecap/issues) for bugs or feature ideas.
2. Fork the repository, create a branch, and open a [pull request](https://github.com/imarinzone/mytravelrecap/pulls).
3. Run `npm test` and `npm run build` before submitting.

---

## License

This project is licensed under the **MIT License** — see the [LICENSE](LICENSE) file for details.
