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
  type LeaderboardYearlySubmissionInput,
} from './src/db/leaderboard.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env['PORT']) || 3000;
const HOST = '0.0.0.0';

app.use(express.json({ limit: '128kb' }));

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

function sanitizeSingleCountryCode(raw: unknown): string {
  const code = String(raw || '').trim().toUpperCase();
  return /^[A-Z]{2}$/.test(code) ? code : '';
}

function sanitizeStatesByCountry(raw: unknown): Record<string, number> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out: Record<string, number> = {};
  let count = 0;
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    const code = sanitizeSingleCountryCode(k);
    if (!code) continue;
    const n = clampNumber(v, 0, 500, true);
    if (n <= 0) continue;
    out[code] = n;
    count += 1;
    if (count >= 250) break;
  }
  return out;
}

function mergeSanitizedStatesByCountry(
  a: Record<string, number>,
  b: Record<string, number>,
): Record<string, number> {
  const merged: Record<string, number> = { ...a };
  for (const [code, val] of Object.entries(b)) {
    merged[code] = Math.max(merged[code] || 0, val);
  }
  return merged;
}

function parseOptionalYear(raw: unknown): number | null {
  if (raw === undefined || raw === null) return null;
  const str = String(raw).trim();
  if (!/^\d{4}$/.test(str)) return null;
  const num = Number.parseInt(str, 10);
  if (!Number.isInteger(num) || num < 1995 || num > 2100) return null;
  return num;
}

