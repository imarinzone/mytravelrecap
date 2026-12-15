/**
 * Cartographic Highlight Map Renderers & Bespoke 9:16 Shareable Cards:
 *  1. Countries Visited Card (Highlighted World Map + country flags strip — no list)
 *  2. States / Regions Visited Card (Focused Single-Country Map with visited states highlighted — no list)
 *  3. Digital Passport Card (biometric visa-stamp passport page with ALL visited country flags)
 */
(function (root) {
    'use strict';

    const WORLD_COUNTRIES_TOTAL = 195;
    const LOCAL_WORLD_GEOJSON_URL = '/data/countries.geojson';
    const REMOTE_WORLD_GEOJSON_URL = 'https://raw.githubusercontent.com/holtzy/D3-graph-gallery/master/DATA/world.geojson';
    const ADMIN1_GEOJSON_URL = 'https://cdn.jsdelivr.net/gh/nvkelso/natural-earth-vector@master/geojson/ne_50m_admin_1_states_provinces.geojson';

    let worldGeoJSONCache = null;
    let worldGeoJSONPromise = null;
    let admin1GeoJSONCache = null;
    let admin1GeoJSONPromise = null;

    // Mainland geographic bounding boxes [minLng, minLat, maxLng, maxLat] to avoid overseas islands distorting single-country zoom
    const MAINLAND_BOUNDS_BY_ISO2 = {
        US: [-125.5, 24.0, -66.5, 49.8],
        FR: [-5.5, 41.2, 9.8, 51.3],
        NL: [3.2, 50.6, 7.3, 53.7],
        ES: [-9.6, 35.8, 4.5, 43.9],
        PT: [-9.7, 36.8, -6.1, 42.3],
        GB: [-8.7, 49.8, 2.0, 60.9],
        NO: [4.3, 57.8, 31.3, 71.3],
        DK: [7.9, 54.4, 15.3, 57.9],
        AU: [112.5, -44.0, 154.5, -10.0],
        NZ: [166.0, -47.5, 179.0, -34.0],
        RU: [19.5, 41.0, 180.0, 78.0],
        CA: [-141.5, 41.5, -52.5, 72.0],
        JP: [128.5, 30.0, 146.5, 45.8],
        IN: [68.0, 6.5, 97.6, 37.2],
        BR: [-74.2, -34.0, -34.5, 5.5],
        CN: [73.4, 18.0, 135.2, 53.8],
        CL: [-76.0, -56.0, -66.4, -17.3],
        EC: [-81.2, -5.1, -75.1, 1.6],
        ZA: [16.3, -35.0, 33.1, -22.0]
    };

    const COUNTRY_NAME_ALIASES = {
        'united states of america': 'united states',
        'usa': 'united states',
        'us': 'united states',
        'u.s.a.': 'united states',
        'uk': 'united kingdom',
        'england': 'united kingdom',
        'great britain': 'united kingdom',
        'czechia': 'czech republic',
        'republic of korea': 'south korea',
        'korea, south': 'south korea',
        'russian federation': 'russia',
        'uae': 'united arab emirates',
        'turkiye': 'turkey',
        'türkiye': 'turkey',
        'viet nam': 'vietnam',
        'republic of serbia': 'serbia',
        'united republic of tanzania': 'tanzania'
    };

    function normalizeGeoName(raw) {
        if (!raw) return '';
        let s = String(raw)
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .toLowerCase()
            .replace(/[^a-z0-9\s]/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();
        if (COUNTRY_NAME_ALIASES[s]) {
            s = COUNTRY_NAME_ALIASES[s];
        }
        return s;
    }

    function normalizeStateName(raw) {
        if (!raw) return '';
        return String(raw)
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .toLowerCase()
            .replace(/\b(state of|province of|prefecture|region|territory|autonomous|federal district|union territory|nct of)\b/g, ' ')
            .replace(/[^a-z0-9\s]/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();
    }

    async function loadWorldCountriesGeoJSON() {
        if (worldGeoJSONCache) return worldGeoJSONCache;
        if (root.countryGeoJSONCache && Array.isArray(root.countryGeoJSONCache.features) && root.countryGeoJSONCache.features.length) {
            worldGeoJSONCache = root.countryGeoJSONCache;
            return worldGeoJSONCache;
        }
        if (worldGeoJSONPromise) return worldGeoJSONPromise;

        worldGeoJSONPromise = (async () => {
            try {
                const res = await fetch(LOCAL_WORLD_GEOJSON_URL);
                if (res.ok) {
                    const data = await res.json();
                    if (data && Array.isArray(data.features) && data.features.length) {
                        worldGeoJSONCache = data;
                        return data;
                    }
                }
            } catch (_) { /* fall through */ }

            if (root.geodataCache && typeof root.geodataCache.get === 'function') {
                try {
                    const cached = await root.geodataCache.get('world_geojson_v1');
                    if (cached && Array.isArray(cached.features) && cached.features.length) {
                        worldGeoJSONCache = cached;
                        return cached;
                    }
                } catch (_) { /* fall through */ }
            }

            try {
                const res = await fetch(REMOTE_WORLD_GEOJSON_URL);
                if (res.ok) {
                    const data = await res.json();
                    if (data && Array.isArray(data.features) && data.features.length) {
                        worldGeoJSONCache = data;
                        if (root.geodataCache && typeof root.geodataCache.set === 'function') {
                            root.geodataCache.set('world_geojson_v1', data).catch(() => {});
                        }
                        return data;
                    }
                }
            } catch (_) { /* ignore */ }
            return null;
        })();

        return worldGeoJSONPromise;
    }

    async function loadAdmin1GeoJSON() {
        if (admin1GeoJSONCache) return admin1GeoJSONCache;
        if (admin1GeoJSONPromise) return admin1GeoJSONPromise;

        admin1GeoJSONPromise = (async () => {
            if (root.geodataCache && typeof root.geodataCache.get === 'function') {
                try {
                    const cached = await root.geodataCache.get('admin1_states_50m_v1');
                    if (cached && Array.isArray(cached.features) && cached.features.length) {
                        admin1GeoJSONCache = cached;
                        return cached;
                    }
                } catch (_) { /* fall through */ }
            }

            try {
                const res = await fetch(ADMIN1_GEOJSON_URL);
                if (res.ok) {
                    const data = await res.json();
                    if (data && Array.isArray(data.features) && data.features.length) {
                        admin1GeoJSONCache = data;
                        if (root.geodataCache && typeof root.geodataCache.set === 'function') {
                            root.geodataCache.set('admin1_states_50m_v1', data).catch(() => {});
                        }
                        return data;
                    }
                }
            } catch (_) { /* graceful fallback */ }
            return null;
        })();

        return admin1GeoJSONPromise;
    }

    function toRgba(color, alpha) {
        if (root.MapPosterEngine && typeof root.MapPosterEngine.toRgba === 'function') {
            return root.MapPosterEngine.toRgba(color, alpha);
        }
        const a = Math.max(0, Math.min(1, Number(alpha) || 0));
        if (typeof color === 'string') {
            const trimmed = color.trim();
            if (trimmed.startsWith('rgb')) {
                const parts = trimmed.match(/[\d.]+/g);
                if (parts && parts.length >= 3) {
                    return `rgba(${parts[0]}, ${parts[1]}, ${parts[2]}, ${a})`;
                }
            }
            let hex = trimmed.replace(/^#/, '');
            if (hex.length === 3) hex = hex.split('').map((c) => c + c).join('');
            if (/^[0-9a-fA-F]{6}$/.test(hex)) {
                return `rgba(${parseInt(hex.slice(0, 2), 16)}, ${parseInt(hex.slice(2, 4), 16)}, ${parseInt(hex.slice(4, 6), 16)}, ${a})`;
            }
        }
        return `rgba(245, 158, 11, ${a})`;
    }

    function getThemeColors(theme) {
        const t = theme || {};
        const isLight = Boolean(t.isLight || t.isDark === false);
        const bg = t.bg || (isLight ? '#f7f4ee' : '#0a1628');
        const gradientColor = t.gradient_color || bg;
        const text = t.text || (isLight ? '#14181f' : '#f4f7fb');
        const accent = t.accent || t.road_motorway || text;
        const accentSecondary = t.road_primary || t.road_secondary || accent;
        const water = t.water || (isLight ? '#e8e3d9' : '#061020');
        const parks = t.parks || (isLight ? toRgba(text, 0.08) : toRgba(text, 0.1));
        const muted = t.muted || toRgba(text, isLight ? 0.72 : 0.76);
        const land = isLight
            ? toRgba(t.road_tertiary || text, 0.24)
            : toRgba(t.road_residential || t.road_tertiary || text, 0.26);
        const landStroke = isLight
            ? toRgba(t.road_secondary || text, 0.34)
            : toRgba(t.road_secondary || text, 0.38);
        return {
            bg,
            gradientColor,
            water,
            parks,
            land,
            landStroke,
            surface: t.surface || (isLight ? 'rgba(15, 23, 42, 0.045)' : 'rgba(255, 255, 255, 0.055)'),
            surfaceStrong: isLight ? 'rgba(15, 23, 42, 0.085)' : 'rgba(255, 255, 255, 0.09)',
            border: isLight ? 'rgba(15, 23, 42, 0.16)' : 'rgba(255, 255, 255, 0.15)',
            borderSoft: isLight ? 'rgba(15, 23, 42, 0.08)' : 'rgba(255, 255, 255, 0.08)',
            text,
            ink: text,
            muted,
            inkMuted: muted,
            accent,
            accentSecondary,
            accentSoft: toRgba(accent, isLight ? 0.14 : 0.18),
            accentGlow: toRgba(accent, isLight ? 0.28 : 0.36),
            isLight
        };
    }

    function roundRect(ctx, x, y, w, h, r) {
        const radius = Math.min(r || 0, w / 2, h / 2);
        ctx.beginPath();
        ctx.moveTo(x + radius, y);
        ctx.lineTo(x + w - radius, y);
        ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
        ctx.lineTo(x + w, y + h - radius);
        ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
        ctx.lineTo(x + radius, y + h);
        ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
        ctx.lineTo(x, y + radius);
        ctx.quadraticCurveTo(x, y, x + radius, y);
        ctx.closePath();
    }

    function truncateText(ctx, text, maxWidth) {
        const str = String(text || '');
        if (ctx.measureText(str).width <= maxWidth) return str;
        let out = str;
        while (out.length > 1 && ctx.measureText(out + '…').width > maxWidth) {
            out = out.slice(0, -1);
        }
        return out + '…';
    }

    function drawFlagSafe(ctx, code, x, y, w, h, radius) {
        if (root.CountryFlags && typeof root.CountryFlags.drawCountryFlag === 'function') {
            root.CountryFlags.drawCountryFlag(ctx, code, x, y, w, h, radius);
        } else {
            ctx.save();
            roundRect(ctx, x, y, w, h, radius);
            ctx.fillStyle = '#334155';
            ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.font = `700 ${Math.round(h * 0.45)}px "JetBrains Mono", monospace`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(code || 'GL', x + w / 2, y + h / 2);
            ctx.restore();
        }
    }

    // ---------- Geometry & Projection Helpers ----------

    function iterFeatureRings(geometry, cb) {
        if (!geometry) return;
        if (geometry.type === 'Polygon' && Array.isArray(geometry.coordinates)) {
            cb(geometry.coordinates);
        } else if (geometry.type === 'MultiPolygon' && Array.isArray(geometry.coordinates)) {
            for (let i = 0; i < geometry.coordinates.length; i++) {
                cb(geometry.coordinates[i]);
            }
        }
    }

    function pointInRing(lng, lat, ring) {
        let inside = false;
        for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
            const xi = ring[i][0];
            const yi = ring[i][1];
            const xj = ring[j][0];
            const yj = ring[j][1];
            const intersect = ((yi > lat) !== (yj > lat))
                && (lng < ((xj - xi) * (lat - yi)) / ((yj - yi) || 1e-12) + xi);
            if (intersect) inside = !inside;
        }
        return inside;
    }

    function pointInFeature(lng, lat, feature) {
        if (!feature || !feature.geometry) return false;
        let hit = false;
        iterFeatureRings(feature.geometry, (polyRings) => {
            if (hit || !polyRings || !polyRings.length) return;
            if (pointInRing(lng, lat, polyRings[0])) {
                let inHole = false;
                for (let h = 1; h < polyRings.length; h++) {
                    if (pointInRing(lng, lat, polyRings[h])) {
                        inHole = true;
                        break;
                    }
                }
                if (!inHole) hit = true;
            }
        });
        return hit;
    }

    function computeFeatureBounds(feature) {
        let minLng = Infinity;
        let maxLng = -Infinity;
        let minLat = Infinity;
        let maxLat = -Infinity;
        iterFeatureRings(feature && feature.geometry, (polyRings) => {
            if (!polyRings || !polyRings[0]) return;
            const ring = polyRings[0];
            for (let i = 0; i < ring.length; i++) {
                const lng = ring[i][0];
                const lat = ring[i][1];
                if (lng < minLng) minLng = lng;
                if (lng > maxLng) maxLng = lng;
                if (lat < minLat) minLat = lat;
                if (lat > maxLat) maxLat = lat;
            }
        });
        if (!Number.isFinite(minLng)) return null;
        return [minLng, minLat, maxLng, maxLat];
    }

    function computeRingAreaAndCentroid(ring) {
        if (!ring || ring.length < 3) return { area: 0, lng: 0, lat: 0 };
        let area = 0;
        let cx = 0;
        let cy = 0;
        for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
            const x0 = ring[j][0];
            const y0 = ring[j][1];
            const x1 = ring[i][0];
            const y1 = ring[i][1];
            const f = x0 * y1 - x1 * y0;
            area += f;
            cx += (x0 + x1) * f;
            cy += (y0 + y1) * f;
        }
        const signedArea = area * 0.5;
        if (Math.abs(signedArea) < 1e-8) {
            return { area: 0, lng: ring[0][0], lat: ring[0][1] };
        }
        return {
            area: Math.abs(signedArea),
            lng: cx / (6 * signedArea),
            lat: cy / (6 * signedArea)
        };
    }

    function getFeatureVisualCentroid(feature) {
        let best = { area: -1, lng: 0, lat: 0 };
        iterFeatureRings(feature && feature.geometry, (polyRings) => {
            if (!polyRings || !polyRings[0]) return;
            const res = computeRingAreaAndCentroid(polyRings[0]);
            if (res.area > best.area) best = res;
        });
        return best.area >= 0 ? { lng: best.lng, lat: best.lat } : null;
    }

    function mercatorY(lat) {
        const clamped = Math.max(-80, Math.min(82, lat));
        const rad = (clamped * Math.PI) / 180;
        return Math.log(Math.tan(Math.PI / 4 + rad / 2));
    }

    function makeMercatorProjector(bounds, x, y, w, h, padFrac = 0.08) {
        const [minLng, minLat, maxLng, maxLat] = bounds;
        const yMin = mercatorY(minLat);
        const yMax = mercatorY(maxLat);
        const lonSpan = Math.max(0.5, maxLng - minLng);
        const ySpan = Math.max(0.01, yMax - yMin);
        const lonRadSpan = (lonSpan * Math.PI) / 180;

        const padX = w * padFrac;
        const padY = h * padFrac;
        const innerW = Math.max(10, w - padX * 2);
        const innerH = Math.max(10, h - padY * 2);

        const scale = Math.min(innerW / lonRadSpan, innerH / ySpan);
        const mapW = lonRadSpan * scale;
        const mapH = ySpan * scale;
        const offsetX = x + (w - mapW) / 2;
        const offsetY = y + (h - mapH) / 2;

        return (lng, lat) => {
            const px = offsetX + (((lng - minLng) * Math.PI) / 180) * scale;
            const py = offsetY + (yMax - mercatorY(lat)) * scale;
            return [px, py];
        };
    }

    function traceFeaturePath(ctx, feature, project, maxJumpPx = null) {
        iterFeatureRings(feature && feature.geometry, (polyRings) => {
            for (let r = 0; r < polyRings.length; r++) {
                const ring = polyRings[r];
                if (!ring || ring.length < 3) continue;
                let prevX = null;
                for (let i = 0; i < ring.length; i++) {
                    const [px, py] = project(ring[i][0], ring[i][1]);
                    if (i === 0 || (maxJumpPx && prevX !== null && Math.abs(px - prevX) > maxJumpPx)) {
                        ctx.moveTo(px, py);
                    } else {
                        ctx.lineTo(px, py);
                    }
                    prevX = px;
                }
                ctx.closePath();
            }
        });
    }

    function featureMatchesCountry(feature, country) {
        if (!feature || !feature.properties || !country) return false;
        const props = feature.properties;
        const targetCode = (country.code || '').toUpperCase();
        const targetNorm = normalizeGeoName(country.name);

        const featIso2 = String(props.iso_a2 || props.ISO_A2 || props.ISO_A2_EH || props.postal || '').toUpperCase();
        if (targetCode && featIso2 && featIso2 !== '-99' && featIso2 === targetCode) {
            return true;
        }
        const candidates = [props.name, props.ADMIN, props.NAME, props.SOVEREIGNT, props.admin, props.geounit];
        for (let i = 0; i < candidates.length; i++) {
            const c = candidates[i];
            if (c && normalizeGeoName(c) === targetNorm) {
                return true;
            }
        }
        return false;
    }

    function admin1FeatureBelongsToCountry(feature, country) {
        if (!feature || !feature.properties || !country) return false;
        const p = feature.properties;
        const targetCode = (country.code || '').toUpperCase();
        const targetNorm = normalizeGeoName(country.name);

        const isoA2 = String(p.iso_a2 || p.ISO_A2 || '').toUpperCase();
        if (targetCode && isoA2 && isoA2 !== '-99' && isoA2 === targetCode) {
            return true;
        }
        const adminNames = [p.admin, p.ADMIN, p.geonunit, p.sovereignt, p.sr_subunit];
        for (let i = 0; i < adminNames.length; i++) {
            if (adminNames[i] && normalizeGeoName(adminNames[i]) === targetNorm) {
                return true;
            }
        }
        return false;
    }

    function admin1FeatureMatchesVisitedState(feature, visitedStates, countryPoints) {
        if (!feature || !feature.properties) return null;
        const p = feature.properties;
        const featNames = [p.name, p.name_en, p.gn_name, p.woe_name, p.name_alt, p.postal]
            .filter(Boolean)
            .flatMap((v) => String(v).split('|'))
            .map((v) => normalizeStateName(v))
            .filter(Boolean);
        const featPostal = String(p.postal || '').trim().toUpperCase();

        // 1. Direct normalized name or postal code match
        for (let i = 0; i < visitedStates.length; i++) {
            const st = visitedStates[i];
            const stNorm = normalizeStateName(st.name);
            const stUpper = String(st.name || '').trim().toUpperCase();
            if (featPostal && stUpper && stUpper.length <= 3 && featPostal === stUpper) {
                return st;
            }
            if (stNorm && featNames.some((fn) => fn === stNorm || (fn.length > 3 && stNorm.length > 3 && (fn.includes(stNorm) || stNorm.includes(fn))))) {
                return st;
            }
        }

        // 2. Point-in-polygon match using state centroids & visit points
        const bounds = computeFeatureBounds(feature);
        const checkPoint = (lat, lng) => {
            if (!Number.isFinite(lat) || !Number.isFinite(lng)) return false;
            if (bounds && (lng < bounds[0] || lng > bounds[2] || lat < bounds[1] || lat > bounds[3])) {
                return false;
            }
            return pointInFeature(lng, lat, feature);
        };

        for (let i = 0; i < visitedStates.length; i++) {
            const st = visitedStates[i];
            if (Number.isFinite(st.lat) && Number.isFinite(st.lng) && checkPoint(st.lat, st.lng)) {
                return st;
            }
            if (Array.isArray(st.points)) {
                for (let k = 0; k < st.points.length; k++) {
                    if (checkPoint(st.points[k][0], st.points[k][1])) {
                        return st;
                    }
                }
            }
        }

        if (Array.isArray(countryPoints)) {
            for (let k = 0; k < countryPoints.length; k++) {
                if (checkPoint(countryPoints[k][0], countryPoints[k][1])) {
                    return { name: p.name || p.name_en || 'Visited Region', visits: 1 };
                }
            }
        }

        return null;
    }

    // ---------- PUBLIC CARTOGRAPHIC MAP RENDERERS ----------

    /**
     * Draws a crisp world map with all visited countries vividly highlighted in the active theme's accent color.
     */
    function drawHighlightedCountriesWorldMap(ctx, x, y, w, h, countries, worldGeoJSON, theme, options = {}) {
        const colors = getThemeColors(theme);
        const frameless = options.frameless !== false;
        const radius = frameless ? 0 : (options.radius != null ? options.radius : 20);
        const visitedList = Array.isArray(countries) ? countries : [];
        const visitedNormSet = new Set(visitedList.map((c) => normalizeGeoName(c.name)).filter(Boolean));
        const visitedCodeSet = new Set(visitedList.map((c) => (c.code || '').toUpperCase()).filter(Boolean));

        ctx.save();
        if (!frameless) {
            roundRect(ctx, x, y, w, h, radius);
            ctx.fillStyle = toRgba(colors.water, options.transparentBg ? 0.55 : 0.92);
            ctx.fill();
            ctx.clip();
        } else {
            ctx.beginPath();
            ctx.rect(x, y, w, h);
            ctx.clip();
        }

        const bounds = [-172, -56, 178, 76];
        const pad = options.pad != null ? options.pad : (frameless ? 0.025 : 0.035);
        const project = makeMercatorProjector(bounds, x, y, w, h, pad);

        // Whisper-quiet equator hairline in frameless mode (minimal cartographic cue without boxed grid clutter)
        if (options.showEquator !== false) {
            const eq0 = project(-172, 0);
            const eq1 = project(178, 0);
            ctx.save();
            ctx.strokeStyle = toRgba(colors.ink, colors.isLight ? 0.1 : 0.12);
            ctx.lineWidth = Math.max(0.75, w * 0.0009);
            ctx.setLineDash([Math.max(4, w * 0.005), Math.max(5, w * 0.007)]);
            ctx.beginPath();
            ctx.moveTo(eq0[0], eq0[1]);
            ctx.lineTo(eq1[0], eq1[1]);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.restore();
        }

        const features = worldGeoJSON && Array.isArray(worldGeoJSON.features) ? worldGeoJSON.features : [];
        const visitedFeatures = [];

        // Pass 1: Unvisited landmass silhouettes in MapToPoster paper/land tones
        ctx.fillStyle = colors.land;
        ctx.strokeStyle = colors.landStroke;
        ctx.lineWidth = Math.max(0.65, w * 0.00095);
        for (let i = 0; i < features.length; i++) {
            const f = features[i];
            const props = f.properties || {};
            const rawName = props.name || props.ADMIN || props.NAME || '';
            if (normalizeGeoName(rawName) === 'antarctica') continue;

            const featIso2 = String(props.iso_a2 || props.ISO_A2 || '').toUpperCase();
            const isVisited = (featIso2 && visitedCodeSet.has(featIso2)) || visitedNormSet.has(normalizeGeoName(rawName));

            if (isVisited) {
                visitedFeatures.push(f);
            } else {
                ctx.beginPath();
                traceFeaturePath(ctx, f, project, w * 0.4);
                ctx.fill();
                ctx.stroke();
            }
        }

        // Pass 2: Visited countries in crisp MapToPoster theme accent (clean print fill, zero neon glow)
        if (visitedFeatures.length) {
            ctx.save();
            ctx.fillStyle = colors.accent;
            ctx.strokeStyle = colors.bg;
            ctx.lineWidth = Math.max(1.0, w * 0.0014);
            ctx.lineJoin = 'round';
            for (let i = 0; i < visitedFeatures.length; i++) {
                ctx.beginPath();
                traceFeaturePath(ctx, visitedFeatures[i], project, w * 0.4);
                ctx.fill();
                ctx.stroke();
            }
            ctx.restore();
        }

        // Pass 3: Refined MapToPoster coordinate pins for visited countries (ensures island/city-states are visible)
        visitedList.forEach((c) => {
            if (!Number.isFinite(c.lat) || !Number.isFinite(c.lng)) return;
            const [px, py] = project(c.lng, c.lat);
            if (px < x || px > x + w || py < y || py > y + h) return;
            const dotR = Math.max(2.2, w * 0.0036);
            ctx.beginPath();
            ctx.arc(px, py, dotR * 2.1, 0, Math.PI * 2);
            ctx.fillStyle = toRgba(colors.accent, colors.isLight ? 0.18 : 0.24);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(px, py, dotR, 0, Math.PI * 2);
            ctx.fillStyle = colors.accent;
            ctx.fill();
            ctx.beginPath();
            ctx.arc(px, py, dotR * 0.44, 0, Math.PI * 2);
            ctx.fillStyle = colors.bg;
            ctx.fill();
        });

        ctx.restore();

        if (!frameless) {
            ctx.save();
            roundRect(ctx, x, y, w, h, radius);
            ctx.strokeStyle = colors.border;
            ctx.lineWidth = Math.max(1, w * 0.0014);
            ctx.stroke();
            ctx.restore();
        }
    }

    /**
     * Draws a zoomed-in single-country map focusing on `countryEntry`, highlighting every visited state/province polygon!
     */
    function drawHighlightedCountryStatesMap(ctx, x, y, w, h, countryEntry, worldGeoJSON, admin1GeoJSON, theme, options = {}) {
        const colors = getThemeColors(theme);
        const frameless = options.frameless !== false;
        const radius = frameless ? 0 : (options.radius != null ? options.radius : 20);
        const country = countryEntry || { name: '', code: '', states: [], points: [] };
        const visitedStates = Array.isArray(country.states) ? country.states : [];
        const countryCode = (country.code || '').toUpperCase();

        const worldFeatures = worldGeoJSON && Array.isArray(worldGeoJSON.features) ? worldGeoJSON.features : [];
        const countryFeatures = worldFeatures.filter((f) => featureMatchesCountry(f, country));
        const admin1Features = admin1GeoJSON && Array.isArray(admin1GeoJSON.features)
            ? admin1GeoJSON.features.filter((f) => admin1FeatureBelongsToCountry(f, country))
            : [];

        // Match visited Admin-1 state features first so bounds always include visited states (e.g. Hawaii / Alaska if visited)
        const matchedStates = [];
        const unmatchedStates = [];
        const matchedStateNames = new Set();

        admin1Features.forEach((f) => {
            const match = admin1FeatureMatchesVisitedState(f, visitedStates, country.points);
            if (match) {
                matchedStates.push({ feature: f, state: match });
                matchedStateNames.add(normalizeStateName(match.name));
            } else {
                unmatchedStates.push(f);
            }
        });

        // Compute focused single-country bounding box
        let bounds = MAINLAND_BOUNDS_BY_ISO2[countryCode] ? [...MAINLAND_BOUNDS_BY_ISO2[countryCode]] : null;

        if (!bounds) {
            let minLng = Infinity;
            let maxLng = -Infinity;
            let minLat = Infinity;
            let maxLat = -Infinity;
            const sourceFeats = countryFeatures.length ? countryFeatures : admin1Features;
            sourceFeats.forEach((f) => {
                const b = computeFeatureBounds(f);
                if (!b) return;
                if (b[2] - b[0] > 180) return;
                if (b[0] < minLng) minLng = b[0];
                if (b[1] < minLat) minLat = b[1];
                if (b[2] > maxLng) maxLng = b[2];
                if (b[3] > maxLat) maxLat = b[3];
            });
            if (Number.isFinite(minLng)) {
                bounds = [minLng, minLat, maxLng, maxLat];
            }
        }

        // Expand mainland bounds slightly if user actually visited an outlying state (e.g., HI or AK in USA)
        if (bounds && matchedStates.length) {
            matchedStates.forEach(({ feature }) => {
                const b = computeFeatureBounds(feature);
                if (!b || b[2] - b[0] > 90) return;
                const nextMinLng = Math.min(bounds[0], b[0]);
                const nextMaxLng = Math.max(bounds[2], b[2]);
                if (nextMaxLng - nextMinLng < 110) {
                    bounds[0] = nextMinLng;
                    bounds[2] = nextMaxLng;
                    bounds[1] = Math.min(bounds[1], b[1]);
                    bounds[3] = Math.max(bounds[3], b[3]);
                }
            });
        }

        // Fallback bounds around visited coordinates if country polygon wasn't found
        if (!bounds) {
            let minLng = Infinity;
            let maxLng = -Infinity;
            let minLat = Infinity;
            let maxLat = -Infinity;
            const pts = [];
            if (Number.isFinite(country.lat) && Number.isFinite(country.lng)) pts.push([country.lat, country.lng]);
            visitedStates.forEach((s) => {
                if (Number.isFinite(s.lat) && Number.isFinite(s.lng)) pts.push([s.lat, s.lng]);
            });
            pts.forEach(([lat, lng]) => {
                minLng = Math.min(minLng, lng);
                maxLng = Math.max(maxLng, lng);
                minLat = Math.min(minLat, lat);
                maxLat = Math.max(maxLat, lat);
            });
            if (Number.isFinite(minLng)) {
                const padLng = Math.max(2.5, (maxLng - minLng) * 0.35);
                const padLat = Math.max(2.0, (maxLat - minLat) * 0.35);
                bounds = [minLng - padLng, minLat - padLat, maxLng + padLng, maxLat + padLat];
            } else {
                bounds = [-160, -50, 160, 70];
            }
        }

        const pad = options.pad != null ? options.pad : (frameless ? 0.065 : 0.085);
        const project = makeMercatorProjector(bounds, x, y, w, h, pad);

        ctx.save();
        if (!frameless) {
            roundRect(ctx, x, y, w, h, radius);
            ctx.fillStyle = toRgba(colors.water, options.transparentBg ? 0.55 : 0.92);
            ctx.fill();
            ctx.clip();
        } else {
            ctx.beginPath();
            ctx.rect(x, y, w, h);
            ctx.clip();
        }

        // Whisper-quiet neighboring countries context (pure editorial silhouette)
        if (worldFeatures.length) {
            ctx.fillStyle = toRgba(colors.ink, colors.isLight ? 0.03 : 0.04);
            ctx.strokeStyle = toRgba(colors.ink, colors.isLight ? 0.07 : 0.08);
            ctx.lineWidth = Math.max(0.55, w * 0.0008);
            for (let i = 0; i < worldFeatures.length; i++) {
                const f = worldFeatures[i];
                if (featureMatchesCountry(f, country)) continue;
                const fb = computeFeatureBounds(f);
                if (!fb || fb[2] < bounds[0] - 15 || fb[0] > bounds[2] + 15 || fb[3] < bounds[1] - 15 || fb[1] > bounds[3] + 15) {
                    continue;
                }
                ctx.beginPath();
                traceFeaturePath(ctx, f, project, w * 0.65);
                ctx.fill();
                ctx.stroke();
            }
        }

        // Base silhouette of the focused country
        if (countryFeatures.length) {
            ctx.save();
            ctx.fillStyle = colors.land;
            ctx.strokeStyle = toRgba(colors.ink, colors.isLight ? 0.34 : 0.38);
            ctx.lineWidth = Math.max(1.2, w * 0.0018);
            ctx.lineJoin = 'round';
            countryFeatures.forEach((f) => {
                ctx.beginPath();
                traceFeaturePath(ctx, f, project, w * 0.65);
                ctx.fill();
                ctx.stroke();
            });
            ctx.restore();
        }

        // Unvisited Admin-1 state/province polygons inside the country
        if (unmatchedStates.length) {
            ctx.save();
            ctx.fillStyle = colors.isLight ? toRgba(colors.ink, 0.075) : toRgba(colors.ink, 0.09);
            ctx.strokeStyle = toRgba(colors.ink, colors.isLight ? 0.24 : 0.26);
            ctx.lineWidth = Math.max(0.75, w * 0.0011);
            ctx.lineJoin = 'round';
            unmatchedStates.forEach((f) => {
                ctx.beginPath();
                traceFeaturePath(ctx, f, project, w * 0.65);
                ctx.fill();
                ctx.stroke();
            });
            ctx.restore();
        }

        // Highlighted visited Admin-1 state/province polygons (crisp MapToPoster fill, clean interior hairlines)
        const labelCandidates = [];
        if (matchedStates.length) {
            ctx.save();
            ctx.fillStyle = colors.accent;
            ctx.strokeStyle = colors.bg;
            ctx.lineWidth = Math.max(1.3, w * 0.002);
            ctx.lineJoin = 'round';
            matchedStates.forEach(({ feature, state }) => {
                ctx.beginPath();
                traceFeaturePath(ctx, feature, project, w * 0.65);
                ctx.fill();
                ctx.stroke();

                const c = getFeatureVisualCentroid(feature);
                if (c) {
                    const [px, py] = project(c.lng, c.lat);
                    labelCandidates.push({
                        name: (feature.properties && (feature.properties.name || feature.properties.name_en)) || state.name,
                        x: px,
                        y: py,
                        priority: state.visits || 1
                    });
                }
            });
            ctx.restore();
        }

        // Graceful visual highlight for any visited states without an Admin-1 match
        const unmatchedVisitedEntries = visitedStates.filter(
            (st) => !matchedStateNames.has(normalizeStateName(st.name)) && Number.isFinite(st.lat) && Number.isFinite(st.lng)
        );
        if (unmatchedVisitedEntries.length) {
            ctx.save();
            if (countryFeatures.length) {
                ctx.beginPath();
                countryFeatures.forEach((f) => traceFeaturePath(ctx, f, project, w * 0.65));
                ctx.clip();
            }
            const glowR = Math.max(20, Math.min(w, h) * (matchedStates.length ? 0.07 : 0.11));
            unmatchedVisitedEntries.forEach((st) => {
                const [px, py] = project(st.lng, st.lat);
                const g = ctx.createRadialGradient(px, py, 2, px, py, glowR);
                g.addColorStop(0, toRgba(colors.accent, 0.62));
                g.addColorStop(0.6, toRgba(colors.accent, 0.22));
                g.addColorStop(1, 'rgba(0,0,0,0)');
                ctx.fillStyle = g;
                ctx.beginPath();
                ctx.arc(px, py, glowR, 0, Math.PI * 2);
                ctx.fill();
            });
            ctx.restore();

            unmatchedVisitedEntries.forEach((st) => {
                const [px, py] = project(st.lng, st.lat);
                const dotR = Math.max(3.2, w * 0.0055);
                ctx.beginPath();
                ctx.arc(px, py, dotR, 0, Math.PI * 2);
                ctx.fillStyle = colors.accent;
                ctx.fill();
                ctx.beginPath();
                ctx.arc(px, py, dotR * 0.42, 0, Math.PI * 2);
                ctx.fillStyle = colors.bg;
                ctx.fill();

                labelCandidates.push({
                    name: st.name,
                    x: px,
                    y: py - dotR - 10,
                    priority: st.visits || 1
                });
            });
        }

        // Editorial unboxed state labels with crisp cartographic halo (zero clunky pill boxes!)
        if (options.showLabels !== false && labelCandidates.length) {
            labelCandidates.sort((a, b) => b.priority - a.priority);
            const fontSize = Math.max(10, Math.min(20, Math.round(w * 0.021)));
            ctx.save();
            ctx.font = `700 ${fontSize}px "DM Sans", sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.lineJoin = 'round';

            const placedBoxes = [];
            let placed = 0;
            for (let i = 0; i < labelCandidates.length && placed < 10; i++) {
                const item = labelCandidates[i];
                const labelText = truncateText(ctx, item.name, w * 0.26);
                const tw = ctx.measureText(labelText).width + 8;
                const th = fontSize + 6;
                const bx = Math.max(x + tw / 2 + 8, Math.min(x + w - tw / 2 - 8, item.x));
                const by = Math.max(y + th / 2 + 8, Math.min(y + h - th / 2 - 8, item.y));

                const box = { l: bx - tw / 2, r: bx + tw / 2, t: by - th / 2, b: by + th / 2 };
                const collides = placedBoxes.some(
                    (o) => !(box.r < o.l - 5 || box.l > o.r + 5 || box.b < o.t - 4 || box.t > o.b + 4)
                );
                if (collides) continue;
                placedBoxes.push(box);
                placed++;

                ctx.strokeStyle = toRgba(colors.bg, 0.92);
                ctx.lineWidth = Math.max(3.5, fontSize * 0.28);
                ctx.strokeText(labelText, bx, by);
                ctx.fillStyle = colors.ink;
                ctx.fillText(labelText, bx, by);
            }
            ctx.restore();
        }

        ctx.restore();

        if (!frameless) {
            ctx.save();
            roundRect(ctx, x, y, w, h, radius);
            ctx.strokeStyle = colors.border;
            ctx.lineWidth = Math.max(1, w * 0.0014);
            ctx.stroke();
            ctx.restore();
        }
    }

    // ---------- 9:16 SHAREABLE POSTER HELPERS (Exact MapToPoster Editorial Language) ----------

    function wrapPosterLines(ctx, text, maxWidth, maxLines = 2) {
        const clean = String(text || '').replace(/\s+/g, ' ').trim();
        if (!clean) return [];
        const words = clean.split(' ');
        const lines = [];
        let current = '';
        for (let i = 0; i < words.length; i++) {
            const word = words[i];
            const candidate = current ? `${current} ${word}` : word;
            if (ctx.measureText(candidate).width <= maxWidth || !current) {
                current = candidate;
            } else {
                lines.push(current);
                current = word;
                if (lines.length === maxLines - 1) {
                    lines.push(truncateText(ctx, words.slice(i).join(' '), maxWidth));
                    return lines;
                }
            }
        }
        if (current) lines.push(truncateText(ctx, current, maxWidth));
        return lines.slice(0, maxLines);
    }

    function drawEditorialFadeGradients(ctx, W, H, colors, topRatio = 0.25, bottomRatio = 0.34) {
        const fadeHex = colors.gradientColor || colors.bg;
        if (root.MapPosterEngine && typeof root.MapPosterEngine.drawPosterFadeGradients === 'function') {
            root.MapPosterEngine.drawPosterFadeGradients(ctx, fadeHex, W, H, topRatio, bottomRatio);
            return;
        }
        const topH = Math.round(H * topRatio);
        const topGrad = ctx.createLinearGradient(0, 0, 0, topH);
        topGrad.addColorStop(0, toRgba(fadeHex, 1));
        topGrad.addColorStop(0.55, toRgba(fadeHex, 0.72));
        topGrad.addColorStop(1, toRgba(fadeHex, 0));
        ctx.fillStyle = topGrad;
        ctx.fillRect(0, 0, W, topH);

        const bottomH = Math.round(H * bottomRatio);
        const botGrad = ctx.createLinearGradient(0, H - bottomH, 0, H);
        botGrad.addColorStop(0, toRgba(fadeHex, 0));
        botGrad.addColorStop(0.42, toRgba(fadeHex, 0.78));
        botGrad.addColorStop(0.85, toRgba(fadeHex, 0.98));
        botGrad.addColorStop(1, toRgba(fadeHex, 1));
        ctx.fillStyle = botGrad;
        ctx.fillRect(0, H - bottomH, W, bottomH);
    }

    function drawPosterCenteredLines(ctx, lines, startY, lineHeight, font, color, centerX, isLight) {
        const shadowCol = isLight ? 'rgba(255, 255, 255, 0.55)' : 'rgba(0, 0, 0, 0.36)';
        ctx.save();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = font;
        ctx.fillStyle = color;
        ctx.shadowColor = shadowCol;
        ctx.shadowBlur = isLight ? 8 : 14;
        ctx.shadowOffsetY = isLight ? 1 : 3;
        lines.forEach((ln, idx) => {
            ctx.fillText(ln, centerX, startY + idx * lineHeight);
        });
        ctx.restore();
        return startY + lines.length * lineHeight;
    }

    function drawPosterHairlineRule(ctx, W, y, colors) {
        const half = Math.round(W * 0.13);
        ctx.save();
        ctx.strokeStyle = toRgba(colors.ink, 0.34);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(W * 0.5 - half, y);
        ctx.lineTo(W * 0.5 + half, y);
        ctx.stroke();
        ctx.restore();
    }

    function drawPosterWordmarkFooter(ctx, W, H, colors) {
        ctx.save();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = colors.inkMuted;
        ctx.font = '600 24px "JetBrains Mono", monospace';
        ctx.fillText('MYTRAVELRECAP.COM', W * 0.5, H - 105);
        ctx.restore();
    }

    function drawSoftBandEdgeBlends(ctx, W, bandTop, bandH, bgHex) {
        const edgeH = 90;
        ctx.save();
        const topBlend = ctx.createLinearGradient(0, bandTop, 0, bandTop + edgeH);
        topBlend.addColorStop(0, toRgba(bgHex, 1));
        topBlend.addColorStop(1, toRgba(bgHex, 0));
        ctx.fillStyle = topBlend;
        ctx.fillRect(0, bandTop, W, edgeH);

        const botBlend = ctx.createLinearGradient(0, bandTop + bandH - edgeH, 0, bandTop + bandH);
        botBlend.addColorStop(0, toRgba(bgHex, 0));
        botBlend.addColorStop(1, toRgba(bgHex, 1));
        ctx.fillStyle = botBlend;
        ctx.fillRect(0, bandTop + bandH - edgeH, W, edgeH);
        ctx.restore();
    }

    /**
     * 1. COUNTRIES VISITED SHAREABLE POSTER (9:16)
     * Uses the exact MapToPoster editorial design language of all other story posters:
     * pure theme background, frameless edge-to-edge highlighted world map in the center band,
     * signature vertical fades, centered Bricolage Grotesque + DM Sans + JetBrains Mono typography,
     * quiet centered flag strip, and MYTRAVELRECAP.COM footer.
     */
    function drawCountriesVisitedCard(ctx, W, H, dataset, theme, geoData = {}) {
        const colors = getThemeColors(theme);
        const countries = Array.isArray(dataset.countries) ? dataset.countries : [];
        const total = countries.length;
        const pctWorld = Math.min(100, (total / WORLD_COUNTRIES_TOTAL) * 100);
        const periodLabel = dataset.periodLabel || 'All-Time Record';
        const totalStates = countries.reduce((sum, c) => sum + (c.stateCount || 0), 0);
        const distanceKm = Math.round(dataset.totalDistanceKm || 0).toLocaleString();
        const maxTextW = W - 120;

        // 1. Clean MapToPoster theme canvas (zero gridlines, zero boxed border)
        ctx.fillStyle = colors.bg;
        ctx.fillRect(0, 0, W, H);

        // 2. Centered frameless Highlighted World Map band
        const bandTop = 470;
        const bandH = 810;
        const worldGeo = geoData.worldGeoJSON || worldGeoJSONCache || root.countryGeoJSONCache || null;
        drawHighlightedCountriesWorldMap(ctx, 20, bandTop + 30, W - 40, bandH - 60, countries, worldGeo, theme, {
            frameless: true,
            pad: 0.02,
            showEquator: true
        });
        drawSoftBandEdgeBlends(ctx, W, bandTop, bandH, colors.bg);

        // 3. Signature MapToPoster top & bottom vertical fade gradients
        drawEditorialFadeGradients(ctx, W, H, colors, 0.25, 0.34);

        // 4. TOP HERO TYPOGRAPHY (identical rhythm to drawExactLiveWebsiteCardShare)
        drawPosterCenteredLines(
            ctx,
            [periodLabel.toUpperCase()],
            156,
            40,
            '700 28px "JetBrains Mono", monospace',
            colors.accent,
            W * 0.5,
            colors.isLight
        );

        const heroText = `${total} ${total === 1 ? 'Country' : 'Countries'}`;
        const heroSize = heroText.length > 12 ? 114 : 136;
        ctx.font = `800 ${heroSize}px "Bricolage Grotesque", "DM Sans", sans-serif`;
        const heroLines = wrapPosterLines(ctx, heroText, maxTextW, 2);
        const afterHeroY = drawPosterCenteredLines(
            ctx,
            heroLines,
            heroLines.length > 1 ? 245 : 284,
            heroSize * 1.04,
            ctx.font,
            colors.ink,
            W * 0.5,
            colors.isLight
        );

        drawPosterCenteredLines(
            ctx,
            [`${pctWorld.toFixed(1)}% of the world highlighted`],
            Math.min(410, afterHeroY + 20),
            50,
            '600 40px "DM Sans", sans-serif',
            colors.accent,
            W * 0.5,
            colors.isLight
        );

        // 5. BOTTOM EDITORIAL FOOTER (below map band)
        drawPosterHairlineRule(ctx, W, 1320, colors);

        const primaryLine = totalStates > 0
            ? `${totalStates.toLocaleString()} ${totalStates === 1 ? 'state & region' : 'states & regions'} mapped`
            : `${total} / ${WORLD_COUNTRIES_TOTAL} nations on Earth`;
        ctx.font = '700 42px "Bricolage Grotesque", "DM Sans", sans-serif';
        const afterMainY = drawPosterCenteredLines(
            ctx,
            wrapPosterLines(ctx, primaryLine, maxTextW, 2),
            1388,
            52,
            ctx.font,
            colors.accent,
            W * 0.5,
            colors.isLight
        );

        const subLine = dataset.totalDistanceKm > 0
            ? `${distanceKm} km traveled across ${total} ${total === 1 ? 'country' : 'countries'}`
            : `Every visited country highlighted on Earth`;
        ctx.font = '500 31px "DM Sans", sans-serif';
        const afterSubY = drawPosterCenteredLines(
            ctx,
            wrapPosterLines(ctx, subLine, maxTextW - 30, 2),
            afterMainY + 12,
            40,
            ctx.font,
            colors.inkMuted,
            W * 0.5,
            colors.isLight
        );

        // Quiet centered flag strip (clean, unboxed, up to 2 balanced rows)
        const shownFlags = countries.slice(0, 16);
        const overflow = Math.max(0, countries.length - shownFlags.length);
        if (shownFlags.length > 0) {
            const flagW = 54;
            const flagH = 36;
            const gapX = 16;
            const gapY = 16;
            const perRow = Math.min(8, shownFlags.length);
            const rows = [];
            for (let i = 0; i < shownFlags.length; i += perRow) {
                rows.push(shownFlags.slice(i, i + perRow));
            }
            const startY = Math.min(1615, afterSubY + 34);
            rows.slice(0, 2).forEach((rowItems, rowIdx) => {
                const isLastRow = rowIdx === Math.min(rows.length, 2) - 1;
                const extraW = isLastRow && overflow > 0 ? 74 : 0;
                const rowW = rowItems.length * flagW + Math.max(0, rowItems.length - 1) * gapX + extraW;
                let fx = Math.round((W - rowW) / 2);
                const fy = startY + rowIdx * (flagH + gapY);
                rowItems.forEach((c) => {
                    drawFlagSafe(ctx, c.code, fx, fy, flagW, flagH, 5);
                    ctx.save();
                    roundRect(ctx, fx, fy, flagW, flagH, 5);
                    ctx.strokeStyle = toRgba(colors.ink, 0.16);
                    ctx.lineWidth = 1;
                    ctx.stroke();
                    ctx.restore();
                    fx += flagW + gapX;
                });
                if (isLastRow && overflow > 0) {
                    ctx.save();
                    ctx.fillStyle = colors.inkMuted;
                    ctx.font = '600 22px "JetBrains Mono", monospace';
                    ctx.textAlign = 'left';
                    ctx.textBaseline = 'middle';
                    ctx.fillText(`+${overflow}`, fx + 4, fy + flagH / 2);
                    ctx.restore();
                }
            });
        }

        // 6. Bottom branding wordmark — identical to every other 9:16 poster
        drawPosterWordmarkFooter(ctx, W, H, colors);
    }

    /**
     * 2. STATES / REGIONS VISITED POSTER FOR A SINGLE COUNTRY (9:16)
     * Uses the exact MapToPoster editorial design language of all other story posters:
     * pure theme background, frameless zoomed single-country highlighted states map,
     * signature vertical fades, centered flag + country hero typography, dot-separated mono state tokens,
     * and MYTRAVELRECAP.COM footer.
     */
    function drawStatesVisitedCard(ctx, W, H, countryEntry, dataset, theme, geoData = {}) {
        const colors = getThemeColors(theme);
        const country = countryEntry || { name: 'Country', code: '', states: [], visits: 0, totalStates: null };
        const states = Array.isArray(country.states) ? country.states : [];
        const periodLabel = dataset.periodLabel || 'All-Time Record';
        const knownTotal = country.totalStates || null;
        const countStr = knownTotal ? `${states.length} / ${knownTotal}` : String(states.length);
        const maxTextW = W - 120;

        // 1. Clean MapToPoster theme canvas
        ctx.fillStyle = colors.bg;
        ctx.fillRect(0, 0, W, H);

        // 2. Centered frameless Single-Country Highlighted States Map band
        const bandTop = 465;
        const bandH = 825;
        const worldGeo = geoData.worldGeoJSON || worldGeoJSONCache || root.countryGeoJSONCache || null;
        const admin1Geo = geoData.admin1GeoJSON || admin1GeoJSONCache || null;
        drawHighlightedCountryStatesMap(ctx, 40, bandTop + 25, W - 80, bandH - 50, country, worldGeo, admin1Geo, theme, {
            frameless: true,
            pad: 0.06,
            showLabels: true
        });
        drawSoftBandEdgeBlends(ctx, W, bandTop, bandH, colors.bg);

        // 3. Signature MapToPoster top & bottom vertical fade gradients
        drawEditorialFadeGradients(ctx, W, H, colors, 0.25, 0.34);

        // 4. TOP HERO TYPOGRAPHY (Kicker + Centered Flag & Country Title + Highlighted State Count)
        drawPosterCenteredLines(
            ctx,
            [`${periodLabel.toUpperCase()}  ·  STATES & REGIONS`],
            148,
            38,
            '700 26px "JetBrains Mono", monospace',
            colors.accent,
            W * 0.5,
            colors.isLight
        );

        // Flag + Country Name lockup centered cleanly on one editorial hero line
        const countryTitle = country.name || 'Country';
        const flagW = 74;
        const flagH = 49;
        const flagGap = 24;
        let titleSize = countryTitle.length > 16 ? 68 : (countryTitle.length > 11 ? 82 : 96);
        ctx.save();
        ctx.font = `800 ${titleSize}px "Bricolage Grotesque", "DM Sans", sans-serif`;
        while (titleSize > 48 && ctx.measureText(countryTitle).width + flagW + flagGap > maxTextW) {
            titleSize -= 4;
            ctx.font = `800 ${titleSize}px "Bricolage Grotesque", "DM Sans", sans-serif`;
        }
        const displayTitle = truncateText(ctx, countryTitle, maxTextW - flagW - flagGap);
        const titleW = ctx.measureText(displayTitle).width;
        const lockupW = flagW + flagGap + titleW;
        const lockupLeft = Math.round((W - lockupW) / 2);
        const heroCenterY = 264;

        drawFlagSafe(ctx, country.code, lockupLeft, Math.round(heroCenterY - flagH / 2), flagW, flagH, 7);
        roundRect(ctx, lockupLeft, Math.round(heroCenterY - flagH / 2), flagW, flagH, 7);
        ctx.strokeStyle = toRgba(colors.ink, 0.18);
        ctx.lineWidth = 1.25;
        ctx.stroke();

        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = colors.ink;
        ctx.shadowColor = colors.isLight ? 'rgba(255, 255, 255, 0.55)' : 'rgba(0, 0, 0, 0.36)';
        ctx.shadowBlur = colors.isLight ? 8 : 14;
        ctx.shadowOffsetY = colors.isLight ? 1 : 3;
        ctx.fillText(displayTitle, lockupLeft + flagW + flagGap, heroCenterY + 2);
        ctx.restore();

        // Highlighted state count subtitle
        const stateCountLine = `${countStr} ${states.length === 1 ? 'state' : 'states'} highlighted`;
        drawPosterCenteredLines(
            ctx,
            [stateCountLine],
            368,
            52,
            '700 46px "DM Sans", sans-serif',
            colors.accent,
            W * 0.5,
            colors.isLight
        );

        // 5. BOTTOM EDITORIAL FOOTER (below map band)
        drawPosterHairlineRule(ctx, W, 1325, colors);

        const primaryFoot = knownTotal && knownTotal > 0
            ? `${Math.min(100, Math.round((states.length / knownTotal) * 100))}% of ${country.name} explored`
            : `${(country.cities && country.cities.length) || states.length} ${(country.cities && country.cities.length === 1) ? 'city' : 'cities'} recorded`;
        ctx.font = '700 42px "Bricolage Grotesque", "DM Sans", sans-serif';
        const afterMainY = drawPosterCenteredLines(
            ctx,
            wrapPosterLines(ctx, primaryFoot, maxTextW, 2),
            1392,
            52,
            ctx.font,
            colors.accent,
            W * 0.5,
            colors.isLight
        );

        const yearRange = country.firstYear && country.lastYear && country.firstYear !== country.lastYear
            ? `${country.firstYear}–${country.lastYear}`
            : (country.lastYear ? `Visited ${country.lastYear}` : 'Explored');
        const subFoot = `${(country.visits || 0).toLocaleString()} ${(country.visits || 0) === 1 ? 'visit' : 'visits'} · ${yearRange}`;
        ctx.font = '500 31px "DM Sans", sans-serif';
        const afterSubY = drawPosterCenteredLines(
            ctx,
            [subFoot],
            afterMainY + 12,
            40,
            ctx.font,
            colors.inkMuted,
            W * 0.5,
            colors.isLight
        );

        // Centered dot-separated state tokens (matching drawKineticFooter token rows in script.js!)
        if (states.length > 0) {
            const shown = states.slice(0, 11).map((s) => s.name);
            if (states.length > 11) shown.push(`+${states.length - 11} more`);
            const row1 = shown.slice(0, 4).join('   ·   ');
            const row2 = shown.slice(4, 8).join('   ·   ');
            const row3 = shown.slice(8, 12).join('   ·   ');
            const tokenRows = [row1, row2, row3]
                .filter(Boolean)
                .map((r) => {
                    ctx.font = '600 24px "JetBrains Mono", monospace';
                    return truncateText(ctx, r, maxTextW);
                });
            drawPosterCenteredLines(
                ctx,
                tokenRows,
                afterSubY + 34,
                42,
                '600 24px "JetBrains Mono", monospace',
                colors.inkMuted,
                W * 0.5,
                colors.isLight
            );
        }

        // 6. Bottom branding wordmark — identical to every other 9:16 poster
        drawPosterWordmarkFooter(ctx, W, H, colors);
    }

    function extractPassportYear(dataset = {}) {
        const direct = Number.parseInt(String(dataset.year ?? ''), 10);
        if (Number.isInteger(direct) && direct >= 1995 && direct <= 2100) {
            return direct;
        }
        if (typeof dataset.periodLabel === 'string') {
            const match = dataset.periodLabel.match(/\b(199\d|20\d{2}|2100)\b/);
            if (match) {
                const parsed = Number.parseInt(match[1], 10);
                if (Number.isInteger(parsed) && parsed >= 1995 && parsed <= 2100) {
                    return parsed;
                }
            }
        }
        return null;
    }

    function buildLeaderboardQrUrl(dataset = {}) {
        let origin = 'https://mytravelrecap.com';
        try {
            if (typeof window !== 'undefined' && window.location && /^https?:$/i.test(window.location.protocol)) {
                origin = window.location.origin;
            }
        } catch (_) { /* fallback */ }

        const url = new URL('/leaderboard', origin);
        const entryId = Number(dataset.leaderboardId || dataset.entryId || dataset.id);
        if (Number.isInteger(entryId) && entryId > 0) {
            url.searchParams.set('userId', String(entryId));
        } else if (dataset.holderName && dataset.holderName !== 'Global Traveler' && dataset.holderName !== 'GLOBAL TRAVELER') {
            url.searchParams.set('search', String(dataset.holderName).trim().slice(0, 40));
        }
        const passportYear = extractPassportYear(dataset);
        if (passportYear) {
            url.searchParams.set('year', String(passportYear));
        }
        return url.toString();
    }

    function drawOctagonPath(ctx, x, y, w, h, cut) {
        const c = Math.min(cut, w * 0.25, h * 0.25);
        ctx.beginPath();
        ctx.moveTo(x + c, y);
        ctx.lineTo(x + w - c, y);
        ctx.lineTo(x + w, y + c);
        ctx.lineTo(x + w, y + h - c);
        ctx.lineTo(x + w - c, y + h);
        ctx.lineTo(x + c, y + h);
        ctx.lineTo(x, y + h - c);
        ctx.lineTo(x, y + c);
        ctx.closePath();
    }

    function traceNotchedPassbookPath(ctx, x, y, w, h, r, notchY, notchR) {
        const nr = Math.max(0, notchR || 0);
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.lineTo(x + w - r, y);
        ctx.quadraticCurveTo(x + w, y, x + w, y + r);
        if (nr > 0) {
            ctx.lineTo(x + w, notchY - nr);
            ctx.arc(x + w, notchY, nr, -Math.PI / 2, Math.PI / 2, true);
        }
        ctx.lineTo(x + w, y + h - r);
        ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
        ctx.lineTo(x + r, y + h);
        ctx.quadraticCurveTo(x, y + h, x, y + h - r);
        if (nr > 0) {
            ctx.lineTo(x, notchY + nr);
            ctx.arc(x, notchY, nr, Math.PI / 2, -Math.PI / 2, true);
        }
        ctx.lineTo(x, y + r);
        ctx.quadraticCurveTo(x, y, x + r, y);
        ctx.closePath();
    }

    function drawMiniAirplane(ctx, x, y, size, angleRad, color) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angleRad || 0);
        ctx.fillStyle = color;
        const s = size / 24;
        ctx.beginPath();
        ctx.moveTo(12 * s, 0);
        ctx.lineTo(5 * s, -2.2 * s);
        ctx.lineTo(-2 * s, -10.5 * s);
        ctx.lineTo(-5 * s, -10.5 * s);
        ctx.lineTo(-1.2 * s, -2.2 * s);
        ctx.lineTo(-7.8 * s, -2.0 * s);
        ctx.lineTo(-10.5 * s, -5.5 * s);
        ctx.lineTo(-12.5 * s, -5.5 * s);
        ctx.lineTo(-10.5 * s, 0);
        ctx.lineTo(-12.5 * s, 5.5 * s);
        ctx.lineTo(-10.5 * s, 5.5 * s);
        ctx.lineTo(-7.8 * s, 2.0 * s);
        ctx.lineTo(-1.2 * s, 2.2 * s);
        ctx.lineTo(-5 * s, 10.5 * s);
        ctx.lineTo(-2 * s, 10.5 * s);
        ctx.lineTo(5 * s, 2.2 * s);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
    }

    function drawEntryArrowBox(ctx, x, y, size, color) {
        ctx.save();
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.6;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        const r = size * 0.16;
        // Open-left rounded bracket box
        ctx.beginPath();
        ctx.moveTo(x + size * 0.25, y);
        ctx.lineTo(x + size - r, y);
        ctx.quadraticCurveTo(x + size, y, x + size, y + r);
        ctx.lineTo(x + size, y + size - r);
        ctx.quadraticCurveTo(x + size, y + size, x + size - r, y + size);
        ctx.lineTo(x + size * 0.25, y + size);
        ctx.stroke();
        // Entry arrow pointing right into box
        const midY = y + size * 0.5;
        ctx.beginPath();
        ctx.moveTo(x - size * 0.08, midY);
        ctx.lineTo(x + size * 0.68, midY);
        ctx.moveTo(x + size * 0.44, midY - size * 0.22);
        ctx.lineTo(x + size * 0.68, midY);
        ctx.lineTo(x + size * 0.44, midY + size * 0.22);
        ctx.stroke();
        ctx.restore();
    }

    function drawFivePointStar(ctx, cx, cy, outerR, innerR, color) {
        ctx.save();
        ctx.fillStyle = color;
        ctx.beginPath();
        for (let i = 0; i < 10; i++) {
            const rad = (i * Math.PI) / 5 - Math.PI / 2;
            const r = i % 2 === 0 ? outerR : innerR;
            const px = cx + Math.cos(rad) * r;
            const py = cy + Math.sin(rad) * r;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.restore();
    }

    function drawCurvedArcText(ctx, text, cx, cy, radius, startAngle, endAngle, font, color) {
        const chars = String(text || '').split('');
        if (!chars.length) return;
        ctx.save();
        ctx.font = font;
        ctx.fillStyle = color;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const step = chars.length > 1 ? (endAngle - startAngle) / (chars.length - 1) : 0;
        chars.forEach((ch, idx) => {
            const angle = startAngle + idx * step;
            ctx.save();
            ctx.translate(cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius);
            ctx.rotate(angle + Math.PI / 2);
            ctx.fillText(ch, 0, 0);
            ctx.restore();
        });
        ctx.restore();
    }

    const VERIFIED_SEAL_IMAGE_CANDIDATES = [
        '/assets/aistudio/1797185267744_087a4c48.png',
        '/public/assets/aistudio/1797185267744_087a4c48.png'
    ];
    let verifiedSealImgCache = null;
    let verifiedSealImgPromise = null;

    const PASSPORT_TEMPLATE_IMAGE_CANDIDATES = [
        '/assets/aistudio/Gemini_Generated_Image_8wh3z78wh3z78wh3_7c17fd84.png',
        '/public/assets/aistudio/Gemini_Generated_Image_8wh3z78wh3z78wh3_7c17fd84.png'
    ];
    let passportTemplateImgCache = null;
    let passportTemplateImgPromise = null;

    function loadImageFromCandidates(candidates, getCache, setCache, getPromise, setPromise) {
        const cached = getCache();
        if (cached && cached.complete && cached.naturalWidth > 0) {
            return Promise.resolve(cached);
        }
        const existingPromise = getPromise();
        if (existingPromise) return existingPromise;
        if (typeof Image === 'undefined') return Promise.resolve(null);

        const p = new Promise((resolve) => {
            let idx = 0;
            const tryNext = () => {
                if (idx >= candidates.length) {
                    setPromise(null);
                    resolve(null);
                    return;
                }
                const img = new Image();
                img.decoding = 'async';
                img.onload = () => {
                    setCache(img);
                    resolve(img);
                };
                img.onerror = () => {
                    idx += 1;
                    tryNext();
                };
                img.src = candidates[idx];
            };
            tryNext();
        });
        setPromise(p);
        return p;
    }

    function loadVerifiedSealImage() {
        return loadImageFromCandidates(
            VERIFIED_SEAL_IMAGE_CANDIDATES,
            () => verifiedSealImgCache,
            (img) => { verifiedSealImgCache = img; },
            () => verifiedSealImgPromise,
            (p) => { verifiedSealImgPromise = p; }
        );
    }

    function loadPassportTemplateImage() {
        return loadImageFromCandidates(
            PASSPORT_TEMPLATE_IMAGE_CANDIDATES,
            () => passportTemplateImgCache,
            (img) => { passportTemplateImgCache = img; },
            () => passportTemplateImgPromise,
            (p) => { passportTemplateImgPromise = p; }
        );
    }

    // Start preloading the passport template & Verified Traveler seal in browser environments
    if (typeof window !== 'undefined' && typeof Image !== 'undefined') {
        loadPassportTemplateImage();
        loadVerifiedSealImage();
    }

    function createSeededRng(seedInput) {
        let a = (Number(seedInput) >>> 0) || ((Math.floor(Math.random() * 0x7fffffff) ^ Date.now()) >>> 0) || 1337;
        return function nextRand() {
            a = (a + 0x6D2B79F5) >>> 0;
            let t = Math.imul(a ^ (a >>> 15), 1 | a);
            t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    }

    function shuffleWithRng(arr, rng) {
        const out = arr.slice();
        for (let i = out.length - 1; i > 0; i--) {
            const j = Math.floor(rng() * (i + 1));
            const tmp = out[i];
            out[i] = out[j];
            out[j] = tmp;
        }
        return out;
    }

    function drawArchedCrestPath(ctx, x, y, w, h, arch) {
        const a = Math.min(arch, h * 0.22);
        ctx.beginPath();
        ctx.moveTo(x + 12, y + a);
        ctx.quadraticCurveTo(x + w / 2, y - a * 0.55, x + w - 12, y + a);
        ctx.quadraticCurveTo(x + w, y + a + 4, x + w, y + a + 14);
        ctx.lineTo(x + w, y + h - a - 14);
        ctx.quadraticCurveTo(x + w, y + h - a - 4, x + w - 12, y + h - a);
        ctx.quadraticCurveTo(x + w / 2, y + h + a * 0.55, x + 12, y + h - a);
        ctx.quadraticCurveTo(x, y + h - a - 4, x, y + h - a - 14);
        ctx.lineTo(x, y + a + 14);
        ctx.quadraticCurveTo(x, y + a + 4, x + 12, y + a);
        ctx.closePath();
    }

    function drawHexagonStampPath(ctx, x, y, w, h, peak) {
        const p = Math.min(peak, h * 0.24);
        ctx.beginPath();
        ctx.moveTo(x + w / 2, y);
        ctx.lineTo(x + w - 4, y + p);
        ctx.lineTo(x + w - 4, y + h - p);
        ctx.lineTo(x + w / 2, y + h);
        ctx.lineTo(x + 4, y + h - p);
        ctx.lineTo(x + 4, y + p);
        ctx.closePath();
    }

    function drawHorizontalHexPath(ctx, x, y, w, h, inset) {
        const c = Math.min(inset, w * 0.22);
        ctx.beginPath();
        ctx.moveTo(x + c, y);
        ctx.lineTo(x + w - c, y);
        ctx.lineTo(x + w, y + h / 2);
        ctx.lineTo(x + w - c, y + h);
        ctx.lineTo(x + c, y + h);
        ctx.lineTo(x, y + h / 2);
        ctx.closePath();
    }

    function drawRegularPolygonPath(ctx, cx, cy, rx, ry, sides, startAngle) {
        ctx.beginPath();
        for (let i = 0; i < sides; i++) {
            const ang = startAngle + (i * Math.PI * 2) / sides;
            const px = cx + Math.cos(ang) * rx;
            const py = cy + Math.sin(ang) * ry;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
        }
        ctx.closePath();
    }

    function drawScallopedCirclePath(ctx, cx, cy, baseR, waves, amp) {
        const steps = waves * 8;
        ctx.beginPath();
        for (let i = 0; i <= steps; i++) {
            const ang = (i * Math.PI * 2) / steps;
            const r = baseR + Math.sin(ang * waves) * amp;
            const px = cx + Math.cos(ang) * r;
            const py = cy + Math.sin(ang) * r;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
        }
        ctx.closePath();
    }

    function drawNotchedTicketRectPath(ctx, x, y, w, h, cut) {
        const c = Math.min(cut, w * 0.16, h * 0.22);
        ctx.beginPath();
        ctx.moveTo(x + c, y);
        ctx.lineTo(x + w - c, y);
        ctx.arc(x + w, y, c, Math.PI, Math.PI * 0.5, true);
        ctx.lineTo(x + w, y + h - c);
        ctx.arc(x + w, y + h, c, -Math.PI * 0.5, Math.PI, true);
        ctx.lineTo(x + c, y + h);
        ctx.arc(x, y + h, c, 0, -Math.PI * 0.5, true);
        ctx.lineTo(x, y + c);
        ctx.arc(x, y, c, Math.PI * 0.5, 0, true);
        ctx.closePath();
    }

    function drawParallelogramPath(ctx, x, y, w, h, skew) {
        const s = Math.min(skew, w * 0.16);
        ctx.beginPath();
        ctx.moveTo(x + s, y);
        ctx.lineTo(x + w, y);
        ctx.lineTo(x + w - s, y + h);
        ctx.lineTo(x, y + h);
        ctx.closePath();
    }

    function drawShieldCrestPath(ctx, x, y, w, h) {
        ctx.beginPath();
        ctx.moveTo(x + 8, y);
        ctx.lineTo(x + w - 8, y);
        ctx.quadraticCurveTo(x + w, y, x + w, y + 10);
        ctx.lineTo(x + w, y + h * 0.58);
        ctx.quadraticCurveTo(x + w * 0.94, y + h * 0.86, x + w / 2, y + h);
        ctx.quadraticCurveTo(x + w * 0.06, y + h * 0.86, x, y + h * 0.58);
        ctx.lineTo(x, y + 10);
        ctx.quadraticCurveTo(x, y, x + 8, y);
        ctx.closePath();
    }

    function drawGeometricDiamondPath(ctx, x, y, w, h, bevel) {
        const b = Math.min(bevel, w * 0.14, h * 0.14);
        ctx.beginPath();
        ctx.moveTo(x + w / 2 - b, y);
        ctx.lineTo(x + w / 2 + b, y);
        ctx.lineTo(x + w, y + h / 2 - b);
        ctx.lineTo(x + w, y + h / 2 + b);
        ctx.lineTo(x + w / 2 + b, y + h);
        ctx.lineTo(x + w / 2 - b, y + h);
        ctx.lineTo(x, y + h / 2 + b);
        ctx.lineTo(x, y + h / 2 - b);
        ctx.closePath();
    }

    function drawStampGeometryOutline(ctx, shapeType, sw, sh, inset) {
        const w = Math.max(40, sw - inset * 2);
        const h = Math.max(36, sh - inset * 2);
        const x = -w / 2;
        const y = -h / 2;
        const minDim = Math.min(w, h);

        switch (shapeType) {
            case 'circle':
                ctx.beginPath();
                ctx.arc(0, 0, minDim * 0.49, 0, Math.PI * 2);
                break;
            case 'scalloped_circle':
                drawScallopedCirclePath(ctx, 0, 0, minDim * 0.46, 20, inset === 0 ? 3.2 : 1.6);
                break;
            case 'oval':
                ctx.beginPath();
                ctx.ellipse(0, 0, w * 0.49, h * 0.44, 0, 0, Math.PI * 2);
                break;
            case 'rounded_rect':
                roundRect(ctx, x, y + 4, w, h - 8, Math.max(6, 13 - inset * 0.5));
                break;
            case 'chamfered_octagon':
                drawOctagonPath(ctx, x, y + 3, w, h - 6, Math.max(8, 22 - inset * 0.6));
                break;
            case 'hex_vertical':
                drawHexagonStampPath(ctx, x, y + 1, w, h - 2, Math.max(10, 24 - inset * 0.6));
                break;
            case 'hex_horizontal':
                drawHorizontalHexPath(ctx, x, y + 5, w, h - 10, Math.max(10, 26 - inset * 0.6));
                break;
            case 'arched_crest':
                drawArchedCrestPath(ctx, x + 2, y + 5, w - 4, h - 10, Math.max(8, 18 - inset * 0.4));
                break;
            case 'notched_ticket':
                drawNotchedTicketRectPath(ctx, x, y + 4, w, h - 8, Math.max(6, 15 - inset * 0.5));
                break;
            case 'parallelogram':
                drawParallelogramPath(ctx, x, y + 8, w, h - 16, Math.max(8, 20 - inset * 0.5));
                break;
            case 'shield':
                drawShieldCrestPath(ctx, x + 4, y + 2, w - 8, h - 4);
                break;
            case 'beveled_diamond':
                drawGeometricDiamondPath(ctx, x + 2, y + 1, w - 4, h - 2, Math.max(10, 22 - inset * 0.5));
                break;
            case 'pentagon':
                drawRegularPolygonPath(ctx, 0, 4, w * 0.48, h * 0.48, 5, -Math.PI / 2);
                break;
            case 'heptagon':
                drawRegularPolygonPath(ctx, 0, 2, minDim * 0.50, minDim * 0.49, 7, -Math.PI / 2);
                break;
            default:
                roundRect(ctx, x, y + 6, w, h - 12, 8);
                break;
        }
    }

    function drawGeometricMotif(ctx, motifType, x, y, size, color) {
        ctx.save();
        ctx.strokeStyle = color;
        ctx.fillStyle = color;
        ctx.lineWidth = 1.5;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        if (motifType === 'plane') {
            drawMiniAirplane(ctx, x, y, size, -0.25, color);
        } else if (motifType === 'star') {
            drawFivePointStar(ctx, x, y, size * 0.42, size * 0.18, color);
        } else if (motifType === 'chevrons') {
            for (let i = -1; i <= 1; i++) {
                const ox = x + i * (size * 0.28);
                ctx.beginPath();
                ctx.moveTo(ox - size * 0.14, y - size * 0.24);
                ctx.lineTo(ox + size * 0.1, y);
                ctx.lineTo(ox - size * 0.14, y + size * 0.24);
                ctx.stroke();
            }
        } else if (motifType === 'diamond_dot') {
            const r = size * 0.34;
            ctx.beginPath();
            ctx.moveTo(x, y - r);
            ctx.lineTo(x + r, y);
            ctx.lineTo(x, y + r);
            ctx.lineTo(x - r, y);
            ctx.closePath();
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(x, y, r * 0.32, 0, Math.PI * 2);
            ctx.fill();
        } else if (motifType === 'entry_box') {
            drawEntryArrowBox(ctx, x - size * 0.42, y - size * 0.42, size * 0.84, color);
        } else {
            // Geometric compass cross
            const r = size * 0.36;
            ctx.beginPath();
            ctx.arc(x, y, r * 0.72, 0, Math.PI * 2);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(x - r, y);
            ctx.lineTo(x + r, y);
            ctx.moveTo(x, y - r);
            ctx.lineTo(x, y + r);
            ctx.stroke();
        }
        ctx.restore();
    }

    const RANDOM_STAMP_SHAPES = [
        'rounded_rect',
        'circle',
        'oval',
        'chamfered_octagon',
        'hex_vertical',
        'hex_horizontal',
        'scalloped_circle',
        'arched_crest',
        'notched_ticket',
        'parallelogram',
        'shield',
        'beveled_diamond',
        'pentagon',
        'heptagon'
    ];

    const RANDOM_STAMP_MOTIFS = ['plane', 'star', 'chevrons', 'diamond_dot', 'entry_box', 'compass'];
    const RANDOM_STAMP_PHRASES = ['ARRIVED', 'ADMITTED', 'ENTRY', 'CLEARED', 'VISIT PASS', 'BORDER PASS', 'ENTERED'];

    /**
     * Draws one randomized geometry-based rubber-inked immigration stamp.
     * Every stamp receives a randomized geometric silhouette, inner frame pattern,
     * geometric motif, tilt angle, subtle jitter, and authentic hand-inked speckling.
     */
    function drawCountryPassportStamp(ctx, country, cx, cy, cellW, cellH, idx, inkColor, paperBg, shapeType, rng) {
        const rand = typeof rng === 'function' ? rng : Math.random;
        const chosenShape = shapeType || RANDOM_STAMP_SHAPES[Math.floor(rand() * RANDOM_STAMP_SHAPES.length)];
        const tiltDeg = (rand() * 20 - 10) * (idx % 2 === 0 ? 1 : -1) * 0.85;
        const jitterX = (rand() - 0.5) * 8;
        const jitterY = (rand() - 0.5) * 8;
        const borderVariant = Math.floor(rand() * 4); // 0: solid double, 1: dashed inner, 2: dotted inner, 3: bold outer + ticks
        const motif = RANDOM_STAMP_MOTIFS[Math.floor(rand() * RANDOM_STAMP_MOTIFS.length)];
        const phrase = RANDOM_STAMP_PHRASES[Math.floor(rand() * RANDOM_STAMP_PHRASES.length)];
        const inkAlpha = 0.86 + rand() * 0.12;

        const compact = cellW < 185 || cellH < 130;
        const code = (country.code || 'WLD').toUpperCase();
        const countryName = (country.name || code).toUpperCase();
        const dateLabel = country.lastYear
            ? (country.firstYear && country.firstYear !== country.lastYear ? `${country.firstYear}–${country.lastYear}` : `YEAR ${country.lastYear}`)
            : (country.visits ? `${country.visits} ${country.visits === 1 ? 'VISIT' : 'VISITS'}` : 'STAMPED');

        ctx.save();
        ctx.translate(cx + jitterX, cy + jitterY);
        ctx.rotate((tiltDeg * Math.PI) / 180);
        ctx.globalAlpha = inkAlpha;

        const sw = cellW - 8;
        const sh = cellH - 8;

        // 1. Outer geometric silhouette fill & crisp rubber stroke
        ctx.fillStyle = toRgba(inkColor, 0.048);
        ctx.strokeStyle = inkColor;
        drawStampGeometryOutline(ctx, chosenShape, sw, sh, 0);
        ctx.fill();
        ctx.lineWidth = borderVariant === 3 ? 3.2 : 2.7;
        ctx.stroke();

        // 2. Inner geometric border frame (varied solid / dashed / dotted)
        ctx.save();
        drawStampGeometryOutline(ctx, chosenShape, sw, sh, 6.5);
        ctx.lineWidth = 1.2;
        if (borderVariant === 1) {
            ctx.setLineDash([5, 3.5]);
        } else if (borderVariant === 2) {
            ctx.setLineDash([2, 3.5]);
        }
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();

        // Determine safe inner text width depending on geometric silhouette
        const isCircular = chosenShape === 'circle' || chosenShape === 'scalloped_circle' || chosenShape === 'heptagon';
        const isNarrowTip = chosenShape === 'beveled_diamond' || chosenShape === 'pentagon' || chosenShape === 'shield';
        const safeW = isCircular
            ? Math.min(sw, sh) * 0.72
            : (isNarrowTip ? sw * 0.64 : sw * 0.78);
        const safeH = isCircular ? Math.min(sw, sh) * 0.76 : sh * 0.78;

        // Optional radial arc caption for circular geometric seals
        if (chosenShape === 'circle' || chosenShape === 'scalloped_circle') {
            const r = Math.min(sw, sh) * 0.46;
            drawCurvedArcText(
                ctx,
                `${countryName.slice(0, 12)} • ${code}`,
                0,
                0,
                r - 15,
                -Math.PI * 0.86,
                -Math.PI * 0.14,
                `700 ${compact ? 9 : 11}px "Plus Jakarta Sans", sans-serif`,
                inkColor
            );
        }

        // Optional geometric center rule lines (horizontal band framing the date)
        const bandHalfW = safeW * 0.47;
        const bandTopY = -safeH * 0.10;
        const bandBotY = safeH * 0.22;
        if (borderVariant !== 2) {
            ctx.beginPath();
            ctx.moveTo(-bandHalfW, bandTopY);
            ctx.lineTo(bandHalfW, bandTopY);
            ctx.moveTo(-bandHalfW, bandBotY);
            ctx.lineTo(bandHalfW, bandBotY);
            ctx.lineWidth = 1.15;
            ctx.strokeStyle = toRgba(inkColor, 0.72);
            ctx.stroke();
        }

        // Country Flag centered in upper half
        const flagH = Math.min(compact ? 17 : 22, Math.max(13, Math.round(safeH * 0.19)));
        const flagW = Math.round(flagH * 1.5);
        const flagY = (chosenShape === 'circle' || chosenShape === 'scalloped_circle')
            ? -flagH - 13
            : -safeH * 0.45;
        drawFlagSafe(ctx, code, -flagW / 2, flagY, flagW, flagH, 3);

        // Country Name / Code label (for non-circular shapes)
        ctx.fillStyle = inkColor;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        if (chosenShape !== 'circle' && chosenShape !== 'scalloped_circle') {
            ctx.font = `700 ${compact ? 10 : 12.5}px "Plus Jakarta Sans", sans-serif`;
            const titleText = isNarrowTip ? `${countryName}` : `${countryName} • ${code}`;
            ctx.fillText(truncateText(ctx, titleText, safeW - 8), 0, flagY + flagH + (compact ? 9 : 12));
        }

        // Primary Year / Visits stamp line inside central band
        const dateY = (bandTopY + bandBotY) / 2 + 1;
        ctx.font = `800 ${compact ? 13 : 16.5}px "JetBrains Mono", monospace`;
        ctx.fillText(truncateText(ctx, dateLabel, safeW - 10), 0, dateY);

        // Flanking tiny geometric stars on wider oval / polygon shapes
        if (!isNarrowTip && !isCircular && bandHalfW > 48) {
            drawFivePointStar(ctx, -bandHalfW + 5, dateY, compact ? 3.8 : 4.8, compact ? 1.6 : 2.1, inkColor);
            drawFivePointStar(ctx, bandHalfW - 5, dateY, compact ? 3.8 : 4.8, compact ? 1.6 : 2.1, inkColor);
        }

        // Bottom geometric motif + customs status word
        const footerY = safeH * 0.36;
        const motifSize = compact ? 14 : 17;
        ctx.font = `700 ${compact ? 9.5 : 11.5}px "Plus Jakarta Sans", sans-serif`;
        const phraseW = ctx.measureText(phrase).width;
        const hasSideMotif = safeW > phraseW + motifSize + 20 && !isNarrowTip;
        if (hasSideMotif) {
            const totalFootW = motifSize + 7 + phraseW;
            drawGeometricMotif(ctx, motif, -totalFootW / 2 + motifSize / 2, footerY, motifSize, inkColor);
            ctx.textAlign = 'left';
            ctx.fillText(phrase, -totalFootW / 2 + motifSize + 7, footerY + 0.5);
        } else {
            drawGeometricMotif(ctx, motif, 0, footerY - (compact ? 4 : 5), motifSize * 0.85, inkColor);
            ctx.textAlign = 'center';
            ctx.fillText(phrase, 0, footerY + (compact ? 9 : 11));
        }

        // Authentic randomized rubber-stamp ink distress specks
        ctx.fillStyle = paperBg;
        ctx.globalAlpha = 0.28;
        for (let k = 0; k < 8; k++) {
            const dx = (rand() - 0.5) * sw * 0.72;
            const dy = (rand() - 0.5) * sh * 0.68;
            ctx.fillRect(dx, dy, 2.2 + rand() * 2.2, 1.4 + rand() * 1.2);
        }
        ctx.globalAlpha = 1;
        ctx.restore();
    }

    function drawPassportBarcode(ctx, seedText, x, y, w, h, color) {
        const str = String(seedText || 'MYTRAVELRECAP001');
        let hash = 2166136261;
        for (let i = 0; i < str.length; i++) {
            hash ^= str.charCodeAt(i);
            hash = Math.imul(hash, 16777619);
        }
        const nextBit = () => {
            hash ^= hash << 13;
            hash ^= hash >>> 17;
            hash ^= hash << 5;
            return (hash >>> 0);
        };

        ctx.save();
        ctx.fillStyle = color;

        // Guard bars on left & right (classic passport PDF417/Code128 hybrid feel)
        ctx.fillRect(x, y, 7, h);
        ctx.fillRect(x + 11, y, 3, h);
        ctx.fillRect(x + w - 7, y, 7, h);
        ctx.fillRect(x + w - 14, y, 3, h);

        // Inner high-density matrix barcode columns
        const innerX = x + 20;
        const innerW = w - 40;
        const cols = Math.floor(innerW / 7);
        const rows = 7;
        const cellW = innerW / cols;
        const cellH = h / rows;

        for (let c = 0; c < cols; c++) {
            if (c % 6 === 0) {
                // Full vertical framing bar every 6 columns for clean barcode rhythm
                ctx.fillRect(innerX + c * cellW, y, Math.max(2.5, cellW * 0.55), h);
                continue;
            }
            const colBits = nextBit();
            for (let r = 0; r < rows; r++) {
                if (((colBits >>> r) & 1) === 1) {
                    ctx.fillRect(innerX + c * cellW, y + r * cellH, Math.ceil(cellW * 0.85), Math.ceil(cellH));
                }
            }
        }
        ctx.restore();
    }

    function formatSignatureName(fullName) {
        const clean = String(fullName || 'Global Traveler').trim().replace(/\s+/g, ' ');
        const parts = clean.split(' ').filter(Boolean);
        if (parts.length >= 2) {
            return `${parts[0][0].toUpperCase()}. ${parts.slice(1).join(' ')}`.slice(0, 22);
        }
        return clean.slice(0, 22);
    }

    function drawCoverImage(ctx, img, x, y, w, h) {
        const iw = img.naturalWidth || img.width || 1;
        const ih = img.naturalHeight || img.height || 1;
        const scale = Math.max(w / iw, h / ih);
        const drawW = iw * scale;
        const drawH = ih * scale;
        const dx = x + (w - drawW) / 2;
        const dy = y + (h - drawH) / 2;
        ctx.drawImage(img, dx, dy, drawW, drawH);
    }

    function getTravelerInitials(fullName) {
        const parts = String(fullName || 'GT')
            .trim()
            .replace(/[^A-Za-z0-9\s]/g, ' ')
            .split(/\s+/)
            .filter(Boolean);
        if (parts.length >= 2) {
            return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
        }
        if (parts.length === 1) {
            return parts[0].slice(0, 2).toUpperCase();
        }
        return 'TR';
    }

    /**
     * 3. DIGITAL PASSPORT PASSBOOK — 9:16 LUXURY TEMPLATE (1080x1920)
     * Uses the bespoke gold-and-navy guilloché notched passbook template:
     *  - Top navy guilloché banner with baked-in gold airplane icon + mytravelrecap.com wordmark & calendar year imprint
     *  - Upper-left framed Google profile portrait photo with the Verified Traveler seal stamped over its bottom-right corner
     *  - Clean 2-column traveler stats & blue-ink cursive signature
     *  - Baked-in metallic gold perforated ribbon seam with "<YEAR> ENTRY & VISA RECORD"
     *  - Randomized geometric rubber-inked customs stamps across 14 polygon & circular silhouettes
     *  - Scannable QR code (opens exact user stats via /leaderboard?userId=<id>) + barcode + ICAO MRZ + bottom gold tab
     */
    function drawDigitalPassportCard(ctx, W, H, dataset, _theme) {
        const countries = Array.isArray(dataset.countries) ? dataset.countries : [];
        const totalStates = typeof dataset.totalStates === 'number'
            ? dataset.totalStates
            : countries.reduce((s, c) => s + (c.stateCount || 0), 0);
        const totalKm = Math.round(dataset.totalDistanceKm || 0).toLocaleString();
        const totalVisits = typeof dataset.totalVisits === 'number' ? dataset.totalVisits : 0;
        const totalTrips = typeof dataset.totalTrips === 'number' ? dataset.totalTrips : 0;
        const holderName = (dataset.holderName || 'Global Traveler').trim() || 'Global Traveler';
        const entryId = Number(dataset.leaderboardId || dataset.entryId || dataset.id) || null;
        const passportYear = extractPassportYear(dataset);
        const docDigits = entryId
            ? `92${String(entryId).padStart(6, '0')}`
            : `92${String(countries.length).padStart(2, '0')}${String(totalStates).padStart(2, '0')}${String(passportYear || new Date().getFullYear()).slice(-2)}`;
        const qrUrl = dataset.qrUrl || buildLeaderboardQrUrl(dataset);
        const stampRng = createSeededRng(dataset.stampSeed != null ? dataset.stampSeed : (Math.floor(Math.random() * 0x7fffffff) ^ Date.now()));

        const primaryCountry = countries[0] || null;
        const primaryCode = (primaryCountry && primaryCountry.code ? primaryCountry.code : 'WLD').toUpperCase();
        const primaryName = (primaryCountry && primaryCountry.name ? primaryCountry.name : 'WORLDWIDE').toUpperCase();

        const cardPaper = '#FAF6EC';
        const navyTop = '#1B365A';
        const navyBottom = '#142946';
        const goldMain = '#C6A258';
        const goldLight = '#E2C47F';
        const goldText = '#DFC078';
        const inkDark = '#181A1F';
        const inkMuted = '#5B554C';
        const signatureBlue = '#1D4E89';

        const innerL = 114;
        const innerR = 966;
        const centerX = W / 2; // 540

        ctx.save();

        // 1. BESPOKE PASSPORT TEMPLATE BACKGROUND (exact 9:16 1080x1920)
        const templateImg = dataset.passportTemplateImage || passportTemplateImgCache;
        const hasTemplate = Boolean(templateImg && templateImg.complete && templateImg.naturalWidth > 0);
        if (hasTemplate) {
            ctx.drawImage(templateImg, 0, 0, W, H);
        } else {
            // Graceful vector fallback if template image hasn't finished loading yet
            const bgGrad = ctx.createRadialGradient(W * 0.5, H * 0.44, 140, W * 0.5, H * 0.5, H * 0.72);
            bgGrad.addColorStop(0, '#FDFBF5');
            bgGrad.addColorStop(1, '#EFE9DC');
            ctx.fillStyle = bgGrad;
            ctx.fillRect(0, 0, W, H);

            const cardX = 52;
            const cardY = 63;
            const cardW = W - 104;
            const cardH = H - 126;
            const notchY = 965;
            traceNotchedPassbookPath(ctx, cardX, cardY, cardW, cardH, 36, notchY, 28);
            ctx.fillStyle = cardPaper;
            ctx.fill();

            ctx.save();
            traceNotchedPassbookPath(ctx, cardX, cardY, cardW, cardH, 36, notchY, 28);
            ctx.clip();
            const headerGrad = ctx.createLinearGradient(cardX, cardY, cardX, 443);
            headerGrad.addColorStop(0, navyTop);
            headerGrad.addColorStop(1, navyBottom);
            ctx.fillStyle = headerGrad;
            ctx.fillRect(cardX, cardY, cardW, 380);
            ctx.fillStyle = goldMain;
            ctx.fillRect(cardX, 437, cardW, 6);
            ctx.fillRect(cardX, 937, cardW, 56);
            ctx.fillRect(217, 1810, 645, 74);
            ctx.strokeStyle = 'rgba(198, 162, 88, 0.55)';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(innerL, 272);
            ctx.lineTo(innerR, 272);
            ctx.moveTo(innerL, 1552);
            ctx.lineTo(innerR, 1552);
            ctx.stroke();
            ctx.restore();
        }

        // 2. TOP NAVY HEADER TEXT (aligned with baked-in gold airplane badge at x=239..299, y=158..227 & rule at y=272)
        ctx.save();
        ctx.font = '800 48px "Plus Jakarta Sans", "DM Sans", sans-serif';
        ctx.fillStyle = goldText;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.shadowColor = 'rgba(7, 15, 30, 0.35)';
        ctx.shadowBlur = 8;
        ctx.shadowOffsetY = 2;
        ctx.fillText('mytravelrecap.com', 320, 195);
        ctx.restore();

        // Sub-header Left: PASSEPORT / DIGITAL TRAVEL PASSBOOK + Country/Doc No (below gold rule y=272)
        const periodBadgeReservedW = 225;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillStyle = goldLight;
        ctx.font = '700 20px "Plus Jakarta Sans", "DM Sans", sans-serif';
        ctx.fillText('PASSEPORT / DIGITAL TRAVEL PASSBOOK', innerL, 304);

        ctx.fillStyle = '#F7F4EC';
        ctx.font = '700 20px "Plus Jakarta Sans", "DM Sans", sans-serif';
        const subDocLine = `${primaryCode} / ${primaryName}  •  DOC NO: ${docDigits}`;
        ctx.fillText(truncateText(ctx, subDocLine, innerR - innerL - periodBadgeReservedW), innerL, 344);

        // Sub-header Right: Calendar Year / Record Period imprint
        ctx.save();
        ctx.textAlign = 'right';
        ctx.textBaseline = 'top';
        ctx.fillStyle = 'rgba(226, 196, 127, 0.9)';
        ctx.font = '700 13.5px "JetBrains Mono", monospace';
        ctx.fillText(passportYear ? 'CALENDAR YEAR' : 'RECORD PERIOD', innerR, 300);
        ctx.fillStyle = '#F7F4EC';
        ctx.font = passportYear ? '800 38px "JetBrains Mono", monospace' : '800 28px "JetBrains Mono", monospace';
        ctx.fillText(passportYear ? String(passportYear) : 'ALL-TIME', innerR, 328);
        ctx.restore();

        // 3. UPPER IDENTITY SECTION: USER PROFILE PHOTO + VERIFIED SEAL STAMPED OVER PHOTO + 2-COLUMN STATS
        const photoX = 118;
        const photoY = 502;
        const photoW = 244;
        const photoH = 304;
        const photoR = 16;

        // Outer ivory passport photo mat + subtle archival drop shadow
        ctx.save();
        ctx.shadowColor = 'rgba(28, 22, 12, 0.18)';
        ctx.shadowBlur = 18;
        ctx.shadowOffsetY = 6;
        roundRect(ctx, photoX - 6, photoY - 6, photoW + 12, photoH + 12, photoR + 4);
        ctx.fillStyle = '#FDFBF4';
        ctx.fill();
        ctx.restore();

        // Outer metallic gold portrait border
        ctx.save();
        roundRect(ctx, photoX - 6, photoY - 6, photoW + 12, photoH + 12, photoR + 4);
        ctx.strokeStyle = goldMain;
        ctx.lineWidth = 2.4;
        ctx.stroke();
        ctx.restore();

        // Clipped User Profile Photo (or diplomatic monogram fallback if user hasn't signed in / disabled photo)
        const profilePhotoImg = dataset.profilePhotoImage || null;
        const hasProfilePhoto = Boolean(profilePhotoImg && profilePhotoImg.complete && profilePhotoImg.naturalWidth > 0);

        ctx.save();
        roundRect(ctx, photoX, photoY, photoW, photoH, photoR);
        ctx.clip();

        if (hasProfilePhoto) {
            drawCoverImage(ctx, profilePhotoImg, photoX, photoY, photoW, photoH);
            // Very subtle warm archival paper glaze so photo blends organically into luxury passbook
            const photoGlaze = ctx.createLinearGradient(photoX, photoY, photoX, photoY + photoH);
            photoGlaze.addColorStop(0, 'rgba(250, 246, 236, 0.03)');
            photoGlaze.addColorStop(1, 'rgba(24, 38, 62, 0.08)');
            ctx.fillStyle = photoGlaze;
            ctx.fillRect(photoX, photoY, photoW, photoH);
        } else {
            // Refined diplomatic portrait frame placeholder
            const phGrad = ctx.createLinearGradient(photoX, photoY, photoX, photoY + photoH);
            phGrad.addColorStop(0, '#EFE9DA');
            phGrad.addColorStop(1, '#E3D9C4');
            ctx.fillStyle = phGrad;
            ctx.fillRect(photoX, photoY, photoW, photoH);

            // Subtle security micro-circles inside placeholder
            ctx.strokeStyle = 'rgba(198, 162, 88, 0.25)';
            ctx.lineWidth = 1.2;
            for (let r = 36; r <= 120; r += 28) {
                ctx.beginPath();
                ctx.arc(photoX + photoW / 2, photoY + photoH * 0.44, r, 0, Math.PI * 2);
                ctx.stroke();
            }

            // Minimalist passport portrait bust silhouette
            const bustCx = photoX + photoW / 2;
            ctx.fillStyle = 'rgba(27, 54, 90, 0.16)';
            ctx.beginPath();
            ctx.arc(bustCx, photoY + 114, 42, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.ellipse(bustCx, photoY + 242, 74, 62, 0, Math.PI, 0, false);
            ctx.closePath();
            ctx.fill();

            // Crisp traveler initials monogram
            ctx.fillStyle = navyTop;
            ctx.font = '800 44px "Plus Jakarta Sans", "DM Sans", sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(getTravelerInitials(holderName), bustCx, photoY + 116);

            ctx.fillStyle = 'rgba(27, 54, 90, 0.62)';
            ctx.font = '700 11px "JetBrains Mono", monospace';
            ctx.fillText('TRAVELER PORTRAIT', bustCx, photoY + photoH - 22);
        }
        ctx.restore();

        // Fine inset gold hairline inside photo edge
        ctx.save();
        roundRect(ctx, photoX, photoY, photoW, photoH, photoR);
        ctx.strokeStyle = 'rgba(198, 162, 88, 0.5)';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.restore();

        // Subtle caption beneath portrait frame
        ctx.save();
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillStyle = inkMuted;
        ctx.font = '700 11px "JetBrains Mono", monospace';
        ctx.fillText(hasProfilePhoto ? 'VERIFIED PHOTO ID' : 'PASSBOOK HOLDER', photoX, photoY + photoH + 18);
        ctx.restore();

        // VERIFIED TRAVELER STAMP OVER THE PROFILE PHOTO (bottom-right corner of portrait)
        const sealSize = 152;
        const sealCx = photoX + photoW - 22;
        const sealCy = photoY + photoH - 18;
        const sealImg = dataset.verifiedSealImage || verifiedSealImgCache;
        if (sealImg && sealImg.complete && sealImg.naturalWidth > 0) {
            ctx.save();
            ctx.translate(sealCx, sealCy);
            ctx.rotate(-0.12);
            ctx.beginPath();
            ctx.arc(0, 0, sealSize * 0.51, 0, Math.PI * 2);
            ctx.clip();
            ctx.shadowColor = 'rgba(20, 32, 54, 0.28)';
            ctx.shadowBlur = 14;
            ctx.shadowOffsetY = 5;
            ctx.globalAlpha = 0.94;
            ctx.drawImage(sealImg, -sealSize / 2, -sealSize / 2, sealSize, sealSize);
            ctx.restore();
        } else {
            ctx.save();
            ctx.translate(sealCx, sealCy);
            ctx.rotate(-0.12);
            drawScallopedCirclePath(ctx, 0, 0, 56, 24, 3.5);
            ctx.fillStyle = 'rgba(215, 185, 119, 0.92)';
            ctx.fill();
            ctx.strokeStyle = navyBottom;
            ctx.lineWidth = 3.5;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.beginPath();
            ctx.moveTo(-14, 2);
            ctx.lineTo(-3, 13);
            ctx.lineTo(17, -11);
            ctx.stroke();
            ctx.restore();
        }

        // Right-side 2-Column Passport Data Fields
        const col1X = 408;
        const col2X = 706;
        const col1W = col2X - col1X - 24;
        const col2W = innerR - col2X;

        const drawPassField = (x, y, maxW, label, value) => {
            ctx.textAlign = 'left';
            ctx.textBaseline = 'top';
            ctx.fillStyle = inkMuted;
            ctx.font = '600 14px "Plus Jakarta Sans", "DM Sans", sans-serif';
            ctx.fillText(label, x, y);
            ctx.fillStyle = inkDark;
            ctx.font = '800 23px "Plus Jakarta Sans", "DM Sans", sans-serif';
            ctx.fillText(truncateText(ctx, value, maxW), x, y + 22);
        };

        drawPassField(col1X, 504, col1W, 'TRAVELER NAME', holderName.toUpperCase());
        drawPassField(col2X, 504, col2W, 'TRAVELER ID', entryId ? `ID #${entryId}` : `DOC #${docDigits}`);

        drawPassField(col1X, 596, col1W, 'COUNTRIES STAMPED', `${countries.length} ${countries.length === 1 ? 'COUNTRY' : 'COUNTRIES'}`);
        drawPassField(col2X, 596, col2W, 'STATES & REGIONS', `${totalStates} ${totalStates === 1 ? 'REGION' : 'REGIONS'}`);

        drawPassField(col1X, 688, col1W, passportYear ? `${passportYear} DISTANCE` : 'LIFETIME DISTANCE', `${totalKm} KM`);
        const journeyVal = totalTrips > 0
            ? `${totalTrips.toLocaleString()} TRIPS`
            : (totalVisits > 0 ? `${totalVisits.toLocaleString()} VISITS` : `ISSUED ${passportYear || new Date().getFullYear()}`);
        drawPassField(col2X, 688, col2W, 'JOURNEYS LOGGED', journeyVal);

        // Holder Signature Row
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillStyle = inkMuted;
        ctx.font = '600 14px "Plus Jakarta Sans", "DM Sans", sans-serif';
        ctx.fillText('HOLDER SIGNATURE', col1X, 798);

        const sigStartX = col1X + 186;
        const sigMaxW = innerR - sigStartX;
        ctx.fillStyle = signatureBlue;
        ctx.font = 'italic 600 36px "Snell Roundhand", "Brush Script MT", "Segoe Script", Georgia, serif';
        ctx.textBaseline = 'alphabetic';
        ctx.fillText(truncateText(ctx, formatSignatureName(holderName), sigMaxW), sigStartX + 4, 822);

        ctx.strokeStyle = '#CFC7B5';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(sigStartX, 834);
        ctx.lineTo(innerR, 834);
        ctx.stroke();

        // 4. CENTER GOLD RIBBON SEAM LABEL (centered cleanly between baked-in airplanes at x=325..759, y=937..993)
        const seamLabel = passportYear ? `${passportYear} ENTRY & VISA RECORD` : 'GLOBAL ENTRY & VISA RECORD';
        ctx.save();
        ctx.fillStyle = '#2B2112';
        ctx.font = '800 18.5px "Plus Jakarta Sans", "DM Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(truncateText(ctx, seamLabel, 404), centerX, 966);
        ctx.restore();

        // 5. LOWER VISA & COUNTRY ENTRY STAMPS COLLAGE (y = 1020 .. 1532, above baked-in rule at y = 1552)
        const stampLeft = innerL + 4;
        const stampRight = innerR - 4;
        const stampTop = 1020;
        const stampBottom = 1532;
        const stampAreaW = stampRight - stampLeft;
        const stampAreaH = stampBottom - stampTop;

        const stampInks = shuffleWithRng(
            ['#234F82', '#B83B35', '#2F7A52', '#24727D', '#6F448E', '#B85334', '#2C5AA0', '#8B314A'],
            stampRng
        );
        const shuffledShapes = shuffleWithRng(RANDOM_STAMP_SHAPES, stampRng);

        if (!countries.length) {
            ctx.fillStyle = inkMuted;
            ctx.font = 'italic 24px Georgia, serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('Upload your Google Timeline to ink your country stamps here.', centerX, stampTop + stampAreaH / 2);
        } else {
            const count = countries.length;
            const maxVisible = count <= 15 ? count : 14;
            const shown = countries.slice(0, maxVisible);
            const overflow = Math.max(0, count - shown.length);
            const totalItems = shown.length + (overflow > 0 ? 1 : 0);

            let rowCounts;
            if (totalItems <= 3) rowCounts = [totalItems];
            else if (totalItems === 4) rowCounts = [2, 2];
            else if (totalItems === 5) rowCounts = [3, 2];
            else if (totalItems === 6) rowCounts = [3, 3];
            else if (totalItems === 7) rowCounts = [4, 3];
            else if (totalItems === 8) rowCounts = [4, 4];
            else if (totalItems <= 12) {
                const r1 = Math.ceil(totalItems / 3);
                const rem = totalItems - r1;
                const r2 = Math.ceil(rem / 2);
                rowCounts = [r1, r2, rem - r2];
            } else {
                const r1 = 5;
                const r2 = 5;
                rowCounts = [r1, r2, totalItems - 10];
            }

            const numRows = rowCounts.length;
            const maxCols = Math.max(...rowCounts);
            const gapX = maxCols >= 4 ? 12 : 20;
            const gapY = numRows >= 3 ? 12 : 22;
            const cellW = Math.min(264, (stampAreaW - gapX * (maxCols - 1)) / maxCols);
            const cellH = Math.min(208, (stampAreaH - gapY * (numRows - 1)) / numRows);
            const totalGridH = numRows * cellH + (numRows - 1) * gapY;
            const startY = stampTop + Math.max(0, (stampAreaH - totalGridH) / 2);

            let cursor = 0;
            rowCounts.forEach((rc, rowIdx) => {
                const rowW = rc * cellW + (rc - 1) * gapX;
                const rowStartX = stampLeft + (stampAreaW - rowW) / 2;
                for (let colIdx = 0; colIdx < rc; colIdx++) {
                    const idx = cursor++;
                    const staggerY = ((idx % 2 === 0 ? -1 : 1) * (numRows === 2 ? 7 : 4));
                    const cxCell = rowStartX + colIdx * (cellW + gapX) + cellW / 2;
                    const cyCell = startY + rowIdx * (cellH + gapY) + cellH / 2 + staggerY;

                    if (idx < shown.length) {
                        const inkColor = stampInks[idx % stampInks.length];
                        const shapeType = shuffledShapes[idx % shuffledShapes.length];
                        const stampCountry = (passportYear && !shown[idx].lastYear)
                            ? { ...shown[idx], lastYear: passportYear }
                            : shown[idx];
                        drawCountryPassportStamp(ctx, stampCountry, cxCell, cyCell, cellW, cellH, idx, inkColor, cardPaper, shapeType, stampRng);
                    } else if (overflow > 0) {
                        ctx.save();
                        ctx.translate(cxCell, cyCell);
                        ctx.rotate(-0.08);
                        const r = Math.min(cellW, cellH) * 0.42;
                        drawScallopedCirclePath(ctx, 0, 0, r, 18, 2.8);
                        ctx.fillStyle = 'rgba(138, 92, 42, 0.06)';
                        ctx.fill();
                        ctx.strokeStyle = '#8A5C2A';
                        ctx.lineWidth = 2.4;
                        ctx.stroke();
                        ctx.fillStyle = '#8A5C2A';
                        ctx.textAlign = 'center';
                        ctx.textBaseline = 'middle';
                        ctx.font = '800 24px "Plus Jakarta Sans", sans-serif';
                        ctx.fillText(`+${overflow}`, 0, -9);
                        ctx.font = '700 11px "JetBrains Mono", monospace';
                        ctx.fillText('MORE STAMPS', 0, 14);
                        ctx.restore();
                    }
                }
            });
        }

        // 6. FOOTER VERIFICATION BAND (below baked-in lower line at y=1552, above baked-in gold tab at y=1810)
        const qrSize = 116;
        const barcodeW = 396;
        const stripGap = 30;
        const stripW = qrSize + stripGap + barcodeW;
        const stripX = centerX - stripW / 2;
        const stripY = 1582;

        // White framed box for scannable QR code
        roundRect(ctx, stripX - 6, stripY - 6, qrSize + 12, qrSize + 12, 10);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.strokeStyle = 'rgba(198, 162, 88, 0.6)';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        if (root.QRCodeCanvas && typeof root.QRCodeCanvas.drawQRCode === 'function') {
            root.QRCodeCanvas.drawQRCode(ctx, qrUrl, stripX, stripY, qrSize, {
                bg: '#FFFFFF',
                fg: '#142946',
                quietModules: 2,
                radius: 4
            });
        }

        // Passport Machine Barcode beside QR Code
        const bcX = stripX + qrSize + stripGap;
        drawPassportBarcode(ctx, `${docDigits}-${holderName}-${countries.length}`, bcX, stripY + 4, barcodeW, 74, '#14171D');

        ctx.fillStyle = inkDark;
        ctx.font = '700 14px "JetBrains Mono", monospace';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(
            entryId
                ? `SCAN QR FOR ${passportYear ? `${passportYear} ` : 'LIVE '}STATS  •  ID #${entryId}`
                : `SCAN QR FOR ${passportYear ? `${passportYear} ` : 'LIVE '}LEADERBOARD STATS`,
            bcX,
            stripY + 90
        );

        // Full-Width ICAO Machine-Readable Zone (MRZ) Line
        const cleanParts = holderName.toUpperCase().replace(/[^A-Z0-9\s]+/g, '').trim().split(/\s+/).filter(Boolean);
        const mrzSurname = (cleanParts.length > 1 ? cleanParts[cleanParts.length - 1] : (cleanParts[0] || 'TRAVELER')).slice(0, 14);
        const mrzGiven = (cleanParts.length > 1 ? cleanParts.slice(0, -1).join('<') : 'RECAP').slice(0, 14);
        const code3 = (primaryCode.length === 2 ? `${primaryCode}X` : primaryCode).slice(0, 3).padEnd(3, '<');
        const mrzBody = `P<${code3}${mrzSurname}<<${mrzGiven}`;
        const padCount = Math.max(2, 44 - mrzBody.length - docDigits.length);
        const mrzLine = `${mrzBody}${'<'.repeat(padCount)}${docDigits}`.slice(0, 44);

        ctx.fillStyle = inkDark;
        ctx.font = '600 25.5px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(mrzLine, centerX, 1736);

        // 7. BOTTOM CENTERED GOLD TAB LABEL (inside baked-in gold tab y = 1810..1884, x = 217..862)
        ctx.fillStyle = '#1D1810';
        ctx.font = '700 17px "Plus Jakarta Sans", "DM Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('mytravelrecap.com  •  CREATE YOUR DIGITAL PASSPORT', centerX, 1848);

        ctx.restore();
    }

    function renderDigitalPassportCanvas(dataset, theme, width = 1080, height = 1920) {
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) return null;
        if (width !== 1080 || height !== 1920) {
            ctx.scale(width / 1080, height / 1920);
        }
        drawDigitalPassportCard(ctx, 1080, 1920, dataset, theme);
        return canvas;
    }

    async function renderDigitalPassportCanvasAsync(dataset, theme, width = 1080, height = 1920) {
        const shouldLoadProfilePhoto = Boolean(
            dataset &&
            dataset.useProfilePhoto !== false &&
            !dataset.profilePhotoImage &&
            root.TravelAuth &&
            typeof root.TravelAuth.loadProfilePhotoImage === 'function'
        );
        const [templateImg, sealImg, profilePhotoImg] = await Promise.all([
            loadPassportTemplateImage(),
            loadVerifiedSealImage(),
            shouldLoadProfilePhoto ? root.TravelAuth.loadProfilePhotoImage() : Promise.resolve(null)
        ]);
        const enriched = {
            ...dataset,
            ...(templateImg ? { passportTemplateImage: templateImg } : {}),
            ...(sealImg ? { verifiedSealImage: sealImg } : {}),
            ...(profilePhotoImg ? { profilePhotoImage: profilePhotoImg } : {})
        };
        return renderDigitalPassportCanvas(enriched, theme, width, height);
    }

    function getCountryAdmin1FeaturesForGlobe(countryEntry, admin1GeoJSON) {
        const country = countryEntry || { name: '', code: '', states: [], points: [] };
        const visitedStates = Array.isArray(country.states) ? country.states : [];
        const countryCode = (country.code || '').toUpperCase();
        const rawAdmin1 = admin1GeoJSON && Array.isArray(admin1GeoJSON.features)
            ? admin1GeoJSON.features.filter((f) => admin1FeatureBelongsToCountry(f, country))
            : [];

        const matchedFeatures = [];
        const unmatchedFeatures = [];
        rawAdmin1.forEach((f) => {
            const match = admin1FeatureMatchesVisitedState(f, visitedStates, country.points);
            if (match) {
                matchedFeatures.push({
                    feature: f,
                    isVisited: true,
                    stateName: match.name || (f.properties && (f.properties.name || f.properties.name_en)) || '',
                    visits: match.visits || 1
                });
            } else {
                unmatchedFeatures.push({
                    feature: f,
                    isVisited: false,
                    stateName: (f.properties && (f.properties.name || f.properties.name_en)) || '',
                    visits: 0
                });
            }
        });

        let bounds = MAINLAND_BOUNDS_BY_ISO2[countryCode] ? [...MAINLAND_BOUNDS_BY_ISO2[countryCode]] : null;
        if (!bounds && rawAdmin1.length) {
            let minLng = Infinity;
            let maxLng = -Infinity;
            let minLat = Infinity;
            let maxLat = -Infinity;
            rawAdmin1.forEach((f) => {
                const b = computeFeatureBounds(f);
                if (!b || b[2] - b[0] > 180) return;
                if (b[0] < minLng) minLng = b[0];
                if (b[1] < minLat) minLat = b[1];
                if (b[2] > maxLng) maxLng = b[2];
                if (b[3] > maxLat) maxLat = b[3];
            });
            if (Number.isFinite(minLng)) {
                bounds = [minLng, minLat, maxLng, maxLat];
            }
        }

        if (!bounds) {
            let minLng = Infinity;
            let maxLng = -Infinity;
            let minLat = Infinity;
            let maxLat = -Infinity;
            const pts = [];
            if (Number.isFinite(country.lat) && Number.isFinite(country.lng)) pts.push([country.lat, country.lng]);
            visitedStates.forEach((s) => {
                if (Number.isFinite(s.lat) && Number.isFinite(s.lng)) pts.push([s.lat, s.lng]);
            });
            pts.forEach(([lat, lng]) => {
                minLng = Math.min(minLng, lng);
                maxLng = Math.max(maxLng, lng);
                minLat = Math.min(minLat, lat);
                maxLat = Math.max(maxLat, lat);
            });
            if (Number.isFinite(minLng)) {
                const pad = 4;
                bounds = [minLng - pad, minLat - pad, maxLng + pad, maxLat + pad];
            }
        }

        let centerLng = Number.isFinite(country.lng) ? country.lng : 0;
        let centerLat = Number.isFinite(country.lat) ? country.lat : 20;
        let spanDeg = 28;
        if (bounds) {
            centerLng = (bounds[0] + bounds[2]) / 2;
            centerLat = (bounds[1] + bounds[3]) / 2;
            const cosLat = Math.max(0.35, Math.cos((centerLat * Math.PI) / 180));
            const lngSpan = Math.abs(bounds[2] - bounds[0]) * cosLat;
            const latSpan = Math.abs(bounds[3] - bounds[1]);
            spanDeg = Math.max(8, Math.min(72, Math.max(lngSpan, latSpan)));
        }

        return {
            features: [...unmatchedFeatures, ...matchedFeatures],
            centerLng,
            centerLat,
            spanDeg
        };
    }

    root.CollectionShareCards = {
        loadWorldCountriesGeoJSON,
        loadAdmin1GeoJSON,
        loadVerifiedSealImage,
        loadPassportTemplateImage,
        buildLeaderboardQrUrl,
        getCountryAdmin1FeaturesForGlobe,
        drawHighlightedCountriesWorldMap,
        drawHighlightedCountryStatesMap,
        drawCountriesVisitedCard,
        drawStatesVisitedCard,
        drawDigitalPassportCard,
        renderDigitalPassportCanvas,
        renderDigitalPassportCanvasAsync
    };
})(typeof globalThis !== 'undefined' ? globalThis : (typeof self !== 'undefined' ? self : this));
