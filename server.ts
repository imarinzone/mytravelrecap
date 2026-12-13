import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { publicFirebaseConfig } from './src/lib/firebase-admin.ts';
import {
  optionalAuth,
  requireAuth,
  type AuthRequest,
} from './src/middleware/auth.ts';
import {
  deleteUserLeaderboardEntry,
  getLeaderboardEntryById,
  getLeaderboardList,
  getUserLeaderboardEntry,
  upsertHighestLeaderboardStats,
  type LeaderboardSortKey,
  type LeaderboardSubmissionInput,
} from './src/db/leaderboard.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env['PORT']) || 3000;
const HOST = '0.0.0.0';

app.use(express.json({ limit: '64kb' }));

function getMapsApiKey(): string {
  return (
    process.env['VITE_GOOGLE_MAPS_API_KEY'] ||
    process.env['GOOGLE_MAPS_API_KEY'] ||
    process.env['GOOGLE_PLACES_API_KEY'] ||
    ''
  ).trim();
}

function clampNumber(
  value: unknown,
  min: number,
  max: number,
  integer = false,
): number {
  const num = Number(value);
  if (!Number.isFinite(num)) return min;
  const clamped = Math.max(min, Math.min(max, num));
  return integer ? Math.round(clamped) : Math.round(clamped * 100) / 100;
}

function sanitizeDisplayName(raw: unknown, fallback: string): string {
  const str = typeof raw === 'string' ? raw : '';
  const cleaned = str
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 40);
  if (cleaned.length >= 2) return cleaned;
  const safeFallback = fallback
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 40);
  return safeFallback.length >= 2 ? safeFallback : 'Traveler';
}

function sanitizeCountryCodes(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const valid: string[] = [];
  for (const item of raw) {
    const code = String(item || '').trim().toUpperCase();
    if (/^[A-Z]{2}$/.test(code) && !seen.has(code)) {
      seen.add(code);
      valid.push(code);
      if (valid.length >= 250) break;
    }
  }
  return valid;
}

const VALID_SORT_KEYS = new Set<LeaderboardSortKey>([
  'distance',
  'countries',
  'states',
  'visits',
  'places',
  'trips',
  'co2',
]);

// Set Permissions-Policy header matching original vercel.json
app.use((_req, res, next) => {
  res.setHeader(
    'Permissions-Policy',
    'camera=(), microphone=(), geolocation=()',
  );
  next();
});

// Public Firebase web configuration for browser sign-in (safe public keys only)
app.get('/api/auth/config', (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.json({
    apiKey: publicFirebaseConfig.apiKey,
    authDomain: publicFirebaseConfig.authDomain,
    projectId: publicFirebaseConfig.projectId,
    storageBucket: publicFirebaseConfig.storageBucket,
    messagingSenderId: publicFirebaseConfig.messagingSenderId,
    appId: publicFirebaseConfig.appId,
  });
});

// Runtime config for opt-in Google Places API availability in dev/preview
app.get('/api/maps/config', (_req, res) => {
  const apiKey = getMapsApiKey();
  res.setHeader('Cache-Control', 'no-store');
  res.json({
    enabled: Boolean(apiKey),
    apiKey,
  });
});

// Global Leaderboard — public read, optionally annotated with authenticated caller's rank and exact userId spotlight
app.get('/api/leaderboard', optionalAuth, async (req: AuthRequest, res: Response) => {
  try {
    const rawSort = String(req.query['sortBy'] || 'distance').toLowerCase();
    const sortBy: LeaderboardSortKey = VALID_SORT_KEYS.has(
      rawSort as LeaderboardSortKey,
    )
      ? (rawSort as LeaderboardSortKey)
      : 'distance';
    const search = String(req.query['search'] || '').trim().slice(0, 60);
    const rawUserId = String(req.query['userId'] || req.query['id'] || '').trim();
    const parsedUserId = /^\d{1,9}$/.test(rawUserId) ? Number(rawUserId) : null;
    const userId =
      parsedUserId !== null &&
      Number.isInteger(parsedUserId) &&
      parsedUserId > 0 &&
      parsedUserId <= 2147483647
        ? parsedUserId
        : null;
    const limit = clampNumber(req.query['limit'] ?? 100, 1, 200, true);

    const data = await getLeaderboardList({
      sortBy,
      search,
      userId,
      limit,
      currentUid: req.user?.uid,
    });
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      sortBy,
      ...data,
    });
  } catch (error: unknown) {
    console.error('Failed to load leaderboard:', error);
    const message =
      error instanceof Error ? error.message : 'Failed to load leaderboard';
    res.status(500).json({ error: message });
  }
});

