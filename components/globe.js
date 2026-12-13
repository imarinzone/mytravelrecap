// Single fetch/cache for world GeoJSON so background and main globe share one load (local /data/countries.geojson primary, remote fallback)
const LOCAL_WORLD_GEOJSON_URL = "/data/countries.geojson";
const WORLD_GEOJSON_URL = "https://raw.githubusercontent.com/holtzy/D3-graph-gallery/master/DATA/world.geojson";
let worldGeoJSONPromise = null;
function getWorldGeoJSON() {
    if (!worldGeoJSONPromise) {
        worldGeoJSONPromise = (async function () {
            try {
                const localData = await d3.json(LOCAL_WORLD_GEOJSON_URL);
                if (localData && Array.isArray(localData.features) && localData.features.length > 0) {
                    return localData;
                }
            } catch (e) { /* fall through to cache / remote */ }
            if (typeof geodataCache !== 'undefined' && typeof geodataCache.get === 'function') {
                try {
                    const cached = await geodataCache.get('world_geojson_v1');
                    if (cached) return cached;
                } catch (e) { /* fall through to fetch */ }
            }
            const data = await d3.json(WORLD_GEOJSON_URL);
            if (typeof geodataCache !== 'undefined' && typeof geodataCache.set === 'function') {
                geodataCache.set('world_geojson_v1', data).catch(function () {});
            }
            return data;
        })();
    }
    return worldGeoJSONPromise;
}

class Globe {
    constructor(containerId, visitedCountries) {
        this.container = document.getElementById(containerId);
        this.visitedCountries = new Set(visitedCountries.map(c => c.toLowerCase())); // Normalize for comparison
        this.width = 450;
        this.height = 450;
        this.sensitivity = 75;
        this.svg = null;
        this.overlayCanvas = null;
        this.overlayCtx = null;
        this.overlayRafId = null;
        this.projection = null;
        this.path = null;
        this.countries = null;
        this.oceanCircle = null;
        this.rotationTimer = null;
        this.scrollProgress = 0;
        this.overlayMode = 'arcs';
        this.travelPoints = [];
        this.focusPoint = null;
        this.lastOverlayTime = 0;
        
        // Theme colors
        this.themes = {
            dark: {
                ocean: '#111827',
                oceanStroke: '#334155',
                country: '#334155',
                countryStroke: '#1e293b',
                visited: '#38bdf8',
                accent: '#38bdf8',
                accentSecondary: '#94a3b8',
                glow: 'rgba(56,189,248,0.2)',
                parallel: 'rgba(148,163,184,0.5)'
            },
            light: {
                ocean: '#60a5fa',          // Blue ocean
                oceanStroke: '#3b82f6',
                country: '#4ade80',         // Green land
                countryStroke: '#22c55e',   // Darker green stroke
                visited: '#f97316',         // Orange for visited (stands out on green)
                accent: '#f97316',
                accentSecondary: '#2563eb',
                glow: 'rgba(59,130,246,0.15)',
                parallel: 'rgba(59,130,246,0.45)'
            }
        };

        if (!this.container) {
            console.error(`Globe container #${containerId} not found`);
            return;
        }

        this.init();
        this.setupThemeListener();
    }

    getCurrentTheme() {
        const posterThemeId = document.body.getAttribute('data-map-poster-theme');
        if (posterThemeId && window.MapPosterEngine && typeof window.MapPosterEngine.getMapPosterTheme === 'function') {
            const t = window.MapPosterEngine.getMapPosterTheme(posterThemeId);
            return {
                ocean: t.water || t.bg,
                oceanStroke: t.road_tertiary || t.text,
                country: t.bg,
                countryStroke: t.road_secondary || t.road_tertiary || t.text,
                visited: t.road_motorway || t.text,
                accent: t.road_motorway || t.text,
                accentSecondary: t.road_primary || t.road_secondary || t.text,
                glow: window.MapPosterEngine.toRgba(t.road_motorway || t.text, 0.25),
                parallel: window.MapPosterEngine.toRgba(t.road_primary || t.text, 0.55)
            };
        }
        const key = document.body.getAttribute('data-globe-map-style') || 'dark';
        return this.themes[key] || this.themes.dark;
    }