function sanitizeYearlyStats(raw: unknown): LeaderboardYearlySubmissionInput[] {
  if (!Array.isArray(raw)) return [];
  const byYear = new Map<number, LeaderboardYearlySubmissionInput>();

  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const year = parseOptionalYear(rec['year']);
    if (year === null) continue;

    const countryCodes = sanitizeCountryCodes(rec['countryCodes']);
    const statesByCountry = sanitizeStatesByCountry(rec['statesByCountry']);
    const entry: LeaderboardYearlySubmissionInput = {
      year,
      totalDistanceKm: clampNumber(rec['totalDistanceKm'], 0, 2_000_000, false),
      countriesCount: clampNumber(
        Math.max(Number(rec['countriesCount']) || 0, countryCodes.length),
        0,
        250,
        true,
      ),
      statesCount: clampNumber(rec['statesCount'], 0, 5_000, true),
      totalVisits: clampNumber(rec['totalVisits'], 0, 5_000_000, true),
      uniquePlaces: clampNumber(rec['uniquePlaces'], 0, 1_000_000, true),
      totalTrips: clampNumber(rec['totalTrips'], 0, 50_000, true),
      longestDriveKm: clampNumber(rec['longestDriveKm'], 0, 100_000, false),
      longestWalkKm: clampNumber(rec['longestWalkKm'], 0, 2_000, false),
      co2SavedKg: clampNumber(rec['co2SavedKg'], 0, 200_000, false),
      flyingKm: clampNumber(rec['flyingKm'], 0, 2_000_000, false),
      drivingKm: clampNumber(rec['drivingKm'], 0, 1_000_000, false),
      transitKm: clampNumber(rec['transitKm'], 0, 1_000_000, false),
      walkingKm: clampNumber(rec['walkingKm'], 0, 200_000, false),
      cyclingKm: clampNumber(rec['cyclingKm'], 0, 200_000, false),
      flightsCount: clampNumber(rec['flightsCount'], 0, 10_000, true),
      topPlaceVisits: clampNumber(rec['topPlaceVisits'], 0, 500_000, true),
      activeDays: clampNumber(rec['activeDays'], 0, 366, true),
      tripDays: clampNumber(rec['tripDays'], 0, 366, true),
      longestTripDays: clampNumber(rec['longestTripDays'], 0, 366, true),
      longestTripKm: clampNumber(rec['longestTripKm'], 0, 500_000, false),
      tripsDistanceKm: clampNumber(rec['tripsDistanceKm'], 0, 2_000_000, false),
      topStatesCountryCode: sanitizeSingleCountryCode(
        rec['topStatesCountryCode'],
      ),
      topCountryStates: clampNumber(rec['topCountryStates'], 0, 500, true),
      statesByCountry,
      countryCodes,
    };

    if (
      entry.totalDistanceKm <= 0 &&
      entry.totalVisits <= 0 &&
      entry.countriesCount <= 0
    ) {
      continue;
    }

    const existing = byYear.get(year);
    if (!existing) {
      byYear.set(year, entry);
      if (byYear.size >= 50) break;
    } else {
      const mergedCodes = Array.from(
        new Set([...existing.countryCodes, ...entry.countryCodes]),
      ).slice(0, 250);
      const preferIncomingStates =
        entry.topStatesCountryCode &&
        (!existing.topStatesCountryCode ||
          entry.topCountryStates >= existing.topCountryStates);
      byYear.set(year, {
        year,
        totalDistanceKm: Math.max(
          existing.totalDistanceKm,
          entry.totalDistanceKm,
        ),
        countriesCount: Math.max(
          existing.countriesCount,
          entry.countriesCount,
          mergedCodes.length,
        ),
        statesCount: Math.max(existing.statesCount, entry.statesCount),
        totalVisits: Math.max(existing.totalVisits, entry.totalVisits),
        uniquePlaces: Math.max(existing.uniquePlaces, entry.uniquePlaces),
        totalTrips: Math.max(existing.totalTrips, entry.totalTrips),
        longestDriveKm: Math.max(existing.longestDriveKm, entry.longestDriveKm),
        longestWalkKm: Math.max(existing.longestWalkKm, entry.longestWalkKm),
        co2SavedKg: Math.max(existing.co2SavedKg, entry.co2SavedKg),
        flyingKm: Math.max(existing.flyingKm, entry.flyingKm),
        drivingKm: Math.max(existing.drivingKm, entry.drivingKm),
        transitKm: Math.max(existing.transitKm, entry.transitKm),
        walkingKm: Math.max(existing.walkingKm, entry.walkingKm),
        cyclingKm: Math.max(existing.cyclingKm, entry.cyclingKm),
        flightsCount: Math.max(existing.flightsCount, entry.flightsCount),
        topPlaceVisits: Math.max(existing.topPlaceVisits, entry.topPlaceVisits),
        activeDays: Math.max(existing.activeDays, entry.activeDays),
        tripDays: Math.max(existing.tripDays, entry.tripDays),
        longestTripDays: Math.max(
          existing.longestTripDays,
          entry.longestTripDays,
        ),
        longestTripKm: Math.max(existing.longestTripKm, entry.longestTripKm),
        tripsDistanceKm: Math.max(
          existing.tripsDistanceKm,
          entry.tripsDistanceKm,
        ),
        topStatesCountryCode: preferIncomingStates
          ? entry.topStatesCountryCode
          : existing.topStatesCountryCode,
        topCountryStates: Math.max(
          existing.topCountryStates,
          entry.topCountryStates,
        ),
        statesByCountry: mergeSanitizedStatesByCountry(
          existing.statesByCountry,
          entry.statesByCountry,
        ),
        countryCodes: mergedCodes,
      });
    }
  }

  return Array.from(byYear.values()).sort((a, b) => b.year - a.year);
}