// Exact traveler lookup by public leaderboard entry ID (used by Passport QR deep links)
app.get('/api/leaderboard/user/:id', optionalAuth, async (req: AuthRequest, res: Response) => {
  try {
    const rawId = String(req.params['id'] || '').trim();
    if (!/^\d{1,9}$/.test(rawId)) {
      res.status(400).json({ error: 'Invalid traveler ID.' });
      return;
    }
    const entryId = Number(rawId);
    const rawSort = String(req.query['sortBy'] || 'distance').toLowerCase();
    const sortBy: LeaderboardSortKey = VALID_SORT_KEYS.has(
      rawSort as LeaderboardSortKey,
    )
      ? (rawSort as LeaderboardSortKey)
      : 'distance';
    const entry = await getLeaderboardEntryById(entryId, sortBy, req.user?.uid);
    res.setHeader('Cache-Control', 'no-store');
    if (!entry) {
      res.status(404).json({ error: 'Traveler not found on the leaderboard.' });
      return;
    }
    res.json({ sortBy, entry });
  } catch (error: unknown) {
    console.error('Failed to load traveler by ID:', error);
    const message =
      error instanceof Error ? error.message : 'Failed to load traveler profile';
    res.status(500).json({ error: message });
  }
});

// Authenticated caller's saved highest stats & current rank
app.get('/api/leaderboard/me', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const uid = req.user!.uid;
    const rawSort = String(req.query['sortBy'] || 'distance').toLowerCase();
    const sortBy: LeaderboardSortKey = VALID_SORT_KEYS.has(
      rawSort as LeaderboardSortKey,
    )
      ? (rawSort as LeaderboardSortKey)
      : 'distance';
    const entry = await getUserLeaderboardEntry(uid, sortBy);
    res.setHeader('Cache-Control', 'no-store');
    res.json({ entry });
  } catch (error: unknown) {
    console.error('Failed to load user leaderboard entry:', error);
    const message =
      error instanceof Error ? error.message : 'Failed to load your stats';
    res.status(500).json({ error: message });
  }
});

// Submit / update user's highest stats only (protected by Firebase ID token)
app.post('/api/leaderboard/submit', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const uid = req.user!.uid;
    const email = req.user!.email ?? '';
    const tokenName =
      (typeof req.user!.name === 'string' && req.user!.name.trim()) ||
      (email ? email.split('@')[0] : 'Traveler');

    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<
      string,
      unknown
    >;

    const countryCodes = sanitizeCountryCodes(body['countryCodes']);
    const submission: LeaderboardSubmissionInput = {
      displayName: sanitizeDisplayName(body['displayName'], tokenName),
      totalDistanceKm: clampNumber(body['totalDistanceKm'], 0, 20_000_000, false),
      countriesCount: clampNumber(
        Math.max(Number(body['countriesCount']) || 0, countryCodes.length),
        0,
        250,
        true,
      ),
      statesCount: clampNumber(body['statesCount'], 0, 5_000, true),
      totalVisits: clampNumber(body['totalVisits'], 0, 50_000_000, true),
      uniquePlaces: clampNumber(body['uniquePlaces'], 0, 5_000_000, true),
      totalTrips: clampNumber(body['totalTrips'], 0, 100_000, true),
      longestDriveKm: clampNumber(body['longestDriveKm'], 0, 100_000, false),
      longestWalkKm: clampNumber(body['longestWalkKm'], 0, 2_000, false),
      co2SavedKg: clampNumber(body['co2SavedKg'], 0, 1_000_000, false),
      yearsSpan: clampNumber(body['yearsSpan'] ?? 1, 1, 100, true),
      countryCodes,
    };

    if (
      submission.totalDistanceKm <= 0 &&
      submission.totalVisits <= 0 &&
      submission.countriesCount <= 0
    ) {
      res.status(400).json({
        error: 'Upload a Google Timeline file with travel stats before submitting.',
      });
      return;
    }

    const result = await upsertHighestLeaderboardStats(uid, email, submission);
    res.status(200).json(result);
  } catch (error: unknown) {
    console.error('Failed to submit leaderboard entry:', error);
    const message =
      error instanceof Error
        ? error.message
        : 'Failed to submit leaderboard stats';
    res.status(500).json({ error: message });
  }
});