    toRgba(color, alpha = 1) {
        if (window.MapPosterEngine && typeof window.MapPosterEngine.toRgba === 'function') {
            return window.MapPosterEngine.toRgba(color, alpha);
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
            if (hex.length === 3) hex = hex.split('').map(c => c + c).join('');
            if (/^[0-9a-fA-F]{6}$/.test(hex)) {
                return `rgba(${parseInt(hex.slice(0, 2), 16)}, ${parseInt(hex.slice(2, 4), 16)}, ${parseInt(hex.slice(4, 6), 16)}, ${a})`;
            }
        }
        return `rgba(56, 189, 248, ${a})`;
    }

    isCountryVisited(countryName) {
        const raw = (countryName || '').toLowerCase();
        if (this.visitedCountries.has(raw)) return true;
        if (window.MapPosterEngine && typeof window.MapPosterEngine.normalizeCountryName === 'function') {
            const norm = window.MapPosterEngine.normalizeCountryName(countryName);
            for (const v of this.visitedCountries) {
                if (window.MapPosterEngine.normalizeCountryName(v) === norm) return true;
            }
        }
        return false;
    }

    init() {
        const theme = this.getCurrentTheme();
        
        // Create SVG
        this.svg = d3.select(this.container).append("svg")
            .attr("viewBox", `0 0 ${this.width} ${this.height}`)
            .attr("preserveAspectRatio", "xMidYMid meet")
            .style("cursor", "grab")
            .attr("width", "100%")
            .attr("height", "100%")
            .style("width", "100%")
            .style("height", "100%")
            .style("display", "block")
            .attr("class", "globe-svg");

        // Create viewBox-synchronized animated overlay canvas (132% box centered on globe so arcs/orbits never clip)
        const overlayCanvas = document.createElement("canvas");
        overlayCanvas.className = "globe-overlay-canvas";
        overlayCanvas.setAttribute("aria-hidden", "true");
        this.container.appendChild(overlayCanvas);
        this.overlayCanvas = overlayCanvas;
        this.overlayCtx = overlayCanvas.getContext("2d");

        // Projection
        this.projection = d3.geoOrthographic()
            .scale(200)
            .center([0, 0])
            .rotate([0, -30])
            .translate([this.width / 2, this.height / 2]);

        this.initialScale = this.projection.scale();
        this.path = d3.geoPath().projection(this.projection);

        // Latitude parallel: equator only (shown on share image via CSS .share-capture)
        this.parallelsData = [{
            type: 'Feature',
            geometry: {
                type: 'LineString',
                coordinates: d3.range(-180, 181, 2).map(lon => [lon, 0])
            }
        }];

        // Glow filter
        const defs = this.svg.append("defs");
        const filter = defs.append("filter").attr("id", "glow");
        filter.append("feGaussianBlur").attr("stdDeviation", "2").attr("result", "coloredBlur");
        const feMerge = filter.append("feMerge");
        feMerge.append("feMergeNode").attr("in", "coloredBlur");
        feMerge.append("feMergeNode").attr("in", "SourceGraphic");

        // Background circle/ocean
        this.oceanCircle = this.svg.append("circle")
            .attr("fill", theme.ocean)
            .attr("stroke", theme.oceanStroke)
            .attr("stroke-width", "1")
            .attr("cx", this.width / 2)
            .attr("cy", this.height / 2)
            .attr("r", this.initialScale);

        // Graticule network (subtle cartographic latitude/longitude lines matching MapToPoster theme)
        this.graticuleGenerator = d3.geoGraticule().step([30, 30]);

        // Use shared world GeoJSON cache (single fetch for background + main globe)
        getWorldGeoJSON().then((data) => {
            const worldGroup = this.svg.append("g");
            this.worldData = data;

            // Keep ocean clean without grid lines
            this.graticulePath = null;

            this.countries = worldGroup.append("g")
                .selectAll("path")
                .data(data.features)
                .enter()
                .append("path")
                .attr("d", this.path)
                .attr("fill", (d) => {
                    const countryName = (d.properties && (d.properties.name || d.properties.ADMIN || d.properties.NAME)) || "";
                    if (this.isCountryVisited(countryName)) {
                        return theme.visited;
                    }
                    return theme.country;
                })
                .attr("stroke", theme.countryStroke)
                .attr("stroke-width", 0.38);

            // Latitude line (dotted) — in front of land; visible only when capturing share image (CSS .share-capture)
            const parallelsGroup = this.svg.append("g").attr("class", "globe-parallels globe-parallels-share-only");
            this.parallels = parallelsGroup.selectAll("path")
                .data(this.parallelsData)
                .enter()
                .append("path")
                .attr("d", this.path)
                .attr("fill", "none")
                .attr("stroke", theme.parallel)
                .attr("stroke-width", 0.8)
                .attr("stroke-dasharray", "3,3");

            this.startRotation();
            this.setupDrag();
            this.updateContainerTransform();
            this.startOverlayLoop();
        }).catch(err => console.error("Error loading world data:", err));
    }

