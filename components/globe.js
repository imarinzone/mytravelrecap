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
        this.statesGroup = null;
        this.showcaseMode = null;
        this.showcaseMarkers = [];
        this.showcaseAdmin1 = [];
        this.showcaseCountryName = null;
        this.holdFocusRotation = false;
        this.viewAnimRaf = null;
        this.defaultVisitedCountries = new Set(this.visitedCountries);
        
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
        if (posterThemeId === 'pop_art') {
            const scheme = document.body.getAttribute('data-pop-card-scheme') || 'cover';
            const popGlobeSchemes = {
                cover:     { ocean: '#1226B8', oceanStroke: '#FFFFFF', country: '#8C1A59', countryStroke: '#FFFFFF', visited: '#E8FC3A', accent: '#E8FC3A', accentSecondary: '#FFFFFF', glow: 'rgba(232,252,58,0.34)', parallel: 'rgba(255,255,255,0.48)' },
                distance:  { ocean: '#1C0F5C', oceanStroke: '#FFE600', country: '#8A280A', countryStroke: '#FFE600', visited: '#FFE600', accent: '#6EF2C2', accentSecondary: '#FFE600', glow: 'rgba(255,230,0,0.34)', parallel: 'rgba(255,230,0,0.44)' },
                regions:   { ocean: '#054734', oceanStroke: '#E8FC3A', country: '#065C43', countryStroke: '#75F0C5', visited: '#E8FC3A', accent: '#75F0C5', accentSecondary: '#E8FC3A', glow: 'rgba(232,252,58,0.32)', parallel: 'rgba(255,255,255,0.38)' },
                world:     { ocean: '#170942', oceanStroke: '#E8FC3A', country: '#472A9E', countryStroke: '#E8FC3A', visited: '#FF681E', accent: '#E8FC3A', accentSecondary: '#FF681E', glow: 'rgba(232,252,58,0.32)', parallel: 'rgba(232,252,58,0.45)' },
                anchor:    { ocean: '#003B73', oceanStroke: '#FFE926', country: '#004F91', countryStroke: '#6DC4FF', visited: '#FFE926', accent: '#FFE926', accentSecondary: '#FFFFFF', glow: 'rgba(255,233,38,0.32)', parallel: 'rgba(255,255,255,0.40)' },
                journey:   { ocean: '#0F1E8C', oceanStroke: '#E2FF2B', country: '#2A3FB0', countryStroke: '#E2FF2B', visited: '#E2FF2B', accent: '#FF5EB8', accentSecondary: '#E2FF2B', glow: 'rgba(226,255,43,0.34)', parallel: 'rgba(255,255,255,0.44)' },
                eco:       { ocean: '#131B36', oceanStroke: '#FFE600', country: '#8A1D12', countryStroke: '#FFE600', visited: '#FFE600', accent: '#85DCFF', accentSecondary: '#FFE600', glow: 'rgba(133,220,255,0.34)', parallel: 'rgba(255,230,0,0.44)' },
                archetype: { ocean: '#00423C', oceanStroke: '#E8FC3A', country: '#005951', countryStroke: '#27DEC0', visited: '#E8FC3A', accent: '#FF7AC3', accentSecondary: '#E8FC3A', glow: 'rgba(232,252,58,0.32)', parallel: 'rgba(255,255,255,0.38)' },
                summary:   { ocean: '#1B33FF', oceanStroke: '#DCFE18', country: '#471252', countryStroke: '#DCFE18', visited: '#DCFE18', accent: '#DCFE18', accentSecondary: '#FF7AC3', glow: 'rgba(220,254,24,0.34)', parallel: 'rgba(255,255,255,0.44)' }
            };
            return popGlobeSchemes[scheme] || popGlobeSchemes.cover;
        }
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

        // Glow filter + spherical lens clipPath (unique per container so zoomed states stay inside a crisp circular globe)
        const safeId = String((this.container && this.container.id) || 'globe').replace(/[^a-zA-Z0-9_-]/g, '');
        this.sphereClipId = `globe-sphere-clip-${safeId}`;
        const defs = this.svg.append("defs");
        const filter = defs.append("filter").attr("id", `glow-${safeId}`);
        filter.append("feGaussianBlur").attr("stdDeviation", "2").attr("result", "coloredBlur");
        const feMerge = filter.append("feMerge");
        feMerge.append("feMergeNode").attr("in", "coloredBlur");
        feMerge.append("feMergeNode").attr("in", "SourceGraphic");

        defs.append("clipPath")
            .attr("id", this.sphereClipId)
            .append("circle")
            .attr("cx", this.width / 2)
            .attr("cy", this.height / 2)
            .attr("r", this.initialScale);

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
            const worldGroup = this.svg.append("g")
                .attr("clip-path", `url(#${this.sphereClipId})`);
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

            // Admin-1 state/province polygons layer (populated in states showcase mode)
            this.statesGroup = worldGroup.append("g").attr("class", "globe-admin1-states");

            // Crisp outer globe rim over zoomed land/states
            this.globeRim = this.svg.append("circle")
                .attr("fill", "none")
                .attr("stroke", theme.oceanStroke)
                .attr("stroke-width", "1.1")
                .attr("cx", this.width / 2)
                .attr("cy", this.height / 2)
                .attr("r", this.initialScale)
                .style("pointer-events", "none");

            // Latitude line (dotted) — in front of land; visible only when capturing share image (CSS .share-capture)
            const parallelsGroup = this.svg.append("g")
                .attr("class", "globe-parallels globe-parallels-share-only")
                .attr("clip-path", `url(#${this.sphereClipId})`);
            this.parallels = parallelsGroup.selectAll("path")
                .data(this.parallelsData)
                .enter()
                .append("path")
                .attr("d", this.path)
                .attr("fill", "none")
                .attr("stroke", theme.parallel)
                .attr("stroke-width", 0.8)
                .attr("stroke-dasharray", "3,3");

            if (this.showcaseMode) {
                this.renderShowcaseAdmin1();
                this.updateTheme();
            }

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

    setVisitedCountries(countriesList, updateDefault = true) {
        const list = Array.isArray(countriesList) ? countriesList : [];
        this.visitedCountries = new Set(list.map((c) => String(c || '').toLowerCase()).filter(Boolean));
        if (updateDefault) {
            this.defaultVisitedCountries = new Set(this.visitedCountries);
        }
        if (this.countries) {
            this.updateTheme();
        }
    }

    isFocusedCountry(countryName) {
        if (!this.showcaseCountryName || !countryName) return false;
        const a = String(countryName).toLowerCase();
        const b = String(this.showcaseCountryName).toLowerCase();
        if (a === b) return true;
        if (window.MapPosterEngine && typeof window.MapPosterEngine.normalizeCountryName === 'function') {
            return window.MapPosterEngine.normalizeCountryName(a) === window.MapPosterEngine.normalizeCountryName(b);
        }
        return false;
    }

    renderShowcaseAdmin1() {
        if (!this.statesGroup) return;
        const theme = this.getCurrentTheme();
        const items = this.showcaseMode === 'states' && Array.isArray(this.showcaseAdmin1)
            ? this.showcaseAdmin1
            : [];

        const sel = this.statesGroup
            .selectAll("path")
            .data(items, (d, i) => `${d.stateName || 'st'}-${i}`);

        sel.exit().remove();

        sel.enter()
            .append("path")
            .merge(sel)
            .attr("d", (d) => this.path(d.feature))
            .attr("fill", (d) => d.isVisited ? theme.visited : this.toRgba(theme.country, 0.92))
            .attr("fill-opacity", (d) => d.isVisited ? 0.94 : 0.85)
            .attr("stroke", (d) => d.isVisited ? theme.ocean : this.toRgba(theme.accent, 0.48))
            .attr("stroke-width", (d) => d.isVisited ? 0.95 : 0.65);
    }

    animateGlobeView(targetRotation, targetScale, options = {}) {
        if (!this.projection) return;
        const duration = options.duration != null ? options.duration : 720;
        const holdAfter = Boolean(options.holdAfter);
        if (this.viewAnimRaf) {
            cancelAnimationFrame(this.viewAnimRaf);
            this.viewAnimRaf = null;
        }
        this.stopRotation();
        this.holdFocusRotation = holdAfter;

        const startRot = this.projection.rotate();
        const endRot = targetRotation || startRot;
        const startScale = this.projection.scale();
        const endScale = Number.isFinite(targetScale) ? targetScale : this.initialScale;

        // Shortest-path longitude wrap so the globe never spins 300 deg the wrong way
        let dLon = endRot[0] - startRot[0];
        while (dLon > 180) dLon -= 360;
        while (dLon < -180) dLon += 360;
        const wrappedEndRot = [startRot[0] + dLon, endRot[1]];

        const rotInterp = d3.interpolate(startRot, wrappedEndRot);
        const scaleInterp = d3.interpolateNumber(startScale, endScale);
        const startTime = performance.now();

        const step = (now) => {
            const t = Math.min(1, (now - startTime) / Math.max(1, duration));
            const eased = 1 - Math.pow(1 - t, 3);
            this.projection.rotate(rotInterp(eased));
            this.projection.scale(scaleInterp(eased));
            this.redrawPaths();
            if (t < 1) {
                this.viewAnimRaf = requestAnimationFrame(step);
            } else {
                this.viewAnimRaf = null;
                if (!holdAfter && this.autoRotateEnabled !== false) {
                    this.startRotation();
                }
            }
        };
        this.viewAnimRaf = requestAnimationFrame(step);
    }

    /**
     * Configures the 3D globe for the Countries or States story cards:
     *  - null: exit showcase mode, restore normal global scale & steady rotation
     *  - { mode: 'countries', countries, visitedCountryNames }: highlight visited countries + pins/codes on spinning globe
     *  - { mode: 'states', country, admin1Features, states, centerLng, centerLat, spanDeg }: zoom orbital lens onto country, render Admin-1 states & state markers
     */
    setCollectionShowcase(config) {
        if (!config) {
            const wasZoomed = this.projection && Math.abs(this.projection.scale() - this.initialScale) > 1.5;
            const wasHolding = this.holdFocusRotation;
            this.showcaseMode = null;
            this.showcaseMarkers = [];
            this.showcaseAdmin1 = [];
            this.showcaseCountryName = null;
            this.holdFocusRotation = false;
            if (this.defaultVisitedCountries && this.defaultVisitedCountries.size) {
                this.visitedCountries = new Set(this.defaultVisitedCountries);
            }
            this.renderShowcaseAdmin1();
            this.updateTheme();
            if (wasZoomed) {
                const curRot = this.projection.rotate();
                this.animateGlobeView([curRot[0], -26], this.initialScale, { holdAfter: false, duration: 560 });
            } else if (wasHolding && this.autoRotateEnabled !== false) {
                this.startRotation();
            }
            return;
        }

        if (config.mode === 'countries') {
            const wasZoomed = this.projection && Math.abs(this.projection.scale() - this.initialScale) > 1.5;
            const wasHolding = this.holdFocusRotation;
            this.showcaseMode = 'countries';
            this.showcaseAdmin1 = [];
            this.showcaseCountryName = null;
            this.holdFocusRotation = false;
            if (Array.isArray(config.visitedCountryNames)) {
                this.visitedCountries = new Set(config.visitedCountryNames.map((n) => String(n || '').toLowerCase()).filter(Boolean));
            }
            this.showcaseMarkers = (Array.isArray(config.countries) ? config.countries : [])
                .filter((c) => c && Number.isFinite(c.lat) && Number.isFinite(c.lng))
                .map((c) => ({
                    lat: c.lat,
                    lng: c.lng,
                    label: (c.code || c.name.slice(0, 3)).toUpperCase(),
                    fullName: c.name || '',
                    weight: c.visits || 1
                }));
            this.renderShowcaseAdmin1();
            this.updateTheme();
            if (wasZoomed) {
                const curRot = this.projection.rotate();
                this.animateGlobeView([curRot[0], -26], this.initialScale, { holdAfter: false, duration: 580 });
            } else if (wasHolding && this.autoRotateEnabled !== false) {
                this.startRotation();
            }
            return;
        }

        if (config.mode === 'states' && config.country) {
            this.showcaseMode = 'states';
            this.showcaseCountryName = config.country.name || null;
            this.showcaseAdmin1 = Array.isArray(config.admin1Features) ? config.admin1Features : [];
            const statesList = Array.isArray(config.states) ? config.states : (Array.isArray(config.country.states) ? config.country.states : []);
            this.showcaseMarkers = statesList
                .filter((s) => s && Number.isFinite(s.lat) && Number.isFinite(s.lng))
                .map((s) => ({
                    lat: s.lat,
                    lng: s.lng,
                    label: s.name || '',
                    fullName: s.name || '',
                    weight: s.visits || 1
                }));
            if (!this.showcaseMarkers.length && Number.isFinite(config.country.lat) && Number.isFinite(config.country.lng)) {
                this.showcaseMarkers = [{
                    lat: config.country.lat,
                    lng: config.country.lng,
                    label: config.country.name || '',
                    fullName: config.country.name || '',
                    weight: config.country.visits || 1
                }];
            }

            this.renderShowcaseAdmin1();
            this.updateTheme();

            const centerLng = Number.isFinite(config.centerLng) ? config.centerLng : config.country.lng;
            const centerLat = Number.isFinite(config.centerLat) ? config.centerLat : config.country.lat;
            if (Number.isFinite(centerLng) && Number.isFinite(centerLat)) {
                const clampedSpan = Math.max(8, Math.min(72, Number(config.spanDeg) || 28));
                const targetScale = Math.round(Math.max(255, Math.min(540, (this.initialScale * 66) / clampedSpan)));
                const targetRot = [-centerLng, Math.max(-62, Math.min(62, -centerLat))];
                this.focusPoint = null;
                if (config.skipAnimate && this.projection) {
                    this.stopRotation();
                    this.holdFocusRotation = true;
                    this.projection.rotate(targetRot);
                    this.projection.scale(targetScale);
                    this.redrawPaths();
                } else {
                    this.animateGlobeView(targetRot, targetScale, { holdAfter: true, duration: 760 });
                }
            }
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
        const lensRadius = this.initialScale * scale;
        const globeRadius = lensRadius;
        const isZoomed = this.projection.scale() > this.initialScale + 2;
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
        if (mode === 'countries' || this.showcaseMode === 'countries') {
            for (let r = 1; r <= 2; r++) {
                const rad = globeRadius * (1.05 + r * 0.075) + Math.sin(timeSec * 0.9 + r) * (globeRadius * 0.01);
                ctx.strokeStyle = this.toRgba(secondary, 0.26 - r * 0.07);
                ctx.lineWidth = r === 1 ? 1.25 : 0.85;
                ctx.setLineDash(r === 2 ? [5, 7] : []);
                ctx.beginPath();
                ctx.arc(globeCx, globeCy, rad, 0, Math.PI * 2);
                ctx.stroke();
            }
            ctx.setLineDash([]);
        } else if (this.showcaseMode === 'states') {
            // Subtle orbital magnification ring when zoomed onto a country's states
            ctx.strokeStyle = this.toRgba(accent, 0.35);
            ctx.lineWidth = 1.3;
            ctx.beginPath();
            ctx.arc(globeCx, globeCy, globeRadius * 1.045, 0, Math.PI * 2);
            ctx.stroke();

            ctx.strokeStyle = this.toRgba(secondary, 0.22);
            ctx.lineWidth = 0.9;
            ctx.setLineDash([4, 6]);
            ctx.beginPath();
            ctx.arc(globeCx, globeCy, globeRadius * 1.1, 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);
        } else if (mode === 'orbit' || mode === 'atlas') {
            const rx = globeRadius * 1.18;
            const ry = globeRadius * 0.42;
            const denom = Math.max(1, rx * rx - ry * ry);
            const sinSq = Math.max(0, Math.min(1, (rx * rx - globeRadius * globeRadius) / denom));
            const alpha = Math.asin(Math.sqrt(sinSq));

            ctx.save();
            ctx.translate(globeCx, globeCy);
            ctx.rotate(-0.22 + Math.sin(timeSec * 0.25) * 0.04);

            ctx.strokeStyle = this.toRgba(accent, 0.46);
            ctx.lineWidth = 1.45;
            ctx.setLineDash([8, 7]);
            ctx.lineDashOffset = -(timeSec * 22);
            ctx.beginPath();
            ctx.ellipse(0, 0, rx, ry, 0, -alpha, Math.PI + alpha, false);
            ctx.stroke();
            ctx.setLineDash([]);

            const rawOrbT = timeSec * 0.65;
            const orbT = ((rawOrbT % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
            const hiddenStart = Math.PI + alpha;
            const hiddenEnd = Math.PI * 2 - alpha;
            if (orbT <= hiddenStart || orbT >= hiddenEnd) {
                const ox = Math.cos(orbT) * rx;
                const oy = Math.sin(orbT) * ry;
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

        // Dedicated Countries / States Showcase Visualization directly on the 3D Globe
        if (this.showcaseMode && Array.isArray(this.showcaseMarkers) && this.showcaseMarkers.length > 0) {
            ctx.save();
            ctx.beginPath();
            ctx.arc(globeCx, globeCy, lensRadius - 1, 0, Math.PI * 2);
            ctx.clip();

            const isStates = this.showcaseMode === 'states';
            const pinR = Math.max(2.6, globeRadius * (isStates ? 0.018 : 0.0155));
            const maxPulseR = Math.max(11, globeRadius * (isStates ? 0.088 : 0.075));
            const fontSize = Math.max(9.5, Math.min(12, Math.round(globeRadius * (isStates ? 0.052 : 0.048))));
            const placedBoxes = [];

            const sortedMarkers = [...this.showcaseMarkers].sort((a, b) => (b.weight || 0) - (a.weight || 0));

            sortedMarkers.forEach((m, idx) => {
                const proj = this.projectPointToSvg(m.lng, m.lat);
                if (!proj || !proj.visible || proj.visibility <= 0.05) return;
                const [px, py] = mapSvg(proj.x, proj.y);
                const distFromCenter = Math.hypot(px - globeCx, py - globeCy);
                if (distFromCenter > lensRadius - 6) return;

                const edgeFade = Math.max(0, Math.min(1, (lensRadius - distFromCenter) / 22));
                const vis = proj.visibility * edgeFade;

                // Soft pulsing beacon ring
                const phase = (timeSec * 0.48 + idx * 0.21) % 1;
                const pulseRadius = pinR + phase * maxPulseR;
                ctx.strokeStyle = this.toRgba(accent, (1 - phase) * 0.65 * vis);
                ctx.lineWidth = Math.max(1.1, globeRadius * 0.007);
                ctx.beginPath();
                ctx.arc(px, py, pulseRadius, 0, Math.PI * 2);
                ctx.stroke();

                // Anchor pin with crisp contrast ring so markers stay legible over accent-filled land
                ctx.fillStyle = this.toRgba(theme.ocean, 0.88 * vis);
                ctx.beginPath();
                ctx.arc(px, py, pinR * 1.55, 0, Math.PI * 2);
                ctx.fill();

                ctx.fillStyle = this.toRgba('#ffffff', 0.96 * vis);
                ctx.beginPath();
                ctx.arc(px, py, pinR * 0.95, 0, Math.PI * 2);
                ctx.fill();

                // Non-overlapping micro-label for visited country code or state name
                if (m.label && vis > 0.35 && placedBoxes.length < (isStates ? 12 : 10)) {
                    ctx.font = `600 ${fontSize}px "JetBrains Mono", ui-monospace, monospace`;
                    const text = m.label.length > 16 ? `${m.label.slice(0, 15)}…` : m.label;
                    const tw = ctx.measureText(text).width;
                    const th = fontSize + 4;
                    const lx = px + pinR * 2 + 4;
                    const ly = py;
                    const box = {
                        x1: lx - 3,
                        y1: ly - th * 0.55,
                        x2: lx + tw + 4,
                        y2: ly + th * 0.55
                    };
                    const fitsLens = Math.hypot(box.x2 - globeCx, ly - globeCy) < lensRadius - 6;
                    const overlaps = placedBoxes.some((b) => !(box.x2 < b.x1 || box.x1 > b.x2 || box.y2 < b.y1 || box.y1 > b.y2));
                    if (fitsLens && !overlaps) {
                        placedBoxes.push(box);
                        ctx.textAlign = 'left';
                        ctx.textBaseline = 'middle';
                        ctx.lineWidth = 3.2;
                        ctx.lineJoin = 'round';
                        ctx.strokeStyle = this.toRgba(theme.ocean, 0.9 * vis);
                        ctx.strokeText(text, lx, ly);
                        ctx.fillStyle = this.toRgba('#ffffff', 0.96 * vis);
                        ctx.fillText(text, lx, ly);
                    }
                }
            });

            ctx.restore();
        } else {
            // 2. Geodesic flight/travel arcs pinned strictly to the 3D sphere
            if (hasStops && !isZoomed && (mode === 'arcs' || mode === 'corridors' || mode === 'atlas' || mode === 'orbit')) {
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
                    if (Math.hypot(px - globeCx, py - globeCy) > lensRadius - 4) return;
                    const vis = proj.visibility;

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
        }

        // 4. Focused coordinate target reticle (when hovering/clicking a place, country, or state)
        if (this.focusPoint) {
            const fp = this.projectPointToSvg(this.focusPoint.lng, this.focusPoint.lat);
            if (fp && fp.visible && fp.visibility > 0.05) {
                const [fx, fy] = mapSvg(fp.x, fp.y);
                if (Math.hypot(fx - globeCx, fy - globeCy) <= lensRadius - 4) {
                    const vis = fp.visibility;
                    const pulse = (timeSec * 0.7) % 1;
                    const ringR = Math.max(6, globeRadius * 0.045);

                    ctx.strokeStyle = this.toRgba(accent, (1 - pulse) * 0.82 * vis);
                    ctx.lineWidth = 1.6;
                    ctx.beginPath();
                    ctx.arc(fx, fy, ringR * (0.7 + pulse * 2.1), 0, Math.PI * 2);
                    ctx.stroke();

                    const crossLen = ringR * 1.45;
                    ctx.strokeStyle = this.toRgba('#ffffff', 0.9 * vis);
                    ctx.lineWidth = 1.35;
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

                    ctx.fillStyle = this.toRgba('#ffffff', 1 * vis);
                    ctx.beginPath();
                    ctx.arc(fx, fy, Math.max(3, globeRadius * 0.02), 0, Math.PI * 2);
                    ctx.fill();
                }
            }
        }

        ctx.restore();
    }
    
    setupThemeListener() {
        // Listen for globe/map style & MapToPoster theme changes on body
        const observer = new MutationObserver(() => {
            this.updateTheme();
        });
        observer.observe(document.body, { attributes: true, attributeFilter: ['class', 'data-globe-map-style', 'data-map-poster-theme', 'data-pop-card-scheme'] });
    }
    
    updateTheme() {
        const theme = this.getCurrentTheme();
        
        // Update ocean & outer rim
        if (this.oceanCircle) {
            this.oceanCircle
                .transition()
                .duration(300)
                .attr("fill", theme.ocean)
                .attr("stroke", theme.oceanStroke);
        }
        if (this.globeRim) {
            this.globeRim
                .transition()
                .duration(300)
                .attr("stroke", theme.oceanStroke);
        }

        // Update graticule
        if (this.graticulePath) {
            this.graticulePath
                .transition()
                .duration(300)
                .attr("stroke", theme.parallel);
        }

        const inStatesMode = this.showcaseMode === 'states';
        const hasAdmin1 = inStatesMode && Array.isArray(this.showcaseAdmin1) && this.showcaseAdmin1.length > 0;
        
        // Update countries
        if (this.countries) {
            this.countries
                .transition()
                .duration(260)
                .attr("fill", (d) => {
                    const countryName = (d.properties && (d.properties.name || d.properties.ADMIN || d.properties.NAME)) || "";
                    if (inStatesMode) {
                        if (this.isFocusedCountry(countryName)) {
                            return hasAdmin1 ? theme.country : theme.visited;
                        }
                        return theme.country;
                    }
                    if (this.isCountryVisited(countryName)) {
                        return theme.visited;
                    }
                    return theme.country;
                })
                .attr("fill-opacity", (d) => {
                    if (!inStatesMode) return 1;
                    const countryName = (d.properties && (d.properties.name || d.properties.ADMIN || d.properties.NAME)) || "";
                    return this.isFocusedCountry(countryName) ? 0.95 : 0.42;
                })
                .attr("stroke", theme.countryStroke);
        }

        if (this.statesGroup && hasAdmin1) {
            this.renderShowcaseAdmin1();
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
        if (this.statesGroup) {
            this.statesGroup.selectAll("path").attr("d", (d) => this.path(d.feature));
        }
        if (this.parallels) this.parallels.attr("d", this.path);
        this.renderOverlay(performance.now());
    }

    startRotation() {
        if (this.autoRotateEnabled === false || this.holdFocusRotation) return;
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

    /** Smoothly pivot the centered globe to face a clicked city/country/state, lock focus beacon on it, then resume steady rotation unless holding focus */
    focusOn(lng, lat, label = '') {
        if (!this.projection || !this.countries || !Number.isFinite(lng) || !Number.isFinite(lat)) return;
        this.focusPoint = { lng, lat, name: label || '' };
        const inStates = this.showcaseMode === 'states';
        const target = [-lng, Math.max(-62, Math.min(62, inStates ? -lat : -lat * 0.72))];
        const keepScale = inStates ? this.projection.scale() : this.initialScale;
        this.animateGlobeView(target, keepScale, { holdAfter: inStates, duration: 720 });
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
