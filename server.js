const express = require('express');
const path = require('path');

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

function getMapsApiKey() {
  return (
    process.env.VITE_GOOGLE_MAPS_API_KEY ||
    process.env.GOOGLE_MAPS_API_KEY ||
    process.env.GOOGLE_PLACES_API_KEY ||
    ''
  ).trim();
}

// Set Permissions-Policy header matching original vercel.json
app.use((req, res, next) => {
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  next();
});

// Runtime config for opt-in Google Places API availability in dev/preview
// (On static Vercel builds, config.js provides window.__APP_CONFIG__.GOOGLE_MAPS_API_KEY directly.)
app.get('/api/maps/config', (req, res) => {
  const apiKey = getMapsApiKey();
  res.setHeader('Cache-Control', 'no-store');
  res.json({
    enabled: Boolean(apiKey),
    apiKey
  });
});

// Always serve the tracked demo timeline for /data/demo.json so legacy or cached requests never 404
app.get('/data/demo.json', (req, res) => {
  res.sendFile(path.join(__dirname, 'assets', 'demo-timeline.json'));
});

// In-memory LRU cache for OpenStreetMap Overpass city geometry (used by MapToPoster city poster generator)
const osmCache = new Map();
const OSM_CACHE_MAX = 24;

function parseOverpassResponse(data) {
  const nodes = new Map();
  const elements = Array.isArray(data && data.elements) ? data.elements : [];
  for (const el of elements) {
    if (el.type === 'node' && typeof el.lat === 'number' && typeof el.lon === 'number') {
      nodes.set(el.id, [el.lat, el.lon]);
    }
  }

  const roads = [];
  const water = [];
  const parks = [];
  const railways = [];

  for (const el of elements) {
    if (el.type !== 'way' || !Array.isArray(el.nodes) || el.nodes.length < 2) continue;
    const tags = el.tags || {};
    const coords = [];
    for (const nodeId of el.nodes) {
      const pt = nodes.get(nodeId);
      if (pt) coords.push(pt);
    }
    if (coords.length < 2) continue;

    if (tags.highway) {
      roads.push({ type: tags.highway, nodes: coords });
    } else if (tags.railway) {
      railways.push(coords);
    } else if (tags.natural === 'water' || tags.waterway) {
      const first = coords[0];
      const last = coords[coords.length - 1];
      const closed = coords.length >= 3 && first[0] === last[0] && first[1] === last[1];
      water.push({ closed, nodes: coords });
    } else if (tags.leisure === 'park' || tags.landuse === 'grass' || tags.landuse === 'forest' || tags.natural === 'wood') {
      if (coords.length >= 3) parks.push(coords);
    }
  }

  return { roads, water, parks, railways };
}

app.get('/api/osm/map', async (req, res) => {
  const lat = Number(req.query.lat);
  const lon = Number(req.query.lon);
  const rawDist = Number(req.query.dist) || 4500;
  const dist = Math.max(1500, Math.min(10000, rawDist));

  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 85 || Math.abs(lon) > 180) {
    return res.status(400).json({ error: 'Valid lat and lon query parameters are required.' });
  }

  const cacheKey = `${lat.toFixed(3)}:${lon.toFixed(3)}:${Math.round(dist / 500) * 500}`;
  if (osmCache.has(cacheKey)) {
    res.setHeader('Cache-Control', 'public, max-age=3600');
    return res.json(osmCache.get(cacheKey));
  }

  const metersPerDeg = 111320.0;
  const latDelta = dist / metersPerDeg;
  const cosLat = Math.max(0.15, Math.cos((lat * Math.PI) / 180));
  const lonDelta = dist / (metersPerDeg * cosLat);
  const s = (lat - latDelta).toFixed(5);
  const w = (lon - lonDelta).toFixed(5);
  const n = (lat + latDelta).toFixed(5);
  const e = (lon + lonDelta).toFixed(5);
  const bbox = `${s},${w},${n},${e}`;

  const ql = `[out:json][timeout:18];(
    way["highway"~"^(motorway|motorway_link|trunk|trunk_link|primary|primary_link|secondary|secondary_link|tertiary|tertiary_link|residential|living_street|unclassified)$"](${bbox});
    way["natural"="water"](${bbox});
    way["waterway"~"^(river|riverbank|canal)$"](${bbox});
    way["leisure"="park"](${bbox});
    way["landuse"~"^(forest|grass)$"](${bbox});
    way["railway"="rail"](${bbox});
  );(._;>;);out body;`;

  const endpoints = [
    process.env.OVERPASS_URL || 'https://overpass-api.de/api/interpreter',
    'https://overpass.kumi.systems/api/interpreter'
  ];

  let lastError = null;
  for (const endpoint of endpoints) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 16000);
      const upstream = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'User-Agent': 'mytravelrecap-maptoposter/1.0'
        },
        body: `data=${encodeURIComponent(ql)}`,
        signal: controller.signal
      });
      clearTimeout(timeout);

      if (!upstream.ok) {
        lastError = new Error(`Overpass returned HTTP ${upstream.status}`);
        continue;
      }

      const raw = await upstream.json();
      const parsed = parseOverpassResponse(raw);
      if (osmCache.size >= OSM_CACHE_MAX) {
        const firstKey = osmCache.keys().next().value;
        osmCache.delete(firstKey);
      }
      osmCache.set(cacheKey, parsed);
      res.setHeader('Cache-Control', 'public, max-age=3600');
      return res.json(parsed);
    } catch (err) {
      lastError = err;
    }
  }

  return res.status(502).json({
    error: 'OpenStreetMap data temporarily unavailable',
    detail: lastError ? String(lastError.message || lastError) : 'upstream error',
    roads: [],
    water: [],
    parks: [],
    railways: []
  });
});

// Prevent direct access to server files and package internals
app.use((req, res, next) => {
  if (
    req.path.startsWith('/node_modules') ||
    req.path.startsWith('/scripts') ||
    req.path.startsWith('/tests') ||
    req.path === '/server.js' ||
    req.path === '/package.json' ||
    req.path === '/package-lock.json'
  ) {
    return res.status(404).end();
  }
  next();
});

app.use(express.static(__dirname, { dotfiles: 'ignore' }));

app.use((req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return res.status(404).end();
  }
  if (
    req.path.startsWith('/api/') ||
    req.path.startsWith('/data/') ||
    /\.(?:json|geojson|js|css|map|png|jpe?g|gif|webp|svg|ico|woff2?|ttf)$/i.test(req.path)
  ) {
    return res.status(404).json({ error: 'Not found' });
  }
  res.sendFile(path.join(__dirname, 'index.html'));
});

const server = app.listen(PORT, HOST, () => {
  console.log(`Server listening on http://${HOST}:${PORT}`);
});

function shutdown() {
  server.close(() => process.exit(0));
}

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