const VALID_SORT_KEYS = new Set<LeaderboardSortKey>([
  'distance',
  'countries',
  'states',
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

const FIREBASE_AUTH_HOST = 'gen-lang-client-0859071543.firebaseapp.com';
const CUSTOM_AUTH_DOMAIN = 'mytravelrecap.com';
const CUSTOM_AUTH_HOSTS = new Set([
  'mytravelrecap.com',
  'www.mytravelrecap.com',
]);

function normalizeRequestHost(req: Request): string {
  const raw = String(req.headers.host || '')
    .split(',')[0]
    .trim()
    .toLowerCase();
  return raw.replace(/:\d+$/, '');
}

// Public Firebase web configuration for browser sign-in (safe public keys only).
// Uses the custom authDomain only on mytravelrecap.com / www.mytravelrecap.com;
// preview, run.app, and localhost keep the default firebaseapp.com domain.
app.get('/api/auth/config', (req, res) => {
  const host = normalizeRequestHost(req);
  const authDomain = CUSTOM_AUTH_HOSTS.has(host)
    ? CUSTOM_AUTH_DOMAIN
    : FIREBASE_AUTH_HOST;
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Vary', 'Host');
  res.json({
    ...publicFirebaseConfig,
    authDomain,
  });
});

const ALLOWED_AVATAR_HOST_RE = /^lh[3-6]\.googleusercontent\.com$|^[a-z0-9-]+\.googleusercontent\.com$/i;
const ALLOWED_AVATAR_MIME_RE = /^image\/(jpeg|jpg|png|webp|gif)\b/i;
const MAX_AVATAR_BYTES = 5 * 1024 * 1024;

function normalizeGoogleAvatarUrl(rawUrl: unknown): string | null {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) return null;
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return null;
  }
  if (parsed.protocol !== 'https:') return null;
  if (parsed.username || parsed.password) return null;
  if (parsed.port && parsed.port !== '443') return null;
  if (!ALLOWED_AVATAR_HOST_RE.test(parsed.hostname)) return null;

  // Request a crisp 512px square portrait when Google returns a small =s96-c thumbnail
  if (/=s\d+-c$/i.test(parsed.pathname)) {
    parsed.pathname = parsed.pathname.replace(/=s\d+-c$/i, '=s512-c');
  }
  return parsed.toString();
}