    setTravelPoints(stops, focusPoint = null) {
        const clean = [];
        if (Array.isArray(stops)) {
            for (let i = 0; i < stops.length && clean.length < 28; i++) {
                const s = stops[i];
                if (!s || !Number.isFinite(s.lat) || !Number.isFinite(s.lng)) continue;
                const prev = clean[clean.length - 1];
                if (!prev || Math.hypot(s.lat - prev.lat, s.lng - prev.lng) > 1.4) {
                    clean.push({ lat: s.lat, lng: s.lng, name: s.name || '' });
                }
            }
        }
        this.travelPoints = clean;
        if (focusPoint && Number.isFinite(focusPoint.lat) && Number.isFinite(focusPoint.lng)) {
            this.focusPoint = { lat: focusPoint.lat, lng: focusPoint.lng, name: focusPoint.name || '' };
        } else if (!this.focusPoint && clean.length > 0) {
            this.focusPoint = clean[0];
        }
        this.renderOverlay(performance.now());
    }

    setOverlayMode(mode) {
        if (!mode || this.overlayMode === mode) return;
        this.overlayMode = mode;
        this.renderOverlay(performance.now());
    }

    setVisitedCountries(countriesList) {
        const list = Array.isArray(countriesList) ? countriesList : [];
        this.visitedCountries = new Set(list.map((c) => String(c || '').toLowerCase()).filter(Boolean));
        if (this.countries) {
            this.updateTheme();
        }
    }

    getScreenGeometry() {
        if (!this.svg || !this.svg.node()) return null;
        const svgRect = this.svg.node().getBoundingClientRect();
        if (!svgRect || svgRect.width < 10 || svgRect.height < 10) return null;
        const scale = Math.min(svgRect.width / this.width, svgRect.height / this.height);
        const svgOriginX = svgRect.left + (svgRect.width - this.width * scale) / 2;
        const svgOriginY = svgRect.top + (svgRect.height - this.height * scale) / 2;
        const globeRadius = (this.projection ? this.projection.scale() : this.initialScale) * scale;
        return {
            svgRect,
            scale,
            svgOriginX,
            svgOriginY,
            clientCx: svgOriginX + (this.width * 0.5) * scale,
            clientCy: svgOriginY + (this.height * 0.5) * scale,
            radiusPx: globeRadius
        };
    }

    /** Project [lng, lat] using the EXACT live orthographic projection & compute front-hemisphere visibility */
    projectPointToSvg(lng, lat) {
        if (!this.projection || !Number.isFinite(lng) || !Number.isFinite(lat)) return null;
        const rot = this.projection.rotate();
        const centerGeo = [-rot[0], -rot[1]];
        const angularDist = d3.geoDistance([lng, lat], centerGeo);
        if (angularDist >= Math.PI / 2) {
            return { visible: false, visibility: 0, angularDist };
        }
        const projected = this.projection([lng, lat]);
        if (!projected || !Number.isFinite(projected[0]) || !Number.isFinite(projected[1])) {
            return { visible: false, visibility: 0, angularDist };
        }
        // Smooth fade near the spherical horizon limb so points never pop harshly
        const horizonMargin = (Math.PI / 2) - angularDist;
        const visibility = Math.max(0, Math.min(1, horizonMargin / 0.24));
        return {
            x: projected[0],
            y: projected[1],
            visible: true,
            visibility,
            angularDist
        };
    }