// Remove caller's own entry from the leaderboard (opt-out)
app.delete('/api/leaderboard/me', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const uid = req.user!.uid;
    const removed = await deleteUserLeaderboardEntry(uid);
    res.json({ removed });
  } catch (error: unknown) {
    console.error('Failed to delete leaderboard entry:', error);
    const message =
      error instanceof Error
        ? error.message
        : 'Failed to remove leaderboard entry';
    res.status(500).json({ error: message });
  }
});

// Always serve the tracked demo timeline for /data/demo.json so legacy or cached requests never 404
app.get('/data/demo.json', (_req, res) => {
  res.sendFile(path.join(__dirname, 'assets', 'demo-timeline.json'));
});

// Dedicated separate Leaderboard page
app.get('/leaderboard', (_req, res) => {
  res.setHeader('Cache-Control', 'no-cache, must-revalidate');
  res.sendFile(path.join(__dirname, 'leaderboard.html'));
});

// In-memory LRU cache for OpenStreetMap Overpass city geometry (used by MapToPoster city poster generator)
const osmCache = new Map<string, unknown>();
const OSM_CACHE_MAX = 24;

interface OverpassElement {
  type?: string;
  id?: number;
  lat?: number;
  lon?: number;
  nodes?: number[];
  tags?: Record<string, string>;
}

function parseOverpassResponse(data: { elements?: OverpassElement[] } | null) {
  const nodes = new Map<number, [number, number]>();
  const elements = Array.isArray(data?.elements) ? data.elements : [];
  for (const el of elements) {
    if (
      el.type === 'node' &&
      typeof el.id === 'number' &&
      typeof el.lat === 'number' &&
      typeof el.lon === 'number'
    ) {
      nodes.set(el.id, [el.lat, el.lon]);
    }
  }

  const roads: Array<{ type: string; nodes: Array<[number, number]> }> = [];
  const water: Array<{ closed: boolean; nodes: Array<[number, number]> }> = [];
  const parks: Array<Array<[number, number]>> = [];
  const railways: Array<Array<[number, number]>> = [];

  for (const el of elements) {
    if (el.type !== 'way' || !Array.isArray(el.nodes) || el.nodes.length < 2) {
      continue;
    }
    const tags = el.tags || {};
    const coords: Array<[number, number]> = [];
    for (const nodeId of el.nodes) {
      const pt = nodes.get(nodeId);
      if (pt) coords.push(pt);
    }
    if (coords.length < 2) continue;

    if (tags['highway']) {
      roads.push({ type: tags['highway'], nodes: coords });
    } else if (tags['railway']) {
      railways.push(coords);
    } else if (tags['natural'] === 'water' || tags['waterway']) {
      const first = coords[0];
      const last = coords[coords.length - 1];
      const closed =
        coords.length >= 3 && first[0] === last[0] && first[1] === last[1];
      water.push({ closed, nodes: coords });
    } else if (
      tags['leisure'] === 'park' ||
      tags['landuse'] === 'grass' ||
      tags['landuse'] === 'forest' ||
      tags['natural'] === 'wood'
    ) {
      if (coords.length >= 3) parks.push(coords);
    }
  }

  return { roads, water, parks, railways };
}