// Authenticated same-origin proxy for the signed-in user's own Google profile photo
// (prevents HTML5 canvas taint when rendering and exporting the user's Digital Passport PNG)
app.get('/api/me/photo', requireAuth, async (req: AuthRequest, res: Response) => {
  const safePhotoUrl = normalizeGoogleAvatarUrl(req.user?.picture);
  if (!safePhotoUrl) {
    res.status(404).json({ error: 'No Google profile photo available for this account.' });
    return;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    const upstream = await fetch(safePhotoUrl, {
      method: 'GET',
      redirect: 'manual',
      headers: { Accept: 'image/webp,image/png,image/jpeg,*/*;q=0.8' },
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (!upstream.ok) {
      res.status(502).json({ error: 'Could not fetch profile photo.' });
      return;
    }

    const contentType = (upstream.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
    if (!ALLOWED_AVATAR_MIME_RE.test(contentType)) {
      res.status(502).json({ error: 'Unsupported profile photo media type.' });
      return;
    }

    const declaredLength = Number(upstream.headers.get('content-length') || '0');
    if (Number.isFinite(declaredLength) && declaredLength > MAX_AVATAR_BYTES) {
      res.status(413).json({ error: 'Profile photo exceeds size limit.' });
      return;
    }

    const buffer = Buffer.from(await upstream.arrayBuffer());
    if (!buffer.length || buffer.length > MAX_AVATAR_BYTES) {
      res.status(502).json({ error: 'Invalid profile photo payload.' });
      return;
    }

    res.setHeader('Content-Type', contentType);
    res.setHeader('Cache-Control', 'private, max-age=3600');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.status(200).send(buffer);
  } catch {
    clearTimeout(timeout);
    res.status(502).json({ error: 'Profile photo temporarily unavailable.' });
  }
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

// Global Leaderboard — public read, optionally filtered by year and annotated with authenticated caller's rank and exact userId spotlight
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
    const year = parseOptionalYear(req.query['year']);
    const country = sanitizeSingleCountryCode(req.query['country']) || null;
    const limit = clampNumber(req.query['limit'] ?? 100, 1, 200, true);

    const data = await getLeaderboardList({
      sortBy,
      search,
      userId,
      year,
      country,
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
    const year = parseOptionalYear(req.query['year']);
    const country = sanitizeSingleCountryCode(req.query['country']) || null;
    const entry = await getLeaderboardEntryById(
      entryId,
      sortBy,
      req.user?.uid,
      year,
      country,
    );
    res.setHeader('Cache-Control', 'no-store');
    if (!entry) {
      res.status(404).json({ error: 'Traveler not found on the leaderboard.' });
      return;
    }
    res.json({ sortBy, year, country, entry });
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
    const year = parseOptionalYear(req.query['year']);
    const country = sanitizeSingleCountryCode(req.query['country']) || null;
    const entry = await getUserLeaderboardEntry(uid, sortBy, year, country);
    res.setHeader('Cache-Control', 'no-store');
    res.json({ year, country, entry });
  } catch (error: unknown) {
    console.error('Failed to load user leaderboard entry:', error);
    const message =
      error instanceof Error ? error.message : 'Failed to load your stats';
    res.status(500).json({ error: message });
  }
});

// Submit / update user's highest stats only (all-time + optional per-year summaries; protected by Firebase ID token)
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
    const statesByCountry = sanitizeStatesByCountry(body['statesByCountry']);
    const yearlyStats = sanitizeYearlyStats(body['yearlyStats']);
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
      flyingKm: clampNumber(body['flyingKm'], 0, 20_000_000, false),
      drivingKm: clampNumber(body['drivingKm'], 0, 10_000_000, false),
      transitKm: clampNumber(body['transitKm'], 0, 10_000_000, false),
      walkingKm: clampNumber(body['walkingKm'], 0, 1_000_000, false),
      cyclingKm: clampNumber(body['cyclingKm'], 0, 1_000_000, false),
      flightsCount: clampNumber(body['flightsCount'], 0, 100_000, true),
      topPlaceVisits: clampNumber(body['topPlaceVisits'], 0, 5_000_000, true),
      activeDays: clampNumber(body['activeDays'], 0, 40_000, true),
      tripDays: clampNumber(body['tripDays'], 0, 40_000, true),
      longestTripDays: clampNumber(body['longestTripDays'], 0, 3_650, true),
      longestTripKm: clampNumber(body['longestTripKm'], 0, 2_000_000, false),
      tripsDistanceKm: clampNumber(body['tripsDistanceKm'], 0, 20_000_000, false),
      topStatesCountryCode: sanitizeSingleCountryCode(
        body['topStatesCountryCode'],
      ),
      topCountryStates: clampNumber(body['topCountryStates'], 0, 500, true),
      statesByCountry,
      yearsSpan: clampNumber(body['yearsSpan'] ?? 1, 1, 100, true),
      countryCodes,
      yearlyStats,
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

// Dedicated animated Travel Wrapped story page
app.get('/wrapped', (_req, res) => {
  res.setHeader('Cache-Control', 'no-cache, must-revalidate');
  res.sendFile(path.join(__dirname, 'wrapped.html'));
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

// Proxy Firebase Auth/Firebase resources for the custom authDomain.
// Registered before express.static and the SPA catch-all so /__/auth/* and /__/firebase/*
// return Firebase's handler & SDK assets instead of index.html.
app.use(['/__/auth', '/__/firebase'], async (req, res) => {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  try {
    const upstreamUrl = new URL(
      `${req.baseUrl}${req.url}`,
      `https://${FIREBASE_AUTH_HOST}`,
    );
    if (upstreamUrl.hostname !== FIREBASE_AUTH_HOST) {
      clearTimeout(timeout);
      res.status(400).send('Invalid auth proxy path');
      return;
    }
    const upstream = await fetch(upstreamUrl.toString(), {
      method: req.method,
      headers: {
        accept: String(req.headers.accept || '*/*'),
      },
      signal: controller.signal,
    });
    clearTimeout(timeout);
    res.status(upstream.status);
    for (const h of ['content-type', 'cache-control']) {
      const v = upstream.headers.get(h);
      if (v) res.setHeader(h, v);
    }
    res.send(Buffer.from(await upstream.arrayBuffer()));
  } catch {
    clearTimeout(timeout);
    res.status(502).send('Auth proxy error');
  }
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
  const forceExit = setTimeout(() => process.exit(0), 1500);
  forceExit.unref?.();
  server.close(() => {
    clearTimeout(forceExit);
    process.exit(0);
  });
  server.closeAllConnections?.();
}

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