    startOverlayLoop() {
        if (this.overlayRafId) cancelAnimationFrame(this.overlayRafId);
        const prefersReducedMotion = typeof window.matchMedia === 'function'
            && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        const tick = (nowMs) => {
            if (!this.overlayCanvas || !this.overlayCanvas.isConnected) {
                this.overlayRafId = null;
                return;
            }
            this.renderOverlay(nowMs || performance.now());
            if (!prefersReducedMotion) {
                this.overlayRafId = requestAnimationFrame(tick);
            }
        };
        this.overlayRafId = requestAnimationFrame(tick);
    }

    renderOverlay(nowMs) {
        if (!this.overlayCanvas || !this.overlayCtx || !this.svg || !this.projection) return;
        const svgNode = this.svg.node();
        if (!svgNode) return;

        // Skip drawing when hidden (e.g. map overlay open or background globe hidden)
        if (this.container.classList.contains('hidden') || parseFloat(getComputedStyle(this.container).opacity) <= 0.01) {
            return;
        }

        const svgRect = svgNode.getBoundingClientRect();
        const canvasRect = this.overlayCanvas.getBoundingClientRect();
        if (svgRect.width < 16 || svgRect.height < 16 || canvasRect.width < 16 || canvasRect.height < 16) return;

        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const targetW = Math.max(1, Math.round(canvasRect.width * dpr));
        const targetH = Math.max(1, Math.round(canvasRect.height * dpr));
        if (this.overlayCanvas.width !== targetW || this.overlayCanvas.height !== targetH) {
            this.overlayCanvas.width = targetW;
            this.overlayCanvas.height = targetH;
        }

        const ctx = this.overlayCtx;
        ctx.save();
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, canvasRect.width, canvasRect.height);

        // Exact pixel mapping from SVG viewBox (0..450) to overlayCanvas CSS pixels — 100% screen-size independent!
        const scale = Math.min(svgRect.width / this.width, svgRect.height / this.height);
        const svgOriginX = svgRect.left + (svgRect.width - this.width * scale) / 2;
        const svgOriginY = svgRect.top + (svgRect.height - this.height * scale) / 2;
        const mapSvg = (sx, sy) => [
            (svgOriginX + sx * scale) - canvasRect.left,
            (svgOriginY + sy * scale) - canvasRect.top
        ];

        const [globeCx, globeCy] = mapSvg(this.width * 0.5, this.height * 0.5);
        const globeRadius = this.projection.scale() * scale;
        const timeSec = (nowMs || 0) * 0.001;
        const theme = this.getCurrentTheme();
        const accent = theme.accent || theme.visited || '#38bdf8';
        const secondary = theme.accentSecondary || theme.parallel || '#94a3b8';

        // Use real timeline stops if loaded; skip points on empty background globe before upload
        const stops = this.travelPoints;
        const hasStops = stops && stops.length > 0;
        const mode = this.overlayMode || 'arcs';