app.get('/api/osm/map', async (req: Request, res: Response) => {
  const lat = Number(req.query['lat']);
  const lon = Number(req.query['lon']);
  const rawDist = Number(req.query['dist']) || 4500;
  const dist = Math.max(1500, Math.min(10000, rawDist));

  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lon) ||
    Math.abs(lat) > 85 ||
    Math.abs(lon) > 180
  ) {
    res
      .status(400)
      .json({ error: 'Valid lat and lon query parameters are required.' });
    return;
  }

  const cacheKey = `${lat.toFixed(3)}:${lon.toFixed(3)}:${Math.round(dist / 500) * 500}`;
  if (osmCache.has(cacheKey)) {
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.json(osmCache.get(cacheKey));
    return;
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
    process.env['OVERPASS_URL'] || 'https://overpass-api.de/api/interpreter',
    'https://overpass.kumi.systems/api/interpreter',
  ];

  let lastError: unknown = null;
  for (const endpoint of endpoints) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 16000);
      const upstream = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'User-Agent': 'mytravelrecap-maptoposter/1.0',
        },
        body: `data=${encodeURIComponent(ql)}`,
        signal: controller.signal,
      });
      clearTimeout(timeout);

      if (!upstream.ok) {
        lastError = new Error(`Overpass returned HTTP ${upstream.status}`);
        continue;
      }

      const raw = (await upstream.json()) as { elements?: OverpassElement[] };
      const parsed = parseOverpassResponse(raw);
      if (osmCache.size >= OSM_CACHE_MAX) {
        const firstKey = osmCache.keys().next().value;
        if (firstKey) osmCache.delete(firstKey);
      }
      osmCache.set(cacheKey, parsed);
      res.setHeader('Cache-Control', 'public, max-age=3600');
      res.json(parsed);
      return;
    } catch (err) {
      lastError = err;
    }
  }

  res.status(502).json({
    error: 'OpenStreetMap data temporarily unavailable',
    detail:
      lastError instanceof Error ? lastError.message : 'upstream error',
    roads: [],
    water: [],
    parks: [],
    railways: [],
  });
});

// Prevent direct access to server files, DB code, and package internals
app.use((req, res, next) => {
  if (
    req.path.startsWith('/node_modules') ||
    req.path.startsWith('/scripts') ||
    req.path.startsWith('/tests') ||
    req.path.startsWith('/src/') ||
    req.path.startsWith('/drizzle') ||
    req.path === '/server.js' ||
    req.path === '/server.ts' ||
    req.path === '/package.json' ||
    req.path === '/package-lock.json' ||
    req.path === '/bun.lock' ||
    req.path === '/tsconfig.json' ||
    req.path === '/firebase-applet-config.json'
  ) {
    res.status(404).end();
    return;
  }
  next();
});

app.use(
  express.static(path.join(__dirname, 'public'), {
    dotfiles: 'ignore',
    maxAge: '1h',
  }),
);

app.use(
  express.static(__dirname, {
    dotfiles: 'ignore',
    setHeaders(res, filePath) {
      if (/\.(?:js|css|html)$/i.test(filePath)) {
        res.setHeader('Cache-Control', 'no-cache, must-revalidate');
      }
    },
  }),
);

app.use((req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.status(404).end();
    return;
  }
  if (
    req.path.startsWith('/api/') ||
    req.path.startsWith('/data/') ||
    /\.(?:json|geojson|js|css|map|png|jpe?g|gif|webp|svg|ico|woff2?|ttf)$/i.test(
      req.path,
    )
  ) {
    res.status(404).json({ error: 'Not found' });
    return;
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
