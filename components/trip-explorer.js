/**
 * Trips Story Card, Existing World Map (#map-overlay) Route + Emoji Replay Controller,
 * and 9:16 Shareable Trip & Animated Trip Replay Renderer.
 */
(function (root) {
    const MODE_META = {
        FLYING: { label: 'Flight', emoji: '✈️', dash: [7, 5], width: 3.0, isFlight: true },
        IN_TRAIN: { label: 'Train', emoji: '🚆', dash: [], width: 3.2, isFlight: false },
        IN_SUBWAY: { label: 'Subway', emoji: '🚇', dash: [], width: 2.6, isFlight: false },
        IN_TRAM: { label: 'Tram', emoji: '🚊', dash: [], width: 2.6, isFlight: false },
        IN_PASSENGER_VEHICLE: { label: 'Drive', emoji: '🚗', dash: [], width: 3.0, isFlight: false },
        IN_VEHICLE: { label: 'Drive', emoji: '🚗', dash: [], width: 3.0, isFlight: false },
        IN_TAXI: { label: 'Taxi', emoji: '🚕', dash: [], width: 2.8, isFlight: false },
        MOTORCYCLING: { label: 'Moto', emoji: '🏍️', dash: [], width: 2.8, isFlight: false },
        IN_BUS: { label: 'Bus', emoji: '🚌', dash: [], width: 2.8, isFlight: false },
        IN_FERRY: { label: 'Ferry', emoji: '⛴️', dash: [5, 4], width: 2.8, isFlight: false },
        WALKING: { label: 'Walk', emoji: '🚶', dash: [3, 4], width: 2.4, isFlight: false },
        RUNNING: { label: 'Run', emoji: '🏃', dash: [3, 4], width: 2.4, isFlight: false },
        CYCLING: { label: 'Cycle', emoji: '🚴', dash: [], width: 2.6, isFlight: false },
        ROUTE: { label: 'Drive', emoji: '🚗', dash: [], width: 2.8, isFlight: false },
        TRANSFER: { label: 'Travel', emoji: '🧭', dash: [4, 5], width: 2.2, isFlight: false },
        UNKNOWN: { label: 'Travel', emoji: '🧭', dash: [], width: 2.5, isFlight: false }
    };

    function getModeMeta(mode) {
        return MODE_META[mode] || MODE_META.UNKNOWN;
    }

    function normalizeAngleRad(rad) {
        let a = rad;
        while (a > Math.PI) a -= Math.PI * 2;
        while (a <= -Math.PI) a += Math.PI * 2;
        return a;
    }

    /**
     * Compute rotation (radians) and horizontal flip so every transport emoji
     * points/tilts cleanly along the screen-space travel angle (atan2(dy, dx)).
     * - ✈️ natively points NE (-45°): full 360° alignment along the flight arc.
     * - Left-facing vehicles/people (🚗🚕🚌🏍️🚆🚊🚶🏃🚴): mirror horizontally when moving right
     *   and tilt along the exact line angle so they never flip upside down.
     * - Front-facing/symmetric icons (🚇⛴️🧭): gently tilt in the line direction while staying upright.
     */
    function computeEmojiOrientation(emoji, mode, travelAngleRad) {
        if (!Number.isFinite(travelAngleRad)) {
            return { rotation: 0, flipX: false };
        }
        if (mode === 'FLYING' || emoji === '✈️' || emoji === '✈') {
            return {
                rotation: normalizeAngleRad(travelAngleRad + Math.PI / 4),
                flipX: false
            };
        }
        const isFrontFacing = mode === 'IN_SUBWAY' || mode === 'IN_FERRY' || mode === 'TRANSFER' || mode === 'UNKNOWN' ||
            emoji === '🚇' || emoji === '⛴️' || emoji === '⛴' || emoji === '🧭';
        const movingRight = Math.cos(travelAngleRad) >= 0;
        if (isFrontFacing) {
            const rawTilt = movingRight
                ? normalizeAngleRad(travelAngleRad)
                : normalizeAngleRad(travelAngleRad - Math.PI);
            const clampedTilt = Math.max(-0.55, Math.min(0.55, rawTilt));
            return { rotation: clampedTilt, flipX: false };
        }
        if (movingRight) {
            return {
                rotation: normalizeAngleRad(travelAngleRad),
                flipX: true
            };
        }
        return {
            rotation: normalizeAngleRad(travelAngleRad - Math.PI),
            flipX: false
        };
    }

    function drawOrientedEmoji(ctx, emoji, mode, x, y, travelAngleRad, fontSizePx, shadowBlurPx) {
        const { rotation, flipX } = computeEmojiOrientation(emoji, mode, travelAngleRad);
        ctx.save();
        ctx.translate(x, y);
        if (rotation) ctx.rotate(rotation);
        if (flipX) ctx.scale(-1, 1);
        ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
        ctx.shadowBlur = shadowBlurPx;
        ctx.font = `${Math.round(fontSizePx)}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(emoji, 0, 0);
        ctx.restore();
    }

    function escapeHtml(str) {
        return String(str == null ? '' : str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function formatDateRange(startIso, endIso) {
        if (!startIso) return '';
        const s = new Date(startIso);
        const e = endIso ? new Date(endIso) : s;
        if (isNaN(s.getTime())) return '';
        const optsShort = { month: 'short', day: 'numeric' };
        const optsWithYear = { month: 'short', day: 'numeric', year: 'numeric' };
        if (isNaN(e.getTime()) || s.toDateString() === e.toDateString()) {
            return s.toLocaleDateString(undefined, optsWithYear);
        }
        if (s.getFullYear() === e.getFullYear()) {
            return `${s.toLocaleDateString(undefined, optsShort)} – ${e.toLocaleDateString(undefined, optsWithYear)}`;
        }
        return `${s.toLocaleDateString(undefined, optsWithYear)} – ${e.toLocaleDateString(undefined, optsWithYear)}`;
    }

    function formatDistanceKm(km) {
        const val = Number(km) || 0;
        if (val >= 100) return `${Math.round(val).toLocaleString()} km`;
        if (val >= 10) return `${val.toFixed(0)} km`;
        if (val > 0) return `${val.toFixed(1)} km`;
        return '—';
    }

    function latToMercY(lat) {
        const clamped = Math.max(-82, Math.min(82, lat));
        const rad = clamped * Math.PI / 180;
        return Math.log(Math.tan(Math.PI / 4 + rad / 2));
    }

    function hexToRgbaSafe(hex, alpha) {
        if (root.MapPosterEngine && typeof root.MapPosterEngine.toRgba === 'function') {
            return root.MapPosterEngine.toRgba(hex, alpha);
        }
        return `rgba(56, 189, 248, ${alpha})`;
    }

    function getTripModeEmojis(trip, maxCount = 4) {
        const modes = Array.isArray(trip && trip.transportModes) ? trip.transportModes : [];
        const seen = new Set();
        const emojis = [];
        for (let i = 0; i < modes.length && emojis.length < maxCount; i++) {
            const em = modes[i].emoji || getModeMeta(modes[i].type).emoji;
            if (!seen.has(em)) {
                seen.add(em);
                emojis.push(em);
            }
        }
        if (emojis.length === 0 && Array.isArray(trip && trip.routeLegs)) {
            for (let i = 0; i < trip.routeLegs.length && emojis.length < maxCount; i++) {
                const em = trip.routeLegs[i].emoji || getModeMeta(trip.routeLegs[i].mode).emoji;
                if (!seen.has(em)) {
                    seen.add(em);
                    emojis.push(em);
                }
            }
        }
        return emojis.length ? emojis : ['🧭'];
    }

    // Build curved great-circle-like intermediate lat/lng points for smooth flight replay on Google Maps & Canvas
    function interpolateGeoLeg(leg) {
        const pts = Array.isArray(leg && leg.points) ? leg.points : [];
        if (pts.length < 2) return [];
        const meta = getModeMeta(leg.mode);
        const emoji = leg.emoji || meta.emoji;

        if (leg.isFlight && pts.length === 2) {
            const p1 = pts[0];
            const p2 = pts[1];
            const steps = 40;
            const out = [];
            const dLat = p2[0] - p1[0];
            let dLng = p2[1] - p1[1];
            if (dLng > 180) dLng -= 360;
            if (dLng < -180) dLng += 360;
            const span = Math.hypot(dLat, dLng);
            const arch = Math.min(10, span * 0.14);
            for (let i = 0; i <= steps; i++) {
                const t = i / steps;
                const lat = p1[0] + dLat * t + Math.sin(Math.PI * t) * arch;
                let lng = p1[1] + dLng * t;
                if (lng > 180) lng -= 360;
                if (lng < -180) lng += 360;
                out.push([Math.max(-84, Math.min(84, lat)), lng]);
            }
            return { leg, meta, emoji, points: out };
        }
        return { leg, meta, emoji, points: pts };
    }

    // Sample a unified geo playback timeline across all legs (for Google Maps replay)
    function buildGeoPlaybackTrack(trip) {
        const legs = Array.isArray(trip && trip.routeLegs) ? trip.routeLegs : [];
        const segments = [];
        let totalWeight = 0;

        for (let i = 0; i < legs.length; i++) {
            const built = interpolateGeoLeg(legs[i]);
            if (!built || !built.points || built.points.length < 2) continue;
            const pts = built.points;
            let len = 0;
            const cum = [0];
            for (let k = 1; k < pts.length; k++) {
                const dLat = pts[k][0] - pts[k - 1][0];
                let dLng = pts[k][1] - pts[k - 1][1];
                if (dLng > 180) dLng -= 360;
                if (dLng < -180) dLng += 360;
                len += Math.hypot(dLat, dLng);
                cum.push(len);
            }
            if (len < 1e-5) continue;
            // Dampen ultra-long flights vs short local legs so every transport mode emoji is clearly visible
            const weight = Math.pow(len, 0.45) + 0.35;
            segments.push({
                leg: built.leg,
                meta: built.meta,
                emoji: built.emoji,
                points: pts,
                cum,
                len,
                startWeight: totalWeight,
                weight
            });
            totalWeight += weight;
        }
        return { segments, totalWeight };
    }

    function sampleGeoPlaybackTrack(track, progress) {
        if (!track || !track.segments.length || track.totalWeight <= 0) return null;
        const p = Math.max(0, Math.min(1, progress));
        const target = p * track.totalWeight;
        const partialPath = [];
        let activeSeg = track.segments[0];
        let headLatLng = activeSeg.points[0];

        let prevLatLng = activeSeg.points[0];
        let nextLatLng = activeSeg.points[Math.min(1, activeSeg.points.length - 1)];

        for (let i = 0; i < track.segments.length; i++) {
            const seg = track.segments[i];
            if (target >= seg.startWeight + seg.weight) {
                for (let k = 0; k < seg.points.length; k++) {
                    partialPath.push({ lat: seg.points[k][0], lng: seg.points[k][1] });
                }
                activeSeg = seg;
                headLatLng = seg.points[seg.points.length - 1];
                prevLatLng = seg.points[Math.max(0, seg.points.length - 2)];
                nextLatLng = headLatLng;
                continue;
            }
            activeSeg = seg;
            const frac = Math.max(0, Math.min(1, (target - seg.startWeight) / Math.max(1e-6, seg.weight)));
            const wantDist = frac * seg.len;
            partialPath.push({ lat: seg.points[0][0], lng: seg.points[0][1] });
            for (let k = 1; k < seg.points.length; k++) {
                if (seg.cum[k] >= wantDist) {
                    const segSpan = seg.cum[k] - seg.cum[k - 1];
                    const t = segSpan > 1e-7 ? (wantDist - seg.cum[k - 1]) / segSpan : 0;
                    const lat = seg.points[k - 1][0] + (seg.points[k][0] - seg.points[k - 1][0]) * t;
                    let dLng = seg.points[k][1] - seg.points[k - 1][1];
                    if (dLng > 180) dLng -= 360;
                    if (dLng < -180) dLng += 360;
                    let lng = seg.points[k - 1][1] + dLng * t;
                    if (lng > 180) lng -= 360;
                    if (lng < -180) lng += 360;
                    headLatLng = [lat, lng];
                    prevLatLng = seg.points[Math.max(0, k - 1)];
                    nextLatLng = seg.points[Math.min(seg.points.length - 1, k)];
                    partialPath.push({ lat, lng });
                    break;
                }
                partialPath.push({ lat: seg.points[k][0], lng: seg.points[k][1] });
            }
            break;
        }

        // Compute Mercator fallback travel angle in screen coordinates (+X east, +Y south)
        let dLngFallback = nextLatLng[1] - prevLatLng[1];
        if (dLngFallback > 180) dLngFallback -= 360;
        if (dLngFallback < -180) dLngFallback += 360;
        const dMercX = dLngFallback * (Math.PI / 180);
        const dMercY = -(latToMercY(nextLatLng[0]) - latToMercY(prevLatLng[0]));
        const fallbackAngle = (Math.hypot(dMercX, dMercY) > 1e-8) ? Math.atan2(dMercY, dMercX) : 0;

        return {
            lat: headLatLng[0],
            lng: headLatLng[1],
            prevLatLng,
            nextLatLng,
            angleRad: fallbackAngle,
            emoji: activeSeg.emoji,
            label: activeSeg.meta.label,
            mode: activeSeg.leg.mode,
            partialPath
        };
    }

    // Build screen-space curved arc for canvas rendering
    function buildCurvePoints(p1, p2, segments) {
        const pts = [];
        const dx = p2[0] - p1[0];
        const dy = p2[1] - p1[1];
        const dist = Math.hypot(dx, dy);
        const lift = Math.min(dist * 0.24, 140);
        const mx = (p1[0] + p2[0]) / 2;
        const my = (p1[1] + p2[1]) / 2;
        let nx = -dy / (dist || 1);
        let ny = dx / (dist || 1);
        if (ny > 0) {
            nx = -nx;
            ny = -ny;
        }
        const cx = mx + nx * lift;
        const cy = my + ny * lift;
        for (let i = 0; i <= segments; i++) {
            const t = i / segments;
            const inv = 1 - t;
            pts.push([
                inv * inv * p1[0] + 2 * inv * t * cx + t * t * p2[0],
                inv * inv * p1[1] + 2 * inv * t * cy + t * t * p2[1]
            ]);
        }
        return pts;
    }

    function truncateText(ctx, text, maxW) {
        const str = String(text || '');
        if (!str || ctx.measureText(str).width <= maxW) return str;
        let out = str;
        while (out.length > 3 && ctx.measureText(`${out}…`).width > maxW) {
            out = out.slice(0, -1);
        }
        return `${out.trim()}…`;
    }

    function wrapLines(ctx, text, maxW, maxLines = 2) {
        const words = String(text || '').split(/\s+/).filter(Boolean);
        if (!words.length) return [];
        const lines = [];
        let cur = '';
        for (let i = 0; i < words.length; i++) {
            const test = cur ? `${cur} ${words[i]}` : words[i];
            if (ctx.measureText(test).width <= maxW || !cur) {
                cur = test;
            } else {
                lines.push(cur);
                cur = words[i];
                if (lines.length >= maxLines - 1) {
                    const rest = [cur, ...words.slice(i + 1)].join(' ');
                    lines.push(truncateText(ctx, rest, maxW));
                    return lines;
                }
            }
        }
        if (cur) lines.push(truncateText(ctx, cur, maxW));
        return lines.slice(0, maxLines);
    }

    const state = {
        trips: [],
        activeYear: null,
        activeTrip: null,
        geoJSON: null,
        getTheme: null,
        onOpenTripOnMap: null,
        onShareTrip: null,
        onShowAllPins: null,
        // Google Maps trip objects
        gMap: null,
        gPolylines: [],
        gReplayPolyline: null,
        gStopOverlays: [],
        gEmojiOverlay: null,
        gInfoWindow: null,
        gTrack: null,
        // Fallback canvas viewport state (inside #map-overlay when Google Maps is unavailable)
        useFallbackCanvas: false,
        fallbackView: { zoom: 1, panX: 0, panY: 0, dragging: false, lastX: 0, lastY: 0 },
        // Playback state for #map-overlay
        playback: {
            playing: false,
            progress: 1,
            rafId: null,
            lastTs: 0
        },
        bound: false
    };

    function getActiveThemePalette() {
        if (typeof state.getTheme === 'function') {
            const t = state.getTheme();
            if (t) return t;
        }
        return {
            bg: '#0B1522',
            water: '#06101C',
            parks: '#13243A',
            text: '#F8FAFC',
            road_motorway: '#38BDF8',
            road_primary: '#93C5FD',
            road_secondary: '#64748B',
            gradient_color: '#0B1522',
            isDark: true
        };
    }

    function getTripsForYear(year) {
        const all = state.trips || [];
        const yearNum = year ? Number(year) : null;
        if (!yearNum) return all;
        const yrTrips = all.filter((t) => Number(t.year) === yearNum);
        return yrTrips.length > 0 ? yrTrips : all;
    }

    function getTripById(tripId) {
        if (!tripId) return null;
        return (state.trips || []).find((t) => t.id === tripId) || null;
    }

    // ===== ROLE A: STORY CARD RENDERER (#story-trips) =====
    function renderStoryTripsPreview(activeYear) {
        if (activeYear !== undefined) state.activeYear = activeYear;
        const countEl = document.getElementById('stat-trips-count');
        const subtitleEl = document.getElementById('stat-trips-subtitle');
        const listEl = document.getElementById('story-trips-preview-list');
        if (!countEl || !listEl) return;

        const allTrips = state.trips || [];
        const yearNum = state.activeYear ? Number(state.activeYear) : null;
        const yearTrips = yearNum ? allTrips.filter((t) => Number(t.year) === yearNum) : allTrips;
        const displayTrips = yearTrips.length > 0 ? yearTrips : allTrips;
        const showingAllFallback = yearNum && yearTrips.length === 0 && allTrips.length > 0;

        if (allTrips.length === 0) {
            countEl.textContent = '0 Trips';
            if (subtitleEl) {
                subtitleEl.textContent = 'No away-from-home journeys were detected in this timeline yet.';
            }
            listEl.innerHTML = '';
            return;
        }

        const uniqueYears = Array.from(new Set(allTrips.map((t) => t.year).filter(Boolean))).sort((a, b) => a - b);
        const yearSpan = uniqueYears.length > 1
            ? `${uniqueYears[0]}–${uniqueYears[uniqueYears.length - 1]}`
            : (uniqueYears[0] ? String(uniqueYears[0]) : '');

        if (yearNum && !showingAllFallback) {
            countEl.textContent = `${yearTrips.length} ${yearTrips.length === 1 ? 'Trip' : 'Trips'}`;
            const yrKm = yearTrips.reduce((s, t) => s + (t.totalDistanceKm || 0), 0);
            if (subtitleEl) {
                subtitleEl.textContent = `${yrKm.toLocaleString()} km mapped in ${yearNum} · Tap any trip to view on the world map`;
            }
        } else {
            countEl.textContent = `${allTrips.length} ${allTrips.length === 1 ? 'Trip' : 'Trips'}`;
            const allKm = allTrips.reduce((s, t) => s + (t.totalDistanceKm || 0), 0);
            if (subtitleEl) {
                subtitleEl.textContent = `${allKm.toLocaleString()} km across ${yearSpan || 'your timeline'} · Tap any trip to view on the world map`;
            }
        }

        listEl.innerHTML = displayTrips.map((trip) => {
            const dateText = formatDateRange(trip.startTime, trip.endTime);
            const emojis = getTripModeEmojis(trip, 3).join(' ');
            const stopsCount = trip.placesCount || (trip.places ? trip.places.length : 0);
            return `
                <button type="button" class="story-trip-row" data-open-trip-id="${escapeHtml(trip.id)}">
                    <span class="story-trip-row-main">
                        <span class="story-trip-row-title font-poster poster-ink">${escapeHtml(trip.title)}</span>
                        <span class="story-trip-row-meta poster-ink-muted">
                            <span>${escapeHtml(dateText)}</span>
                            <span aria-hidden="true">·</span>
                            <span>${trip.durationDays} ${trip.durationDays === 1 ? 'day' : 'days'}</span>
                            ${stopsCount > 0 ? `<span aria-hidden="true">·</span><span>${stopsCount} ${stopsCount === 1 ? 'stop' : 'stops'}</span>` : ''}
                            <span aria-hidden="true">·</span>
                            <span class="story-trip-emojis" aria-hidden="true">${emojis}</span>
                        </span>
                    </span>
                    <span class="story-trip-row-right">
                        <span class="story-trip-row-dist font-atlas-mono tabular-nums poster-accent">${escapeHtml(formatDistanceKm(trip.totalDistanceKm))}</span>
                        <span class="material-icons-round text-base poster-ink-muted" aria-hidden="true">map</span>
                    </span>
                </button>
            `;
        }).join('');

        listEl.querySelectorAll('[data-open-trip-id]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const tripId = btn.getAttribute('data-open-trip-id');
                const trip = getTripById(tripId);
                if (!trip) return;
                if (typeof state.onOpenTripOnMap === 'function') {
                    state.onOpenTripOnMap(trip);
                }
            });
        });
    }

    // ===== ROLE B: EXISTING WORLD MAP (#map-overlay) TRIP ROUTE & TRANSPORT EMOJI REPLAY =====
    function stopPlayback() {
        state.playback.playing = false;
        if (state.playback.rafId) {
            cancelAnimationFrame(state.playback.rafId);
            state.playback.rafId = null;
        }
        updateHudPlayButton();
    }

    function updateHudPlayButton() {
        const btn = document.getElementById('map-trip-replay-btn');
        if (!btn) return;
        const icon = btn.querySelector('.material-icons-round');
        const label = btn.querySelector('.map-trip-replay-label');
        if (state.playback.playing) {
            if (icon) icon.textContent = 'pause';
            if (label) label.textContent = 'Pause';
            btn.setAttribute('aria-pressed', 'true');
        } else {
            if (icon) icon.textContent = 'play_arrow';
            if (label) label.textContent = 'Replay Route';
            btn.setAttribute('aria-pressed', 'false');
        }
    }

    function clearGoogleMapTripObjects() {
        state.gPolylines.forEach((pl) => {
            try { pl.setMap(null); } catch (_) { /* ignore */ }
        });
        state.gPolylines = [];

        if (state.gReplayPolyline) {
            try { state.gReplayPolyline.setMap(null); } catch (_) { /* ignore */ }
            state.gReplayPolyline = null;
        }

        state.gStopOverlays.forEach((ov) => {
            try { ov.setMap(null); } catch (_) { /* ignore */ }
        });
        state.gStopOverlays = [];

        if (state.gEmojiOverlay) {
            try { state.gEmojiOverlay.setMap(null); } catch (_) { /* ignore */ }
            state.gEmojiOverlay = null;
        }

        if (state.gInfoWindow) {
            try { state.gInfoWindow.close(); } catch (_) { /* ignore */ }
        }
        state.gTrack = null;
    }

    function clearMapTripMode() {
        stopPlayback();
        clearGoogleMapTripObjects();
        state.activeTrip = null;
        state.gMap = null;
        state.useFallbackCanvas = false;

        const hud = document.getElementById('map-trip-hud');
        if (hud) hud.classList.add('hidden');
        const fallbackCanvas = document.getElementById('map-fallback-trip-canvas');
        if (fallbackCanvas) fallbackCanvas.classList.add('hidden');
        const mapDiv = document.getElementById('map');
        if (mapDiv) mapDiv.classList.remove('hidden');
    }

    function createGoogleStopOverlay(gMap, place, index, total, theme) {
        if (!window.google || !google.maps || !google.maps.OverlayView) return null;
        const isEndpoint = index === 0 || index === total - 1;
        const accentHex = theme.road_motorway || '#38BDF8';
        const bgHex = theme.bg || '#0B1522';
        const inkHex = theme.isDark ? '#F8FAFC' : (theme.text || '#0F172A');

        class StopMarkerOverlay extends google.maps.OverlayView {
            constructor() {
                super();
                this.pos = new google.maps.LatLng(place.lat, place.lng);
                this.div = null;
            }
            onAdd() {
                const div = document.createElement('button');
                div.type = 'button';
                div.className = 'map-trip-stop-pin';
                div.style.cssText = [
                    'position:absolute',
                    'transform:translate(-50%,-50%)',
                    'display:inline-flex',
                    'align-items:center',
                    'justify-content:center',
                    `width:${isEndpoint ? 26 : 22}px`,
                    `height:${isEndpoint ? 26 : 22}px`,
                    'border-radius:9999px',
                    `background:${isEndpoint ? accentHex : bgHex}`,
                    `color:${isEndpoint ? (theme.isDark ? '#07101C' : '#FFFFFF') : inkHex}`,
                    `border:2px solid ${isEndpoint ? inkHex : accentHex}`,
                    'font-family:"JetBrains Mono",monospace',
                    'font-size:11px',
                    'font-weight:800',
                    'box-shadow:0 4px 12px rgba(0,0,0,0.45)',
                    'cursor:pointer',
                    'padding:0',
                    'z-index:10'
                ].join(';');
                div.textContent = String(index + 1);
                div.title = place.name || `Stop ${index + 1}`;
                div.addEventListener('click', (e) => {
                    e.stopPropagation();
                    if (!state.gInfoWindow) {
                        state.gInfoWindow = new google.maps.InfoWindow({ maxWidth: 240 });
                    }
                    const sub = [place.cityState, formatDateRange(place.startTime, place.endTime)].filter(Boolean).join(' · ');
                    state.gInfoWindow.setContent(`
                        <div style="font-family:'DM Sans',sans-serif;color:#0f172a;padding:2px 4px;">
                            <div style="font-weight:700;font-size:13px;">#${index + 1} ${escapeHtml(place.name)}</div>
                            ${sub ? `<div style="font-size:11px;color:#475569;margin-top:2px;">${escapeHtml(sub)}</div>` : ''}
                        </div>
                    `);
                    state.gInfoWindow.setPosition(this.pos);
                    state.gInfoWindow.open(gMap);
                });
                this.div = div;
                const panes = this.getPanes();
                if (panes && panes.overlayMouseTarget) {
                    panes.overlayMouseTarget.appendChild(div);
                }
            }
            draw() {
                if (!this.div) return;
                const proj = this.getProjection();
                if (!proj) return;
                const px = proj.fromLatLngToDivPixel(this.pos);
                if (px) {
                    this.div.style.left = `${px.x}px`;
                    this.div.style.top = `${px.y}px`;
                }
            }
            onRemove() {
                if (this.div && this.div.parentNode) {
                    this.div.parentNode.removeChild(this.div);
                }
                this.div = null;
            }
        }
        const ov = new StopMarkerOverlay();
        ov.setMap(gMap);
        return ov;
    }

    function createGoogleEmojiOverlay(gMap) {
        if (!window.google || !google.maps || !google.maps.OverlayView) return null;

        class EmojiTravelerOverlay extends google.maps.OverlayView {
            constructor() {
                super();
                this.pos = null;
                this.prevPos = null;
                this.nextPos = null;
                this.fallbackAngleRad = 0;
                this.emoji = '✈️';
                this.mode = 'FLYING';
                this.visible = false;
                this.div = null;
            }
            onAdd() {
                const div = document.createElement('div');
                div.className = 'map-trip-emoji-traveler';
                div.style.cssText = [
                    'position:absolute',
                    'transform:translate(-50%,-50%)',
                    'transform-origin:center center',
                    'display:none',
                    'font-size:28px',
                    'line-height:1',
                    'filter:drop-shadow(0 2px 6px rgba(0,0,0,0.45))',
                    'pointer-events:none',
                    'user-select:none',
                    'will-change:transform,left,top',
                    'z-index:40'
                ].join(';');
                div.textContent = this.emoji;
                this.div = div;
                const panes = this.getPanes();
                if (panes && panes.floatPane) {
                    panes.floatPane.appendChild(div);
                } else if (panes && panes.overlayMouseTarget) {
                    panes.overlayMouseTarget.appendChild(div);
                }
            }
            update(lat, lng, emoji, mode, visible, prevLatLng, nextLatLng, fallbackAngleRad) {
                this.pos = new google.maps.LatLng(lat, lng);
                this.prevPos = prevLatLng ? new google.maps.LatLng(prevLatLng[0], prevLatLng[1]) : null;
                this.nextPos = nextLatLng ? new google.maps.LatLng(nextLatLng[0], nextLatLng[1]) : null;
                this.fallbackAngleRad = Number.isFinite(fallbackAngleRad) ? fallbackAngleRad : 0;
                this.emoji = emoji || '🧭';
                this.mode = mode || 'UNKNOWN';
                this.visible = Boolean(visible);
                if (this.div) {
                    if (this.div.textContent !== this.emoji) this.div.textContent = this.emoji;
                    this.div.style.display = this.visible ? 'block' : 'none';
                }
                this.draw();
            }
            draw() {
                if (!this.div || !this.pos || !this.visible) return;
                const proj = this.getProjection();
                if (!proj) return;
                const px = proj.fromLatLngToDivPixel(this.pos);
                if (px) {
                    this.div.style.left = `${px.x}px`;
                    this.div.style.top = `${px.y}px`;
                }
                let angleRad = this.fallbackAngleRad;
                if (this.prevPos && this.nextPos) {
                    const p1 = proj.fromLatLngToDivPixel(this.prevPos);
                    const p2 = proj.fromLatLngToDivPixel(this.nextPos);
                    if (p1 && p2) {
                        const dx = p2.x - p1.x;
                        const dy = p2.y - p1.y;
                        if (Math.hypot(dx, dy) > 0.25) {
                            angleRad = Math.atan2(dy, dx);
                        }
                    }
                }
                const { rotation, flipX } = computeEmojiOrientation(this.emoji, this.mode, angleRad);
                const rotDeg = (rotation * 180) / Math.PI;
                this.div.style.transform = `translate(-50%,-50%) rotate(${rotDeg.toFixed(1)}deg)${flipX ? ' scaleX(-1)' : ''}`;
            }
            onRemove() {
                if (this.div && this.div.parentNode) {
                    this.div.parentNode.removeChild(this.div);
                }
                this.div = null;
            }
        }
        const ov = new EmojiTravelerOverlay();
        ov.setMap(gMap);
        return ov;
    }

    function updateMapTripHud(trip) {
        const hud = document.getElementById('map-trip-hud');
        if (!hud || !trip) return;
        hud.classList.remove('hidden');

        const titleEl = document.getElementById('map-trip-hud-title');
        const metaEl = document.getElementById('map-trip-hud-meta');
        const modesEl = document.getElementById('map-trip-hud-modes');
        const replayBtn = document.getElementById('map-trip-replay-btn');
        const prevBtn = document.getElementById('map-trip-prev-btn');
        const nextBtn = document.getElementById('map-trip-next-btn');

        if (titleEl) titleEl.textContent = trip.title;
        if (metaEl) {
            const stops = trip.placesCount || (trip.places ? trip.places.length : 0);
            metaEl.textContent = [
                formatDateRange(trip.startTime, trip.endTime),
                `${trip.durationDays}d`,
                formatDistanceKm(trip.totalDistanceKm),
                stops > 0 ? `${stops} ${stops === 1 ? 'stop' : 'stops'}` : ''
            ].filter(Boolean).join(' · ');
        }
        if (modesEl) {
            const modes = (trip.transportModes || []).slice(0, 4);
            if (modes.length) {
                modesEl.innerHTML = modes.map((m) => {
                    const meta = getModeMeta(m.type);
                    const em = m.emoji || meta.emoji;
                    return `<span class="inline-flex items-center gap-1"><span>${em}</span><span>${escapeHtml(meta.label)}</span></span>`;
                }).join('<span class="opacity-40" aria-hidden="true">·</span>');
            } else {
                modesEl.innerHTML = `<span>${getTripModeEmojis(trip, 3).join(' ')}</span>`;
            }
        }
        if (replayBtn) {
            replayBtn.disabled = !(trip.routeLegs && trip.routeLegs.length > 0);
        }

        const list = state.trips || [];
        const hasMultiple = list.length > 1;
        if (prevBtn) prevBtn.classList.toggle('hidden', !hasMultiple);
        if (nextBtn) nextBtn.classList.toggle('hidden', !hasMultiple);
        updateHudPlayButton();
    }

    function renderTripOnGoogleMap(trip, gMap) {
        clearGoogleMapTripObjects();
        state.useFallbackCanvas = false;
        state.gMap = gMap;

        const fallbackCanvas = document.getElementById('map-fallback-trip-canvas');
        if (fallbackCanvas) fallbackCanvas.classList.add('hidden');
        const mapDiv = document.getElementById('map');
        if (mapDiv) mapDiv.classList.remove('hidden');

        const theme = getActiveThemePalette();
        const accentHex = theme.road_motorway || '#38BDF8';
        const secondaryHex = theme.road_primary || '#93C5FD';
        const bounds = new google.maps.LatLngBounds();
        let hasCoords = false;

        // 1. Draw route legs on Google Map
        const legs = Array.isArray(trip.routeLegs) ? trip.routeLegs : [];
        legs.forEach((leg) => {
            const built = interpolateGeoLeg(leg);
            if (!built || !built.points || built.points.length < 2) return;
            const path = built.points.map((pt) => {
                hasCoords = true;
                const ll = { lat: pt[0], lng: pt[1] };
                bounds.extend(ll);
                return ll;
            });
            const strokeColor = leg.isFlight
                ? accentHex
                : (leg.mode === 'IN_TRAIN' || leg.mode === 'IN_SUBWAY' ? secondaryHex : accentHex);

            // Soft glow underlay
            const glow = new google.maps.Polyline({
                path,
                geodesic: Boolean(leg.isFlight),
                strokeColor,
                strokeOpacity: 0.22,
                strokeWeight: (built.meta.width || 3) + 5,
                map: gMap,
                zIndex: 5
            });
            state.gPolylines.push(glow);

            // Main polyline (dashed symbol for flights / walking / ferry)
            const opts = {
                path,
                geodesic: Boolean(leg.isFlight),
                strokeColor,
                strokeOpacity: leg.isFlight ? 0 : 0.92,
                strokeWeight: built.meta.width || 3,
                map: gMap,
                zIndex: 8
            };
            if (leg.isFlight || leg.mode === 'WALKING' || leg.mode === 'IN_FERRY') {
                opts.icons = [{
                    icon: {
                        path: 'M 0,-1 0,1',
                        strokeOpacity: 0.95,
                        strokeColor,
                        scale: leg.isFlight ? 3.2 : 2.5
                    },
                    offset: '0',
                    repeat: leg.isFlight ? '16px' : '12px'
                }];
            }
            const pl = new google.maps.Polyline(opts);
            state.gPolylines.push(pl);
        });

        // 2. Draw numbered stop markers
        const places = Array.isArray(trip.places) ? trip.places : [];
        places.forEach((place, idx) => {
            hasCoords = true;
            bounds.extend({ lat: place.lat, lng: place.lng });
            const ov = createGoogleStopOverlay(gMap, place, idx, places.length, theme);
            if (ov) state.gStopOverlays.push(ov);
        });

        // 3. Prepare replay highlight polyline + moving transport emoji overlay
        state.gTrack = buildGeoPlaybackTrack(trip);
        state.gReplayPolyline = new google.maps.Polyline({
            path: [],
            geodesic: false,
            strokeColor: theme.isDark ? '#FFFFFF' : accentHex,
            strokeOpacity: 0.95,
            strokeWeight: 4.5,
            map: gMap,
            zIndex: 15
        });
        state.gEmojiOverlay = createGoogleEmojiOverlay(gMap, theme);

        // 4. Fit camera to the trip route cleanly
        if (hasCoords) {
            const ne = bounds.getNorthEast();
            const sw = bounds.getSouthWest();
            if (ne && sw && Math.abs(ne.lat() - sw.lat()) < 0.02 && Math.abs(ne.lng() - sw.lng()) < 0.02) {
                gMap.setCenter(bounds.getCenter());
                gMap.setZoom(12);
            } else {
                gMap.fitBounds(bounds, { top: 110, bottom: 185, left: 48, right: 48 });
            }
        }
    }

    function updateGoogleMapPlaybackFrame(progress) {
        if (!state.gTrack || !state.gEmojiOverlay || !state.gReplayPolyline) return;
        const sample = sampleGeoPlaybackTrack(state.gTrack, progress);
        if (!sample) return;
        state.gReplayPolyline.setPath(sample.partialPath);
        state.gEmojiOverlay.update(
            sample.lat,
            sample.lng,
            sample.emoji,
            sample.mode,
            true,
            sample.prevLatLng,
            sample.nextLatLng,
            sample.angleRad
        );
    }

    // ===== FALLBACK CARTOGRAPHIC CANVAS (INSIDE #map-overlay WHEN GOOGLE MAPS KEY IS UNAVAILABLE) =====
    function renderTripCartographicToCanvas(ctx, w, h, trip, theme, opts = {}) {
        const dpr = opts.dpr || 1;
        const progress = opts.progress !== undefined ? opts.progress : 1;
        const showMovingEmoji = Boolean(opts.showMovingEmoji);
        const zoom = opts.zoom || 1;
        const panX = opts.panX || 0;
        const panY = opts.panY || 0;
        const padTopPx = opts.padTopPx !== undefined ? opts.padTopPx : Math.round(h * 0.14);
        const padBottomPx = opts.padBottomPx !== undefined ? opts.padBottomPx : Math.round(h * 0.18);
        const padSidePx = opts.padSidePx !== undefined ? opts.padSidePx : Math.round(w * 0.09);

        const bgHex = theme.water || theme.bg || '#06101C';
        const landHex = theme.bg || '#0B1522';
        const visitedLandHex = theme.parks || theme.road_secondary || '#1B3452';
        const borderHex = theme.road_secondary || theme.text || '#64748B';
        const accentHex = theme.road_motorway || '#38BDF8';
        const secondaryHex = theme.road_primary || '#93C5FD';
        const inkHex = theme.isDark ? '#F8FAFC' : (theme.text || '#0F172A');

        ctx.fillStyle = bgHex;
        ctx.fillRect(0, 0, w, h);

        if (!trip) return;

        const allCoords = [];
        (trip.places || []).forEach((p) => allCoords.push([p.lat, p.lng]));
        (trip.routeLegs || []).forEach((leg) => (leg.points || []).forEach((pt) => allCoords.push(pt)));
        if (!allCoords.length) return;

        let minLngStd = Infinity, maxLngStd = -Infinity;
        let minLngWrap = Infinity, maxLngWrap = -Infinity;
        let minLat = Infinity, maxLat = -Infinity;

        for (let i = 0; i < allCoords.length; i++) {
            const lat = allCoords[i][0];
            const lng = allCoords[i][1];
            if (lat < minLat) minLat = lat;
            if (lat > maxLat) maxLat = lat;
            if (lng < minLngStd) minLngStd = lng;
            if (lng > maxLngStd) maxLngStd = lng;
            const wLng = lng < 0 ? lng + 360 : lng;
            if (wLng < minLngWrap) minLngWrap = wLng;
            if (wLng > maxLngWrap) maxLngWrap = wLng;
        }

        const usePacificWrap = (maxLngStd - minLngStd) > 180 && (maxLngWrap - minLngWrap) < (maxLngStd - minLngStd);
        const normLng = (lng) => (usePacificWrap && lng < 0 ? lng + 360 : lng);

        const bMinLng = usePacificWrap ? minLngWrap : minLngStd;
        const bMaxLng = usePacificWrap ? maxLngWrap : maxLngStd;
        const bMinY = latToMercY(minLat);
        const bMaxY = latToMercY(maxLat);

        const rawSpanX = Math.max(0.22, bMaxLng - bMinLng);
        const rawSpanY = Math.max(0.005, bMaxY - bMinY);
        const padX = rawSpanX * 0.24 + 0.1;
        const padY = rawSpanY * 0.28 + 0.003;

        const worldMinX = bMinLng - padX;
        const worldMaxX = bMaxLng + padX;
        const worldMinY = bMinY - padY;
        const worldMaxY = bMaxY + padY;

        const spanRadX = (worldMaxX - worldMinX) * Math.PI / 180;
        const spanRadY = worldMaxY - worldMinY;

        const availW = Math.max(60, w - padSidePx * 2);
        const availH = Math.max(60, h - padTopPx - padBottomPx);

        const baseScale = Math.min(availW / Math.max(1e-5, spanRadX), availH / Math.max(1e-5, spanRadY));
        const scale = baseScale * zoom;

        const centerLon = (worldMinX + worldMaxX) / 2;
        const centerMercY = (worldMinY + worldMaxY) / 2;
        const originX = w / 2 + panX * dpr;
        const originY = padTopPx + availH / 2 + panY * dpr;

        const project = (lng, lat) => {
            const adjLng = usePacificWrap ? normLng(lng) : lng;
            return [
                originX + ((adjLng - centerLon) * Math.PI / 180) * scale,
                originY - (latToMercY(lat) - centerMercY) * scale
            ];
        };

        // 1. GeoJSON Landmasses
        const geo = opts.geoJSON || state.geoJSON;
        const visitedSet = new Set((trip.countries || []).map((c) => String(c).toLowerCase()));
        if (geo && Array.isArray(geo.features)) {
            const shifts = usePacificWrap ? [0, 360] : [-360, 0, 360];
            ctx.lineJoin = 'round';
            ctx.lineCap = 'round';
            for (const shift of shifts) {
                for (let fIdx = 0; fIdx < geo.features.length; fIdx++) {
                    const feature = geo.features[fIdx];
                    const geom = feature.geometry;
                    if (!geom || !geom.coordinates) continue;
                    const props = feature.properties || {};
                    const cName = String(props.ADMIN || props.name || props.NAME || '').toLowerCase();
                    const isVisited = visitedSet.has(cName);

                    ctx.beginPath();
                    const traceRing = (ring) => {
                        for (let i = 0; i < ring.length; i++) {
                            const pt = ring[i];
                            const x = originX + (((pt[0] + shift) - centerLon) * Math.PI / 180) * scale;
                            const y = originY - (latToMercY(pt[1]) - centerMercY) * scale;
                            if (i === 0) ctx.moveTo(x, y);
                            else ctx.lineTo(x, y);
                        }
                        ctx.closePath();
                    };
                    if (geom.type === 'Polygon') geom.coordinates.forEach(traceRing);
                    else if (geom.type === 'MultiPolygon') geom.coordinates.forEach((poly) => poly.forEach(traceRing));

                    ctx.fillStyle = isVisited ? visitedLandHex : landHex;
                    ctx.fill();
                    ctx.strokeStyle = hexToRgbaSafe(borderHex, isVisited ? 0.45 : 0.22);
                    ctx.lineWidth = Math.max(0.8, 1.0 * dpr);
                    ctx.stroke();
                }
            }
        }

        // 2. Build screen-space route legs with dampened playback weights so every leg's emoji shines
        const legs = trip.routeLegs || [];
        const drawnLegs = [];
        let totalWeight = 0;
        for (let i = 0; i < legs.length; i++) {
            const leg = legs[i];
            if (!leg.points || leg.points.length < 2) continue;
            const meta = getModeMeta(leg.mode);
            const emoji = leg.emoji || meta.emoji;
            let screenPts;
            if (leg.isFlight && leg.points.length === 2) {
                screenPts = buildCurvePoints(
                    project(leg.points[0][1], leg.points[0][0]),
                    project(leg.points[1][1], leg.points[1][0]),
                    40
                );
            } else {
                screenPts = leg.points.map((pt) => project(pt[1], pt[0]));
            }
            let legLen = 0;
            for (let k = 1; k < screenPts.length; k++) {
                legLen += Math.hypot(screenPts[k][0] - screenPts[k - 1][0], screenPts[k][1] - screenPts[k - 1][1]);
            }
            if (legLen < 0.5) continue;
            const weight = Math.pow(legLen, 0.55) + 18 * dpr;
            drawnLegs.push({ leg, meta, emoji, screenPts, legLen, startWeight: totalWeight, weight });
            totalWeight += weight;
        }

        // 3. Draw faint full ghost route during replay so user sees upcoming trajectory
        if (showMovingEmoji && progress < 0.999) {
            drawnLegs.forEach(({ meta, screenPts }) => {
                ctx.save();
                ctx.beginPath();
                ctx.moveTo(screenPts[0][0], screenPts[0][1]);
                for (let k = 1; k < screenPts.length; k++) ctx.lineTo(screenPts[k][0], screenPts[k][1]);
                ctx.strokeStyle = hexToRgbaSafe(accentHex, 0.16);
                ctx.lineWidth = Math.max(1.5, meta.width * 0.75) * dpr;
                ctx.setLineDash([4 * dpr, 6 * dpr]);
                ctx.stroke();
                ctx.restore();
            });
        }

        // 4. Draw active traversed legs & track current head point + transport emoji + travel direction
        const targetWeight = totalWeight * Math.max(0, Math.min(1, progress));
        let headPt = null;
        let headAngle = 0;
        let headEmoji = getTripModeEmojis(trip, 1)[0];
        let headMode = 'UNKNOWN';

        for (let i = 0; i < drawnLegs.length; i++) {
            const item = drawnLegs[i];
            if (progress < 1 && item.startWeight >= targetWeight) break;

            const legFrac = progress >= 1
                ? 1
                : Math.max(0, Math.min(1, (targetWeight - item.startWeight) / Math.max(1e-5, item.weight)));

            const visiblePts = [item.screenPts[0]];
            if (legFrac >= 0.999) {
                for (let k = 1; k < item.screenPts.length; k++) visiblePts.push(item.screenPts[k]);
                const lastIdx = item.screenPts.length - 1;
                headPt = item.screenPts[lastIdx];
                const prevPt = item.screenPts[Math.max(0, lastIdx - 1)];
                const dx = headPt[0] - prevPt[0];
                const dy = headPt[1] - prevPt[1];
                if (Math.hypot(dx, dy) > 0.25) headAngle = Math.atan2(dy, dx);
            } else {
                const want = item.legLen * legFrac;
                let walked = 0;
                for (let k = 1; k < item.screenPts.length; k++) {
                    const segD = Math.hypot(
                        item.screenPts[k][0] - item.screenPts[k - 1][0],
                        item.screenPts[k][1] - item.screenPts[k - 1][1]
                    );
                    if (walked + segD >= want) {
                        const t = segD > 0 ? (want - walked) / segD : 0;
                        const ix = item.screenPts[k - 1][0] + (item.screenPts[k][0] - item.screenPts[k - 1][0]) * t;
                        const iy = item.screenPts[k - 1][1] + (item.screenPts[k][1] - item.screenPts[k - 1][1]) * t;
                        visiblePts.push([ix, iy]);
                        headPt = [ix, iy];
                        const pPrev = item.screenPts[k - 1];
                        const pNext = item.screenPts[k];
                        const dx = pNext[0] - pPrev[0];
                        const dy = pNext[1] - pPrev[1];
                        if (Math.hypot(dx, dy) > 0.25) headAngle = Math.atan2(dy, dx);
                        break;
                    }
                    walked += segD;
                    visiblePts.push(item.screenPts[k]);
                }
            }
            headEmoji = item.emoji;
            headMode = item.leg.mode;

            if (visiblePts.length < 2) continue;

            const strokeColor = item.leg.isFlight
                ? accentHex
                : (item.leg.mode === 'IN_TRAIN' || item.leg.mode === 'IN_SUBWAY' ? secondaryHex : accentHex);

            // Route glow
            ctx.save();
            ctx.beginPath();
            ctx.moveTo(visiblePts[0][0], visiblePts[0][1]);
            for (let k = 1; k < visiblePts.length; k++) ctx.lineTo(visiblePts[k][0], visiblePts[k][1]);
            ctx.strokeStyle = hexToRgbaSafe(strokeColor, 0.28);
            ctx.lineWidth = (item.meta.width + 4.5) * dpr;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.stroke();

            // Main route stroke
            ctx.beginPath();
            ctx.moveTo(visiblePts[0][0], visiblePts[0][1]);
            for (let k = 1; k < visiblePts.length; k++) ctx.lineTo(visiblePts[k][0], visiblePts[k][1]);
            ctx.strokeStyle = strokeColor;
            ctx.lineWidth = item.meta.width * dpr;
            if (item.meta.dash && item.meta.dash.length) {
                ctx.setLineDash(item.meta.dash.map((d) => d * dpr));
            }
            ctx.stroke();
            ctx.restore();

            // Static midpoint transport emoji on long legs when not actively replaying (oriented along route line, no circle)
            if (!showMovingEmoji && item.legLen > 95 * dpr && visiblePts.length >= 4) {
                const midIdx = Math.floor(visiblePts.length / 2);
                const mid = visiblePts[midIdx];
                const before = visiblePts[Math.max(0, midIdx - 1)];
                const after = visiblePts[Math.min(visiblePts.length - 1, midIdx + 1)];
                const midAngle = Math.atan2(after[1] - before[1], after[0] - before[0]);
                drawOrientedEmoji(ctx, item.emoji, item.leg.mode, mid[0], mid[1], midAngle, 18 * dpr, 6 * dpr);
            }
        }

        // 5. Draw numbered stop markers + collision-checked labels
        const places = trip.places || [];
        const activeStopCount = progress >= 0.99
            ? places.length
            : Math.max(1, Math.ceil(places.length * progress));
        const placedRects = [];
        const overlaps = (rx, ry, rw, rh) => placedRects.some(
            (b) => !(rx + rw < b.x || rx > b.x + b.w || ry + rh < b.y || ry > b.y + b.h)
        );

        for (let i = 0; i < places.length; i++) {
            const p = places[i];
            const [sx, sy] = project(p.lng, p.lat);
            const isReached = i < activeStopCount;
            const isEndpoint = i === 0 || i === places.length - 1;
            const radius = (isEndpoint ? 11 : 8.5) * dpr;

            ctx.save();
            ctx.globalAlpha = isReached ? 1 : 0.32;

            ctx.beginPath();
            ctx.arc(sx, sy, radius, 0, Math.PI * 2);
            ctx.fillStyle = isEndpoint ? accentHex : landHex;
            ctx.fill();
            ctx.lineWidth = 2.4 * dpr;
            ctx.strokeStyle = isEndpoint ? inkHex : accentHex;
            ctx.stroke();

            ctx.fillStyle = isEndpoint ? (theme.isDark ? '#07101C' : '#FFFFFF') : inkHex;
            ctx.font = `700 ${Math.round(9.5 * dpr)}px "JetBrains Mono", monospace`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(String(i + 1), sx, sy + 0.5 * dpr);

            const labelText = p.name || p.cityState;
            if (labelText && (isEndpoint || places.length <= 10)) {
                ctx.font = `600 ${Math.round(12 * dpr)}px "DM Sans", sans-serif`;
                const textW = ctx.measureText(labelText).width;
                const lx = sx + radius + 7 * dpr;
                const ly = sy - 8 * dpr;
                const lh = 16 * dpr;
                if (lx + textW < w - 16 * dpr && !overlaps(lx - 2, ly - 2, textW + 6, lh + 4)) {
                    placedRects.push({ x: lx, y: ly, w: textW + 4, h: lh });
                    ctx.textAlign = 'left';
                    ctx.textBaseline = 'middle';
                    ctx.lineWidth = 3.6 * dpr;
                    ctx.strokeStyle = hexToRgbaSafe(bgHex, 0.9);
                    ctx.strokeText(labelText, lx, sy);
                    ctx.fillStyle = inkHex;
                    ctx.fillText(labelText, lx, sy);
                }
            }
            ctx.restore();
        }

        // 6. Animated moving Transport Emoji during Replay Route (emoji only, rotated/tilted along route line)
        if (showMovingEmoji && headPt) {
            drawOrientedEmoji(ctx, headEmoji, headMode, headPt[0], headPt[1], headAngle, 28 * dpr, 8 * dpr);
        }
    }

    function drawFallbackMapOverlayCanvas() {
        const canvas = document.getElementById('map-fallback-trip-canvas');
        if (!canvas || !state.activeTrip || !state.useFallbackCanvas) return;
        const rect = canvas.getBoundingClientRect();
        if (rect.width < 10 || rect.height < 10) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = Math.round(rect.width * dpr);
        const h = Math.round(rect.height * dpr);
        if (canvas.width !== w || canvas.height !== h) {
            canvas.width = w;
            canvas.height = h;
        }
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        const theme = getActiveThemePalette();
        renderTripCartographicToCanvas(ctx, w, h, state.activeTrip, theme, {
            dpr,
            progress: state.playback.playing ? state.playback.progress : 1,
            showMovingEmoji: state.playback.playing,
            zoom: state.fallbackView.zoom,
            panX: state.fallbackView.panX,
            panY: state.fallbackView.panY,
            padTopPx: Math.round(115 * dpr),
            padBottomPx: Math.round(190 * dpr),
            padSidePx: Math.round(48 * dpr)
        });
    }

    function renderTripOnFallbackCanvas(trip) {
        clearGoogleMapTripObjects();
        state.useFallbackCanvas = true;
        state.gMap = null;
        state.fallbackView.zoom = 1;
        state.fallbackView.panX = 0;
        state.fallbackView.panY = 0;

        const mapDiv = document.getElementById('map');
        if (mapDiv) mapDiv.classList.add('hidden');
        const fallbackCanvas = document.getElementById('map-fallback-trip-canvas');
        if (fallbackCanvas) fallbackCanvas.classList.remove('hidden');

        requestAnimationFrame(() => drawFallbackMapOverlayCanvas());
    }

    function showTripOnMapOverlay(trip, gMap) {
        if (!trip) return;
        stopPlayback();
        state.activeTrip = trip;
        state.playback.progress = 1;
        updateMapTripHud(trip);

        if (gMap && window.google && google.maps) {
            renderTripOnGoogleMap(trip, gMap);
        } else {
            renderTripOnFallbackCanvas(trip);
        }
    }

    function toggleMapTripPlayback() {
        if (!state.activeTrip) return;
        if (state.playback.playing) {
            stopPlayback();
            return;
        }

        state.playback.playing = true;
        if (state.playback.progress >= 0.99) {
            state.playback.progress = 0;
        }
        state.playback.lastTs = performance.now();
        updateHudPlayButton();

        const step = (now) => {
            if (!state.playback.playing || !state.activeTrip) return;
            const dt = Math.min(64, now - state.playback.lastTs);
            state.playback.lastTs = now;
            state.playback.progress = Math.min(1, state.playback.progress + dt / 5800);

            if (state.useFallbackCanvas) {
                drawFallbackMapOverlayCanvas();
            } else {
                updateGoogleMapPlaybackFrame(state.playback.progress);
            }

            if (state.playback.progress >= 1) {
                stopPlayback();
                if (state.useFallbackCanvas) {
                    drawFallbackMapOverlayCanvas();
                } else if (state.gEmojiOverlay) {
                    // Keep final emoji visible briefly, then keep replay highlight clean
                    updateGoogleMapPlaybackFrame(1);
                }
                return;
            }
            state.playback.rafId = requestAnimationFrame(step);
        };
        state.playback.rafId = requestAnimationFrame(step);
    }

    function stepActiveTripOnMap(delta) {
        if (!state.activeTrip || !state.trips.length) return;
        const idx = state.trips.findIndex((t) => t.id === state.activeTrip.id);
        if (idx < 0) return;
        const nextIdx = (idx + delta + state.trips.length) % state.trips.length;
        const nextTrip = state.trips[nextIdx];
        if (!nextTrip) return;
        showTripOnMapOverlay(nextTrip, state.gMap);
    }

    // ===== ROLE C: 9:16 SHAREABLE TRIP CARD & ANIMATED TRIP REPLAY RENDERER =====
    function drawTripShareCard(ctx, w, h, trip, theme, opts = {}) {
        const isPoster = Boolean(opts.isPoster);
        const isReplay = Boolean(opts.isReplay);
        const progress = opts.progress !== undefined ? opts.progress : 1;
        const dpr = w / 540; // ~2.0 at 1080x1920 so typography & emojis scale crisp
        const gradHex = theme.gradient_color || theme.bg || '#0B1522';
        const inkHex = theme.isDark ? '#F8FAFC' : (theme.text || '#0F172A');
        const inkMuted = hexToRgbaSafe(inkHex, 0.72);
        const accentHex = theme.road_motorway || '#38BDF8';

        // 1. Render cartographic trip route canvas
        renderTripCartographicToCanvas(ctx, w, h, trip, theme, {
            dpr,
            geoJSON: opts.geoJSON || state.geoJSON,
            progress,
            showMovingEmoji: isReplay,
            padTopPx: Math.round(h * 0.25),
            padBottomPx: Math.round(h * 0.23),
            padSidePx: Math.round(w * 0.09)
        });

        // 2. Smooth MapToPoster top & bottom vertical gradient fades (no grid!)
        const topFadeH = Math.round(h * 0.30);
        const topFade = ctx.createLinearGradient(0, 0, 0, topFadeH);
        topFade.addColorStop(0, hexToRgbaSafe(gradHex, 0.96));
        topFade.addColorStop(0.55, hexToRgbaSafe(gradHex, 0.78));
        topFade.addColorStop(1, hexToRgbaSafe(gradHex, 0));
        ctx.fillStyle = topFade;
        ctx.fillRect(0, 0, w, topFadeH);

        const botFadeY = Math.round(h * 0.72);
        const botFade = ctx.createLinearGradient(0, botFadeY, 0, h);
        botFade.addColorStop(0, hexToRgbaSafe(gradHex, 0));
        botFade.addColorStop(0.45, hexToRgbaSafe(gradHex, 0.82));
        botFade.addColorStop(1, hexToRgbaSafe(gradHex, 0.98));
        ctx.fillStyle = botFade;
        ctx.fillRect(0, botFadeY, w, h - botFadeY);

        // Optional crisp MapToPoster frame border for poster_view
        if (isPoster) {
            ctx.save();
            const inset = Math.round(w * 0.045);
            ctx.strokeStyle = hexToRgbaSafe(inkHex, 0.28);
            ctx.lineWidth = Math.max(2, Math.round(2.5 * dpr));
            ctx.strokeRect(inset, inset, w - inset * 2, h - inset * 2);
            ctx.restore();
        }

        // 3. Top Header Typography (Date kicker + City/State Origin -> Destination + Mode Emojis)
        ctx.save();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        const kicker = isReplay
            ? `TRIP REPLAY · ${formatDateRange(trip.startTime, trip.endTime).toUpperCase()}`
            : `${formatDateRange(trip.startTime, trip.endTime).toUpperCase()}`;
        ctx.fillStyle = accentHex;
        ctx.font = `700 ${Math.round(13 * dpr)}px "JetBrains Mono", monospace`;
        ctx.fillText(truncateText(ctx, kicker, w * 0.84), w * 0.5, Math.round(h * 0.085));

        const titleSize = trip.title.length > 34 ? Math.round(28 * dpr) : (trip.title.length > 22 ? Math.round(33 * dpr) : Math.round(40 * dpr));
        ctx.font = `800 ${titleSize}px "Bricolage Grotesque", "DM Sans", sans-serif`;
        const titleLines = wrapLines(ctx, trip.title, w * 0.84, 2);
        ctx.fillStyle = inkHex;
        let titleY = Math.round(h * 0.135);
        titleLines.forEach((line) => {
            ctx.fillText(line, w * 0.5, titleY);
            titleY += Math.round(titleSize * 1.15);
        });

        const emojisStr = getTripModeEmojis(trip, 4).join('  ');
        const subMeta = `${emojisStr}   ·   ${formatDistanceKm(trip.totalDistanceKm)}   ·   ${trip.durationDays} ${trip.durationDays === 1 ? 'day' : 'days'}`;
        ctx.fillStyle = inkMuted;
        ctx.font = `600 ${Math.round(16 * dpr)}px "DM Sans", sans-serif`;
        ctx.fillText(truncateText(ctx, subMeta, w * 0.84), w * 0.5, titleY + Math.round(14 * dpr));

        // 4. Bottom Stops / Route Summary + Branding
        const stopNames = (trip.places || []).map((p) => p.name).filter(Boolean).slice(0, 5);
        if (stopNames.length > 0) {
            ctx.fillStyle = inkHex;
            ctx.font = `700 ${Math.round(15 * dpr)}px "DM Sans", sans-serif`;
            const stopTrail = stopNames.join('  →  ');
            ctx.fillText(truncateText(ctx, stopTrail, w * 0.84), w * 0.5, Math.round(h * 0.845));
        }

        const stopsCount = trip.placesCount || (trip.places ? trip.places.length : 0);
        const legModes = (trip.transportModes || []).slice(0, 3).map((m) => `${m.emoji || getModeMeta(m.type).emoji} ${getModeMeta(m.type).label}`).join('  ·  ');
        const bottomDetail = [
            stopsCount > 0 ? `${stopsCount} ${stopsCount === 1 ? 'stop' : 'stops'}` : '',
            legModes
        ].filter(Boolean).join('   ·   ');
        if (bottomDetail) {
            ctx.fillStyle = accentHex;
            ctx.font = `600 ${Math.round(13.5 * dpr)}px "JetBrains Mono", monospace`;
            ctx.fillText(truncateText(ctx, bottomDetail, w * 0.84), w * 0.5, Math.round(h * 0.885));
        }

        // Progress bar subtly along the bottom during Replay
        if (isReplay) {
            const barW = Math.round(w * 0.56);
            const barH = Math.max(4, Math.round(3.5 * dpr));
            const barX = Math.round((w - barW) / 2);
            const barY = Math.round(h * 0.916);
            ctx.fillStyle = hexToRgbaSafe(inkHex, 0.18);
            ctx.beginPath();
            ctx.roundRect(barX, barY, barW, barH, 999);
            ctx.fill();
            ctx.fillStyle = accentHex;
            ctx.beginPath();
            ctx.roundRect(barX, barY, Math.max(barH, Math.round(barW * Math.max(0, Math.min(1, progress)))), barH, 999);
            ctx.fill();
        }

        ctx.fillStyle = inkMuted;
        ctx.font = `600 ${Math.round(12 * dpr)}px "JetBrains Mono", monospace`;
        ctx.fillText('MYTRAVELRECAP.COM', w * 0.5, Math.round(h * 0.946));
        ctx.restore();
    }

    async function recordTripReplayVideo(trip, theme) {
        const recCanvas = document.createElement('canvas');
        recCanvas.width = 720;
        recCanvas.height = 1280;
        const ctx = recCanvas.getContext('2d');
        if (!ctx) throw new Error('Canvas unavailable');

        const canRecord = typeof recCanvas.captureStream === 'function' && typeof MediaRecorder !== 'undefined';
        if (!canRecord) {
            drawTripShareCard(ctx, recCanvas.width, recCanvas.height, trip, theme, {
                isReplay: true,
                progress: 0.72
            });
            const pngBlob = await new Promise((resolve) => recCanvas.toBlob(resolve, 'image/png'));
            return { blob: pngBlob, ext: 'png', mime: 'image/png' };
        }

        const mimeCandidates = [
            'video/webm;codecs=vp9',
            'video/webm;codecs=vp8',
            'video/webm',
            'video/mp4'
        ];
        const mimeType = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || '';
        const stream = recCanvas.captureStream(30);
        const recorder = new MediaRecorder(stream, mimeType ? { mimeType, videoBitsPerSecond: 3200000 } : undefined);
        const chunks = [];
        recorder.ondataavailable = (ev) => {
            if (ev.data && ev.data.size > 0) chunks.push(ev.data);
        };

        const donePromise = new Promise((resolve) => {
            recorder.onstop = () => {
                const type = mimeType || 'video/webm';
                const ext = type.includes('mp4') ? 'mp4' : 'webm';
                resolve({ blob: new Blob(chunks, { type }), ext, mime: type });
            };
        });

        recorder.start(100);
        const durationMs = 4600;
        const holdEndMs = 800;
        const startTs = performance.now();

        await new Promise((resolve) => {
            const tick = (now) => {
                const elapsed = now - startTs;
                const progress = Math.min(1, elapsed / durationMs);
                drawTripShareCard(ctx, recCanvas.width, recCanvas.height, trip, theme, {
                    isReplay: true,
                    progress
                });
                if (elapsed < durationMs + holdEndMs) {
                    requestAnimationFrame(tick);
                } else {
                    resolve();
                }
            };
            requestAnimationFrame(tick);
        });

        recorder.stop();
        stream.getTracks().forEach((tr) => tr.stop());
        return donePromise;
    }

    // ===== INTERACTION BINDINGS =====
    function bindInteractions() {
        if (state.bound) return;
        state.bound = true;

        const replayBtn = document.getElementById('map-trip-replay-btn');
        if (replayBtn) replayBtn.addEventListener('click', toggleMapTripPlayback);

        const allPinsBtn = document.getElementById('map-trip-all-pins-btn');
        if (allPinsBtn) {
            allPinsBtn.addEventListener('click', () => {
                clearMapTripMode();
                if (typeof state.onShowAllPins === 'function') {
                    state.onShowAllPins();
                }
            });
        }

        const prevBtn = document.getElementById('map-trip-prev-btn');
        if (prevBtn) prevBtn.addEventListener('click', () => stepActiveTripOnMap(-1));

        const nextBtn = document.getElementById('map-trip-next-btn');
        if (nextBtn) nextBtn.addEventListener('click', () => stepActiveTripOnMap(1));

        // Pan & zoom on fallback canvas inside #map-overlay
        const fallbackCanvas = document.getElementById('map-fallback-trip-canvas');
        if (fallbackCanvas) {
            fallbackCanvas.addEventListener('wheel', (e) => {
                if (!state.useFallbackCanvas) return;
                e.preventDefault();
                const factor = e.deltaY < 0 ? 1.18 : 0.85;
                state.fallbackView.zoom = Math.max(0.75, Math.min(8, state.fallbackView.zoom * factor));
                drawFallbackMapOverlayCanvas();
            }, { passive: false });

            fallbackCanvas.addEventListener('pointerdown', (e) => {
                if (!state.useFallbackCanvas) return;
                state.fallbackView.dragging = true;
                state.fallbackView.lastX = e.clientX;
                state.fallbackView.lastY = e.clientY;
                fallbackCanvas.setPointerCapture(e.pointerId);
            });

            fallbackCanvas.addEventListener('pointermove', (e) => {
                if (!state.useFallbackCanvas || !state.fallbackView.dragging) return;
                state.fallbackView.panX += (e.clientX - state.fallbackView.lastX);
                state.fallbackView.panY += (e.clientY - state.fallbackView.lastY);
                state.fallbackView.lastX = e.clientX;
                state.fallbackView.lastY = e.clientY;
                drawFallbackMapOverlayCanvas();
            });

            const endDrag = () => { state.fallbackView.dragging = false; };
            fallbackCanvas.addEventListener('pointerup', endDrag);
            fallbackCanvas.addEventListener('pointercancel', endDrag);
        }

        window.addEventListener('resize', () => {
            if (state.useFallbackCanvas && state.activeTrip) {
                drawFallbackMapOverlayCanvas();
            }
        }, { passive: true });
    }

    // ===== PUBLIC API =====
    const TripExplorer = {
        init(options = {}) {
            if (options.geoJSON) state.geoJSON = options.geoJSON;
            if (typeof options.getTheme === 'function') state.getTheme = options.getTheme;
            if (typeof options.onOpenTripOnMap === 'function') state.onOpenTripOnMap = options.onOpenTripOnMap;
            if (typeof options.onShareTrip === 'function') state.onShareTrip = options.onShareTrip;
            if (typeof options.onShowAllPins === 'function') state.onShowAllPins = options.onShowAllPins;
            bindInteractions();
        },
        setGeoJSON(geoJSON) {
            state.geoJSON = geoJSON;
            if (state.useFallbackCanvas && state.activeTrip) {
                drawFallbackMapOverlayCanvas();
            }
        },
        setTrips(trips, activeYear) {
            state.trips = Array.isArray(trips) ? trips : [];
            state.activeYear = activeYear !== undefined ? activeYear : state.activeYear;
            bindInteractions();
            renderStoryTripsPreview(state.activeYear);
        },
        updateForYear(activeYear) {
            state.activeYear = activeYear;
            renderStoryTripsPreview(activeYear);
        },
        getTrips() {
            return state.trips || [];
        },
        getTripsForYear,
        getTripById,
        getTripModeEmojis,
        getModeMeta,
        formatDateRange,
        formatDistanceKm,
        showTripOnMapOverlay,
        clearMapTripMode,
        isTripMapActive() {
            return Boolean(state.activeTrip);
        },
        getActiveMapTrip() {
            return state.activeTrip;
        },
        drawTripShareCard,
        recordTripReplayVideo,
        refreshTheme() {
            if (!state.activeTrip) return;
            if (state.useFallbackCanvas) {
                drawFallbackMapOverlayCanvas();
            } else if (state.gMap) {
                renderTripOnGoogleMap(state.activeTrip, state.gMap);
            }
        }
    };

    root.TripExplorer = TripExplorer;
})(typeof window !== 'undefined' ? window : globalThis);