        // Helper: draw true 3D spherical geodesic arc between two coordinates with subtle radial lift
        const drawSphericalArc = (a, b, idx, showComet = true) => {
            const interp = d3.geoInterpolate([a.lng, a.lat], [b.lng, b.lat]);
            const angularSpan = d3.geoDistance([a.lng, a.lat], [b.lng, b.lat]);
            if (angularSpan < 0.03) return;

            const steps = Math.max(14, Math.min(36, Math.round(angularSpan * 18)));
            const liftMax = Math.min(globeRadius * 0.16, globeRadius * (0.04 + angularSpan * 0.07));
            const rot = this.projection.rotate();
            const centerGeo = [-rot[0], -rot[1]];

            const arcPts = [];
            for (let s = 0; s <= steps; s++) {
                const u = s / steps;
                const geo = interp(u);
                const dist = d3.geoDistance(geo, centerGeo);
                if (dist >= Math.PI / 2) {
                    arcPts.push(null);
                    continue;
                }
                const proj = this.projection(geo);
                if (!proj) {
                    arcPts.push(null);
                    continue;
                }
                const [baseX, baseY] = mapSvg(proj[0], proj[1]);
                const lift = Math.sin(u * Math.PI) * liftMax;
                const dx = baseX - globeCx;
                const dy = baseY - globeCy;
                const len = Math.hypot(dx, dy) || 1;
                const horizonFade = Math.max(0, Math.min(1, ((Math.PI / 2) - dist) / 0.2));
                arcPts.push({
                    x: baseX + (dx / len) * lift,
                    y: baseY + (dy / len) * lift,
                    u,
                    alpha: horizonFade
                });
            }

            // Draw visible front-hemisphere spans of the geodesic arc
            ctx.strokeStyle = this.toRgba(accent, mode === 'arcs' ? 0.52 : 0.34);
            ctx.lineWidth = Math.max(1.1, globeRadius * 0.0085);
            ctx.beginPath();
            let drawing = false;
            for (let s = 0; s < arcPts.length; s++) {
                const pt = arcPts[s];
                if (!pt) {
                    drawing = false;
                    continue;
                }
                if (!drawing) {
                    ctx.moveTo(pt.x, pt.y);
                    drawing = true;
                } else {
                    ctx.lineTo(pt.x, pt.y);
                }
            }
            ctx.stroke();

            // Animated glowing comet traveling along the true 3D geodesic arc
            if (showComet) {
                const t = ((timeSec * 0.34) + idx * 0.27) % 1;
                const floatIdx = t * steps;
                const lo = Math.floor(floatIdx);
                const hi = Math.min(steps, lo + 1);
                const frac = floatIdx - lo;
                const p0 = arcPts[lo];
                const p1 = arcPts[hi];
                if (p0 && p1) {
                    const cxPt = p0.x + (p1.x - p0.x) * frac;
                    const cyPt = p0.y + (p1.y - p0.y) * frac;
                    const vis = Math.min(p0.alpha, p1.alpha);
                    const dotR = Math.max(2.4, globeRadius * 0.017);

                    // Soft glow halo
                    ctx.fillStyle = this.toRgba(accent, 0.28 * vis);
                    ctx.beginPath();
                    ctx.arc(cxPt, cyPt, dotR * 2.2, 0, Math.PI * 2);
                    ctx.fill();

                    // Bright core
                    ctx.fillStyle = this.toRgba(accent, 0.96 * vis);
                    ctx.beginPath();
                    ctx.arc(cxPt, cyPt, dotR, 0, Math.PI * 2);
                    ctx.fill();
                }
            }
        };

        // 1. Mode-specific outer globe geometry (ALWAYS centered on exact globeCx/globeCy & scaled to globeRadius!)
        if (mode === 'countries') {
            for (let r = 1; r <= 2; r++) {
                const rad = globeRadius * (1.06 + r * 0.085) + Math.sin(timeSec * 0.9 + r) * (globeRadius * 0.012);
                ctx.strokeStyle = this.toRgba(secondary, 0.28 - r * 0.07);
                ctx.lineWidth = r === 1 ? 1.3 : 0.9;
                ctx.setLineDash(r === 2 ? [5, 7] : []);
                ctx.beginPath();
                ctx.arc(globeCx, globeCy, rad, 0, Math.PI * 2);
                ctx.stroke();
            }
            ctx.setLineDash([]);
        } else if (mode === 'orbit' || mode === 'atlas') {
            const rx = globeRadius * 1.18;
            const ry = globeRadius * 0.42;
            // Exact angle alpha where the tilted ellipse crosses behind the globe's spherical silhouette (x^2 + y^2 = R^2)
            const denom = Math.max(1, rx * rx - ry * ry);
            const sinSq = Math.max(0, Math.min(1, (rx * rx - globeRadius * globeRadius) / denom));
            const alpha = Math.asin(Math.sqrt(sinSq));

            ctx.save();
            ctx.translate(globeCx, globeCy);
            ctx.rotate(-0.22 + Math.sin(timeSec * 0.25) * 0.04);

            // Draw ONLY the front/visible portion of the orbit (-alpha -> 0 -> PI/2 -> PI -> PI + alpha);
            // the back arc (PI + alpha -> 2*PI - alpha) is cleanly occluded behind the globe
            ctx.strokeStyle = this.toRgba(accent, 0.46);
            ctx.lineWidth = 1.45;
            ctx.setLineDash([8, 7]);
            ctx.lineDashOffset = -(timeSec * 22);
            ctx.beginPath();
            ctx.ellipse(0, 0, rx, ry, 0, -alpha, Math.PI + alpha, false);
            ctx.stroke();
            ctx.setLineDash([]);

            // Revolving satellite dot: hide smoothly whenever it passes behind the globe
            const rawOrbT = timeSec * 0.65;
            const orbT = ((rawOrbT % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
            const hiddenStart = Math.PI + alpha;
            const hiddenEnd = Math.PI * 2 - alpha;
            if (orbT <= hiddenStart || orbT >= hiddenEnd) {
                const ox = Math.cos(orbT) * rx;
                const oy = Math.sin(orbT) * ry;
                // Smooth horizon limb fade right at entry/exit behind the sphere
                let edgeFade = 1;
                const fadeMargin = 0.1;
                if (orbT > hiddenStart - fadeMargin && orbT <= hiddenStart) {
                    edgeFade = Math.max(0, (hiddenStart - orbT) / fadeMargin);
                } else if (orbT >= hiddenEnd && orbT < hiddenEnd + fadeMargin) {
                    edgeFade = Math.max(0, (orbT - hiddenEnd) / fadeMargin);
                }
                const dotR = Math.max(2.6, globeRadius * 0.018);

                ctx.fillStyle = this.toRgba(accent, 0.28 * edgeFade);
                ctx.beginPath();
                ctx.arc(ox, oy, dotR * 2.1, 0, Math.PI * 2);
                ctx.fill();

                ctx.fillStyle = this.toRgba(accent, 0.94 * edgeFade);
                ctx.beginPath();
                ctx.arc(ox, oy, dotR, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.restore();
        } else if (mode === 'meridian' || mode === 'canopy') {
            // Subtle degree ring around globe perimeter
            const tickOuter = globeRadius * 1.07;
            const tickInner = globeRadius * 1.02;
            ctx.strokeStyle = this.toRgba(secondary, 0.32);
            ctx.lineWidth = 1;
            for (let deg = 0; deg < 360; deg += 15) {
                const a = (deg * Math.PI / 180) + timeSec * 0.06;
                ctx.beginPath();
                ctx.moveTo(globeCx + Math.cos(a) * tickInner, globeCy + Math.sin(a) * tickInner);
                ctx.lineTo(globeCx + Math.cos(a) * tickOuter, globeCy + Math.sin(a) * tickOuter);
                ctx.stroke();
            }
        }

        // 2. Geodesic flight/travel arcs pinned strictly to the 3D sphere
        if (hasStops && (mode === 'arcs' || mode === 'corridors' || mode === 'atlas' || mode === 'orbit')) {
            const maxArcs = Math.min(stops.length - 1, mode === 'arcs' ? 14 : 8);
            for (let i = 1; i <= maxArcs; i++) {
                drawSphericalArc(stops[i - 1], stops[i], i, mode === 'arcs' || mode === 'corridors' || i <= 4);
            }
        }

        // 3. Visited geographic points & pulsing beacons locked to exact [lng, lat] on the front hemisphere
        if (hasStops) {
            const pinR = Math.max(2.1, globeRadius * 0.0145);
            const maxPulseR = Math.max(10, globeRadius * 0.095);

            stops.forEach((s, idx) => {
                const proj = this.projectPointToSvg(s.lng, s.lat);
                if (!proj || !proj.visible || proj.visibility <= 0.02) return;
                const [px, py] = mapSvg(proj.x, proj.y);
                const vis = proj.visibility;

                // Mode-specific pulsing rings locked right onto the city/country coordinate
                if (mode === 'beacons' || mode === 'countries' || mode === 'arcs' || mode === 'terminator') {
                    const ringCount = mode === 'beacons' ? 2 : 1;
                    for (let ring = 0; ring < ringCount; ring++) {
                        const phase = (timeSec * (mode === 'beacons' ? 0.58 : 0.45) + idx * 0.23 + ring * 0.5) % 1;
                        const pulseRadius = pinR + phase * maxPulseR * (mode === 'beacons' ? 1.15 : 0.85);
                        ctx.strokeStyle = this.toRgba(accent, (1 - phase) * 0.62 * vis);
                        ctx.lineWidth = Math.max(1, globeRadius * 0.007);
                        ctx.beginPath();
                        ctx.arc(px, py, pulseRadius, 0, Math.PI * 2);
                        ctx.stroke();
                    }
                }

                // Crisp anchor pin dot on the exact Earth surface coordinate
                ctx.fillStyle = this.toRgba(accent, 0.26 * vis);
                ctx.beginPath();
                ctx.arc(px, py, pinR * 1.9, 0, Math.PI * 2);
                ctx.fill();

                ctx.fillStyle = this.toRgba(accent, 0.95 * vis);
                ctx.beginPath();
                ctx.arc(px, py, pinR, 0, Math.PI * 2);
                ctx.fill();
            });
        }

        // 4. Focused coordinate target reticle (when hovering/clicking a place or country, or in focus mode)
        if (this.focusPoint) {
            const fp = this.projectPointToSvg(this.focusPoint.lng, this.focusPoint.lat);
            if (fp && fp.visible && fp.visibility > 0.05) {
                const [fx, fy] = mapSvg(fp.x, fp.y);
                const vis = fp.visibility;
                const pulse = (timeSec * 0.7) % 1;
                const ringR = Math.max(6, globeRadius * 0.045);

                // Expanding sonar ring
                ctx.strokeStyle = this.toRgba(accent, (1 - pulse) * 0.78 * vis);
                ctx.lineWidth = 1.6;
                ctx.beginPath();
                ctx.arc(fx, fy, ringR * (0.7 + pulse * 2.1), 0, Math.PI * 2);
                ctx.stroke();

                // Architectural target crosshair pinned to exact city coordinate
                const crossLen = ringR * 1.45;
                ctx.strokeStyle = this.toRgba(accent, 0.85 * vis);
                ctx.lineWidth = 1.25;
                ctx.beginPath();
                ctx.moveTo(fx - crossLen, fy);
                ctx.lineTo(fx - ringR * 0.55, fy);
                ctx.moveTo(fx + ringR * 0.55, fy);
                ctx.lineTo(fx + crossLen, fy);
                ctx.moveTo(fx, fy - crossLen);
                ctx.lineTo(fx, fy - ringR * 0.55);
                ctx.moveTo(fx, fy + ringR * 0.55);
                ctx.lineTo(fx, fy + crossLen);
                ctx.stroke();

                // Center lock dot
                ctx.fillStyle = this.toRgba(accent, 1 * vis);
                ctx.beginPath();
                ctx.arc(fx, fy, Math.max(3, globeRadius * 0.02), 0, Math.PI * 2);
                ctx.fill();
            }
        }

        ctx.restore();
    }
    
    setupThemeListener() {
        // Listen for globe/map style & MapToPoster theme changes on body
        const observer = new MutationObserver(() => {
            this.updateTheme();
        });
        observer.observe(document.body, { attributes: true, attributeFilter: ['class', 'data-globe-map-style', 'data-map-poster-theme'] });
    }
    
    updateTheme() {
        const theme = this.getCurrentTheme();
        
        // Update ocean
        if (this.oceanCircle) {
            this.oceanCircle
                .transition()
                .duration(300)
                .attr("fill", theme.ocean)
                .attr("stroke", theme.oceanStroke);
        }

        // Update graticule
        if (this.graticulePath) {
            this.graticulePath
                .transition()
                .duration(300)
                .attr("stroke", theme.parallel);
        }
        
        // Update countries
        if (this.countries) {
            this.countries
                .transition()
                .duration(300)
                .attr("fill", (d) => {
                    const countryName = (d.properties && (d.properties.name || d.properties.ADMIN || d.properties.NAME)) || "";
                    if (this.isCountryVisited(countryName)) {
                        return theme.visited;
                    }
                    return theme.country;
                })
                .attr("stroke", theme.countryStroke);
        }
        // Update equator/tropics lines
        if (this.parallels) {
            this.parallels.transition().duration(300).attr("stroke", theme.parallel);
        }
        this.renderOverlay(performance.now());
    }

    redrawPaths() {
        if (this.graticulePath) this.graticulePath.attr("d", this.path);
        if (this.countries) this.countries.attr("d", this.path);
        if (this.parallels) this.parallels.attr("d", this.path);
        this.renderOverlay(performance.now());
    }

    startRotation() {
        if (this.autoRotateEnabled === false) return;
        if (this.rotationTimer) this.rotationTimer.stop();
        const startLon = this.projection ? this.projection.rotate()[0] : 0;
        let frameCount = 0;
        this.rotationTimer = d3.timer((elapsed) => {
            if (frameCount % 2 === 0) {
                const rotate = this.projection.rotate();
                const baseRotation = elapsed * 0.015; // Steady, fixed-speed rotation in lockstep with paths & points
                this.projection.rotate([startLon - baseRotation, rotate[1]]);
                this.redrawPaths();
            }
            frameCount++;
        });
    }

    stopRotation() {
        if (this.rotationTimer) {
            this.rotationTimer.stop();
            this.rotationTimer = null;
        }
    }

    /** Smoothly pivot the centered globe to face a clicked city/country, lock focus beacon on it, then resume steady rotation */
    focusOn(lng, lat, label = '') {
        if (!this.projection || !this.countries || !Number.isFinite(lng) || !Number.isFinite(lat)) return;
        this.focusPoint = { lng, lat, name: label || '' };
        this.stopRotation();
        const current = this.projection.rotate();
        const target = [-lng, Math.max(-55, Math.min(55, -lat * 0.72))];
        const interp = d3.interpolate(current, target);
        const duration = 720;
        const start = performance.now();
        const step = (now) => {
            const t = Math.min(1, (now - start) / duration);
            const eased = 1 - Math.pow(1 - t, 3);
            this.projection.rotate(interp(eased));
            this.redrawPaths();
            if (t < 1) {
                requestAnimationFrame(step);
            } else if (this.autoRotateEnabled !== false) {
                this.startRotation();
            }
        };
        requestAnimationFrame(step);
    }

    getRotation() {
        if (!this.projection) return [0, 0];
        return this.projection.rotate();
    }

    setRotation(rotation) {
        if (!this.projection || !this.countries) return;
        this.projection.rotate(rotation);
        this.redrawPaths();
    }

    setupDrag() {
        const sensitivity = this.sensitivity;
        const globe = this;
        let dragFrameCount = 0;

        this.svg.call(d3.drag()
            .on("start", () => {
                if (globe.rotationTimer) globe.rotationTimer.stop();
            })
            .on("drag", (event) => {
                const rotate = globe.projection.rotate();
                const k = sensitivity / globe.projection.scale();
                globe.projection.rotate([rotate[0] + event.dx * k, rotate[1] - event.dy * k]);
                dragFrameCount++;
                if (dragFrameCount % 2 === 0) {
                    globe.redrawPaths();
                }
            })
            .on("end", () => {
                globe.redrawPaths();
                if (globe.autoRotateEnabled === false) return;
                globe.startRotation();
            })
        );
    }

    setupScrollListener() {
        // Scroll-linked rotation disabled: globe rotates at a fixed speed and stays centered
    }

    updateContainerTransform() {
        if (this.container) {
            this.container.style.transform = 'none';
        }
    }

    /** Set the latitude of the share-only parallel line (e.g. average travel latitude). Call with 0 to reset to equator. */
    setShareParallelLatitude(lat) {
        const latitude = Math.max(-90, Math.min(90, Number(lat) || 0));
        if (!this.parallelsData || !this.parallelsData[0]) return;
        this.parallelsData[0].geometry.coordinates = d3.range(-180, 181, 2).map(lon => [lon, latitude]);
        if (this.parallels) {
            this.parallels.data(this.parallelsData).attr("d", this.path);
        }
    }
}
