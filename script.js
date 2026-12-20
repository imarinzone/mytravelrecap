// Google Maps Platform Configuration
const GMP_ATTRIBUTION_ID = 'gmp_mcp_codeassist_v1_aistudio';

// Minimal custom Google Maps JSON styles matching CartoDB Dark Matter (dark) & Positron (light)
// Zero terrain, zero POI/business icons, zero transit clutter, clean minimal monochrome aesthetic
const GOOGLE_MAP_THEMES = {
    dark: {
        backgroundColor: '#090e1a',
        styles: [
            { elementType: 'geometry', stylers: [{ color: '#131c2e' }] },
            { elementType: 'labels.icon', stylers: [{ visibility: 'off' }] },
            { elementType: 'labels.text.fill', stylers: [{ color: '#64748b' }] },
            { elementType: 'labels.text.stroke', stylers: [{ color: '#0b1120' }, { weight: 2.5 }] },
            { featureType: 'poi', stylers: [{ visibility: 'off' }] },
            { featureType: 'transit', stylers: [{ visibility: 'off' }] },
            { featureType: 'landscape.natural.terrain', stylers: [{ visibility: 'off' }] },
            { featureType: 'landscape.natural', elementType: 'geometry', stylers: [{ color: '#11192a' }] },
            { featureType: 'landscape.man_made', elementType: 'geometry', stylers: [{ color: '#162033' }] },
            { featureType: 'administrative.neighborhood', stylers: [{ visibility: 'off' }] },
            { featureType: 'administrative.land_parcel', stylers: [{ visibility: 'off' }] },
            { featureType: 'administrative.country', elementType: 'geometry.stroke', stylers: [{ color: '#334766' }, { weight: 0.9 }] },
            { featureType: 'administrative.country', elementType: 'labels.text.fill', stylers: [{ color: '#94a3b8' }] },
            { featureType: 'administrative.province', elementType: 'geometry.stroke', stylers: [{ color: '#22314a' }, { weight: 0.6 }] },
            { featureType: 'administrative.province', elementType: 'labels.text.fill', stylers: [{ color: '#64748b' }] },
            { featureType: 'administrative.locality', elementType: 'labels.text.fill', stylers: [{ color: '#7c8fa8' }] },
            { featureType: 'road', elementType: 'labels', stylers: [{ visibility: 'off' }] },
            { featureType: 'road.local', elementType: 'geometry', stylers: [{ color: '#1a263b' }] },
            { featureType: 'road.arterial', elementType: 'geometry', stylers: [{ color: '#1f2e47' }] },
            { featureType: 'road.highway', elementType: 'geometry.fill', stylers: [{ color: '#263856' }] },
            { featureType: 'road.highway', elementType: 'geometry.stroke', stylers: [{ color: '#162135' }] },
            { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#090e1a' }] },
            { featureType: 'water', elementType: 'labels.text.fill', stylers: [{ color: '#334155' }] },
            { featureType: 'water', elementType: 'labels.text.stroke', stylers: [{ color: '#090e1a' }] }
        ]
    },
    light: {
        backgroundColor: '#dce5f0',
        styles: [
            { elementType: 'geometry', stylers: [{ color: '#f4f7fb' }] },
            { elementType: 'labels.icon', stylers: [{ visibility: 'off' }] },
            { elementType: 'labels.text.fill', stylers: [{ color: '#64748b' }] },
            { elementType: 'labels.text.stroke', stylers: [{ color: '#f8fafc' }, { weight: 2.5 }] },
            { featureType: 'poi', stylers: [{ visibility: 'off' }] },
            { featureType: 'transit', stylers: [{ visibility: 'off' }] },
            { featureType: 'landscape.natural.terrain', stylers: [{ visibility: 'off' }] },
            { featureType: 'landscape.natural', elementType: 'geometry', stylers: [{ color: '#eef3f8' }] },
            { featureType: 'landscape.man_made', elementType: 'geometry', stylers: [{ color: '#f7f9fc' }] },
            { featureType: 'administrative.neighborhood', stylers: [{ visibility: 'off' }] },
            { featureType: 'administrative.land_parcel', stylers: [{ visibility: 'off' }] },
            { featureType: 'administrative.country', elementType: 'geometry.stroke', stylers: [{ color: '#c4d0df' }, { weight: 0.9 }] },
            { featureType: 'administrative.country', elementType: 'labels.text.fill', stylers: [{ color: '#475569' }] },
            { featureType: 'administrative.province', elementType: 'geometry.stroke', stylers: [{ color: '#d8e1ec' }, { weight: 0.6 }] },
            { featureType: 'administrative.province', elementType: 'labels.text.fill', stylers: [{ color: '#7c8ca1' }] },
            { featureType: 'administrative.locality', elementType: 'labels.text.fill', stylers: [{ color: '#526277' }] },
            { featureType: 'road', elementType: 'labels', stylers: [{ visibility: 'off' }] },
            { featureType: 'road.local', elementType: 'geometry', stylers: [{ color: '#ffffff' }] },
            { featureType: 'road.arterial', elementType: 'geometry', stylers: [{ color: '#ffffff' }] },
            { featureType: 'road.highway', elementType: 'geometry.fill', stylers: [{ color: '#e6edf6' }] },
            { featureType: 'road.highway', elementType: 'geometry.stroke', stylers: [{ color: '#d2ddeb' }] },
            { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#dce5f0' }] },
            { featureType: 'water', elementType: 'labels.text.fill', stylers: [{ color: '#8fa1b5' }] },
            { featureType: 'water', elementType: 'labels.text.stroke', stylers: [{ color: '#dce5f0' }] }
        ]
    }
};

let map = null;
let googleMapsLib = null;
let googleCoreLib = null;
let mapInfoWindow = null;
let markersOverlay = null;
let mapsRuntimeConfig = { enabled: false, apiKey: '', loaded: false };
let mapsConfigPromise = null;
let currentStyle = 'dark';
let selectedYear = null;
let allLocations = []; // Store loaded locations for filtering
let allSegments = []; // Store all timeline segments (visits and activities)
let allTrips = []; // Store extracted multi-stop trips & route legs across years
let globe = null; // Globe instance
let isMapOverlayOpen = false;
let lastMapView = null;
let isMapInitialized = false;
let mapYears = [];
let isDataLoaded = false;
let lastYearStats = null;
let lastAllTimeStats = null;
let lastAdvancedStats = null;
let lastAllTimeAdvancedStats = null;

// Stats cache: avoid recomputing on every render/year switch
let cachedAllTimeStats = null;
let cachedAllTimeAdvancedStats = null;
let statsCacheByYear = {}; // key: String(year) or 'all'; value: { stats, advancedStats, statsSegments }

function getStaticMapsApiKey() {
    return (
        getConfig('GOOGLE_MAPS_API_KEY', '') ||
        getConfig('GOOGLE_PLACES_API_KEY', '') ||
        ''
    ).trim();
}

function fetchMapsConfig() {
    if (mapsConfigPromise) return mapsConfigPromise;
    const staticKey = getStaticMapsApiKey();
    if (staticKey) {
        mapsRuntimeConfig = {
            enabled: true,
            apiKey: staticKey,
            loaded: true
        };
        mapsConfigPromise = Promise.resolve(mapsRuntimeConfig);
        return mapsConfigPromise;
    }
    mapsConfigPromise = fetch('/api/maps/config', { cache: 'no-store' })
        .then((res) => (res.ok ? res.json() : { enabled: false, apiKey: '' }))
        .then((data) => {
            mapsRuntimeConfig = {
                enabled: Boolean(data && data.enabled),
                apiKey: typeof (data && data.apiKey) === 'string' ? data.apiKey.trim() : '',
                loaded: true
            };
            if (mapsRuntimeConfig.enabled && getPlaceDetailsOptIn() && lastYearStats && lastYearStats.visits) {
                renderTopPlacesSection(lastYearStats.visits);
            }
            return mapsRuntimeConfig;
        })
        .catch(() => {
            mapsRuntimeConfig = { enabled: false, apiKey: '', loaded: true };
            return mapsRuntimeConfig;
        });
    return mapsConfigPromise;
}

function isGooglePlacesConfigured() {
    return Boolean(mapsRuntimeConfig.enabled || getStaticMapsApiKey());
}

// Cached country GeoJSON for passing to Worker (offline country lookup there)
let countryGeoJSONCache = null;

let countryGeoJSONPromise = null;

// Load country boundaries GeoJSON for offline country lookup (IndexedDB cache, then fetch)
function loadCountryGeoJSON() {
    if (!window.timelineUtils || typeof timelineUtils.setCountryGeoJSON !== 'function') {
        return Promise.resolve();
    }
    if (countryGeoJSONCache) {
        return Promise.resolve(countryGeoJSONCache);
    }
    if (countryGeoJSONPromise) {
        return countryGeoJSONPromise;
    }

    countryGeoJSONPromise = (async () => {
        try {
            if (window.geodataCache && typeof geodataCache.get === 'function') {
                const cached = await geodataCache.get('countries_geojson_v1');
                if (cached) {
                    countryGeoJSONCache = cached;
                    timelineUtils.setCountryGeoJSON(cached);
                    if (window.TripExplorer) window.TripExplorer.setGeoJSON(cached);
                    return cached;
                }
            }

            let geojson = null;
            const localUrl = getConfig('GEOJSON_COUNTRIES_URL', 'data/countries.geojson');
            const remoteFallbackUrl = 'https://raw.githubusercontent.com/holtzy/D3-graph-gallery/master/DATA/world.geojson';

            for (const url of [localUrl, remoteFallbackUrl]) {
                try {
                    const response = await fetch(url);
                    if (!response.ok) continue;
                    const contentType = response.headers.get('content-type') || '';
                    if (contentType.includes('text/html')) continue;
                    const parsed = await response.json();
                    if (parsed && Array.isArray(parsed.features) && parsed.features.length > 0) {
                        geojson = parsed;
                        break;
                    }
                } catch (_) {
                    // Try next source
                }
            }

            if (!geojson) {
                timelineUtils.Logger.warn('countries.geojson not found or failed to load');
                return null;
            }

            countryGeoJSONCache = geojson;
            timelineUtils.setCountryGeoJSON(geojson);
            if (window.TripExplorer) window.TripExplorer.setGeoJSON(geojson);

            if (window.geodataCache && typeof geodataCache.set === 'function') {
                geodataCache.set('countries_geojson_v1', geojson).catch(function () {});
            }
            return geojson;
        } catch (error) {
            timelineUtils.Logger.warn('Error loading countries.geojson for offline geocoding', error);
            return null;
        } finally {
            if (!countryGeoJSONCache) {
                countryGeoJSONPromise = null;
            }
        }
    })();

    return countryGeoJSONPromise;
}

// Config from .env (via config.js). Fallbacks for when config.js not generated.
const APP_CONFIG = (typeof window !== 'undefined' && window.__APP_CONFIG__) || {};
function getConfig(key, fallback) {
    return APP_CONFIG[key] !== undefined && APP_CONFIG[key] !== null ? APP_CONFIG[key] : fallback;
}
const MARKER_CLUSTER_THRESHOLD = getConfig('MARKER_CLUSTER_THRESHOLD', 500);

// Central error logging for production: use Logger when available, else console
function logError(message, error) {
    if (typeof timelineUtils !== 'undefined' && timelineUtils.Logger) {
        timelineUtils.Logger.error(message, error);
    } else {
        console.error(message, error != null ? error : '');
    }
}
function logWarn(message, data) {
    if (typeof timelineUtils !== 'undefined' && timelineUtils.Logger) {
        timelineUtils.Logger.warn(message, data);
    } else {
        console.warn(message, data != null ? data : '');
    }
}

// Global error handlers for production: catch uncaught errors and unhandled rejections
if (typeof window !== 'undefined') {
    window.onerror = function (message, source, lineno, colno, error) {
        logError(`Uncaught error at ${source || 'unknown'}:${lineno}:${colno} — ${message}`, error);
        return false;
    };
    window.addEventListener('unhandledrejection', function (event) {
        logError('Unhandled promise rejection', event.reason);
    });
}

const STORAGE_KEY_PLACE_DETAILS_OPT_IN = 'mytravelrecap_place_details_opt_in';
function getPlaceDetailsOptIn() {
    try {
        return localStorage.getItem(STORAGE_KEY_PLACE_DETAILS_OPT_IN) === 'true';
    } catch (e) {
        return false;
    }
}
function setPlaceDetailsOptIn(value) {
    try {
        localStorage.setItem(STORAGE_KEY_PLACE_DETAILS_OPT_IN, value ? 'true' : 'false');
    } catch (e) {}
}

// Lazy-load scripts to reduce initial bundle and improve FCP/LCP
const loadedScriptPromises = new Map();
function loadScript(src) {
    if (loadedScriptPromises.has(src)) return loadedScriptPromises.get(src);
    const existing = document.querySelector(`script[src="${src}"]`);
    if (existing && existing.dataset.loaded === 'true') return Promise.resolve();
    const promise = new Promise((resolve, reject) => {
        const s = existing || document.createElement('script');
        const onDone = () => {
            s.dataset.loaded = 'true';
            resolve();
        };
        const onFail = () => {
            loadedScriptPromises.delete(src);
            if (!existing) s.remove();
            reject(new Error(`Failed to load script: ${src}`));
        };
        s.addEventListener('load', onDone, { once: true });
        s.addEventListener('error', onFail, { once: true });
        if (!existing) {
            s.src = src;
            document.head.appendChild(s);
        }
    });
    loadedScriptPromises.set(src, promise);
    return promise;
}
function loadScriptsInOrder(urls) {
    return urls.reduce((p, url) => p.then(() => loadScript(url)), Promise.resolve());
}

let d3GlobePromise = null;
function ensureD3AndGlobeLoaded() {
    if (typeof window.d3 !== 'undefined' && typeof window.Globe === 'function') {
        return Promise.resolve();
    }
    if (d3GlobePromise) return d3GlobePromise;
    const loadD3 = () =>
        typeof window.d3 !== 'undefined'
            ? Promise.resolve()
            : loadScript('https://d3js.org/d3.v7.min.js').catch(() =>
                loadScript('https://cdn.jsdelivr.net/npm/d3@7/dist/d3.min.js')
            );
    d3GlobePromise = loadD3()
        .then(() => (typeof window.Globe === 'function' ? Promise.resolve() : loadScript('components/globe.js?v=20261219j')))
        .catch((err) => {
            d3GlobePromise = null;
            throw err;
        });
    return d3GlobePromise;
}

// Google Maps JavaScript API dynamic library import bootstrap
// Reference: https://developers.google.com/maps/documentation/javascript/load-maps-js-api?utm_campaign=gmp_mcp_codeassist_v1_aistudio
function bootstrapGoogleMapsApi(apiKey) {
    if (window.google && window.google.maps && typeof window.google.maps.importLibrary === 'function') {
        return;
    }
    ((g) => {
        let h;
        let a;
        let k;
        const p = 'The Google Maps JavaScript API';
        const c = 'google';
        const l = 'importLibrary';
        const q = '__ib__';
        const m = document;
        let b = window;
        b = b[c] || (b[c] = {});
        const d = b.maps || (b.maps = {});
        const r = new Set();
        const e = new URLSearchParams();
        const u = () =>
            h ||
            (h = new Promise(async (f, n) => {
                a = m.createElement('script');
                e.set('libraries', [...r] + '');
                for (k in g) {
                    e.set(k.replace(/[A-Z]/g, (t) => '_' + t[0].toLowerCase()), g[k]);
                }
                e.set('callback', c + '.maps.' + q);
                a.src = `https://maps.${c}apis.com/maps/api/js?` + e;
                d[q] = f;
                a.onerror = () => {
                    h = null;
                    n(Error(p + ' could not load.'));
                };
                a.nonce = m.querySelector('script[nonce]')?.nonce || '';
                m.head.append(a);
            }));
        if (!d[l]) {
            d[l] = (f, ...n) => r.add(f) && u().then(() => d[l](f, ...n));
        }
    })({
        key: apiKey,
        v: 'weekly'
    });
}

let mapLibsPromise = null;
function ensureMapLibrariesLoaded() {
    if (mapLibsPromise) return mapLibsPromise;
    mapLibsPromise = (async () => {
        const cfg = await fetchMapsConfig();
        if (!cfg.enabled || !cfg.apiKey) {
            throw new Error('Google Maps API key is not configured.');
        }
        bootstrapGoogleMapsApi(cfg.apiKey);
        const [mapsLib, coreLib] = await Promise.all([
            google.maps.importLibrary('maps'),
            google.maps.importLibrary('core')
        ]);
        googleMapsLib = mapsLib;
        googleCoreLib = coreLib;
        return { mapsLib, coreLib };
    })().catch((err) => {
        mapLibsPromise = null;
        throw err;
    });
    return mapLibsPromise;
}

let placesLibPromise = null;
function ensurePlacesLibraryLoaded() {
    if (placesLibPromise) return placesLibPromise;
    placesLibPromise = (async () => {
        const cfg = await fetchMapsConfig();
        if (!cfg.enabled || !cfg.apiKey) {
            throw new Error('Google Maps API key is not configured.');
        }

        bootstrapGoogleMapsApi(cfg.apiKey);
        const { Place, SearchNearbyRankPreference } = await google.maps.importLibrary('places');
        return { Place, SearchNearbyRankPreference };
    })().catch((err) => {
        placesLibPromise = null;
        throw err;
    });
    return placesLibPromise;
}

let htmlToImagePromise = null;
function ensureHtmlToImageLoaded() {
    if (htmlToImagePromise) return htmlToImagePromise;
    htmlToImagePromise = loadScript('https://cdnjs.cloudflare.com/ajax/libs/html-to-image/1.11.11/html-to-image.min.js');
    return htmlToImagePromise;
}

let rbushPromise = null;
function ensureRbushLoaded() {
    if (rbushPromise) return rbushPromise;
    rbushPromise = loadScript('https://cdn.jsdelivr.net/npm/rbush@3.0.1/rbush.min.js');
    return rbushPromise;
}
const HEATMAP_THRESHOLD = getConfig('HEATMAP_THRESHOLD', 500);
const MARKER_BATCH_SIZE = getConfig('MARKER_BATCH_SIZE', 200);

function applyGoogleMapTheme(style) {
    if (!map) return;
    if (window.MapPosterEngine && typeof getActiveMapPosterThemeId === 'function') {
        const posterStyle = window.MapPosterEngine.buildGoogleMapStylesFromTheme(getActiveMapPosterThemeId());
        map.setOptions({
            styles: posterStyle.styles,
            backgroundColor: posterStyle.backgroundColor
        });
        return;
    }
    const themeKey = style === 'light' ? 'light' : 'dark';
    const themeConfig = GOOGLE_MAP_THEMES[themeKey];
    map.setOptions({
        styles: themeConfig.styles,
        backgroundColor: themeConfig.backgroundColor
    });
}

// Initialize minimal custom-styled Google Map (call after ensureMapLibrariesLoaded())
function initMap() {
    if (isMapInitialized && map) return;
    if (!googleMapsLib || !googleMapsLib.Map) {
        logError('Google Maps library not loaded');
        const errorMsg = 'Unable to load Google Maps. Please check your connection.';
        if (typeof showShareToast === 'function') {
            showShareToast(errorMsg, 'error');
        }
        return;
    }

    const mapDiv = document.getElementById('map');
    if (!mapDiv) return;

    // Load saved style preference (synced with global theme)
    const savedTheme = localStorage.getItem('appTheme');
    if (savedTheme === 'dark' || savedTheme === 'light') {
        currentStyle = savedTheme;
    }

    const themeKey = currentStyle === 'light' ? 'light' : 'dark';
    const themeConfig = (window.MapPosterEngine && typeof getActiveMapPosterThemeId === 'function')
        ? window.MapPosterEngine.buildGoogleMapStylesFromTheme(getActiveMapPosterThemeId())
        : GOOGLE_MAP_THEMES[themeKey];
    const controlPos = (googleCoreLib && googleCoreLib.ControlPosition)
        ? googleCoreLib.ControlPosition.RIGHT_CENTER
        : (window.google && google.maps && google.maps.ControlPosition ? google.maps.ControlPosition.RIGHT_CENTER : undefined);

    map = new googleMapsLib.Map(mapDiv, {
        center: { lat: 20, lng: 0 },
        zoom: 2,
        minZoom: 2,
        maxZoom: 19,
        styles: themeConfig.styles,
        backgroundColor: themeConfig.backgroundColor,
        disableDefaultUI: true,
        zoomControl: true,
        zoomControlOptions: controlPos !== undefined ? { position: controlPos } : undefined,
        mapTypeControl: false,
        streetViewControl: false,
        fullscreenControl: false,
        rotateControl: false,
        scaleControl: false,
        clickableIcons: false,
        gestureHandling: 'greedy',
        restriction: {
            latLngBounds: { north: 85, south: -85, west: -180, east: 180 },
            strictBounds: false
        },
        internalUsageAttributionIds: [GMP_ATTRIBUTION_ID]
    });

    mapInfoWindow = new googleMapsLib.InfoWindow({
        maxWidth: 270
    });

    // Close popup when clicking empty map background
    map.addListener('click', () => {
        if (mapInfoWindow) mapInfoWindow.close();
    });

    // Track user camera state cleanly
    map.addListener('idle', () => {
        if (!map) return;
        const center = map.getCenter();
        if (center) {
            lastMapView = {
                center: { lat: center.lat(), lng: center.lng() },
                zoom: map.getZoom()
            };
        }
    });

    updateStyleButtons();
    updateMapTheme();

    // Keep map sized properly across viewport/orientation changes
    window.addEventListener('resize', () => {
        if (map && isMapOverlayOpen && window.google && google.maps && google.maps.event) {
            google.maps.event.trigger(map, 'resize');
        }
    }, { passive: true });

    // Initialize year timeline if data already loaded
    if (isDataLoaded && mapYears.length > 0) {
        initializeYearFilter(mapYears);
    }

    // Load saved year preference
    const savedYear = localStorage.getItem('mapYear');
    if (savedYear) {
        selectedYear = savedYear === '' ? null : savedYear;
    }

    // Setup fullscreen listeners
    setupFullscreenListeners();
    isMapInitialized = true;
}

// Initialize year filter as modern horizontal timeline
function initializeYearFilter(availableYears) {
    const timelineContainer = document.getElementById('timeline-years');
    const timelineSelectorContainer = document.getElementById('timeline-selector-container');
    const yearTimelineBar = document.getElementById('year-timeline-bar');
    
    if (!timelineContainer) return;
    
    timelineContainer.innerHTML = '';

    // Add sliding knob for active year (like theme toggle)
    const knob = document.createElement('span');
    knob.className = 'timeline-switch-knob';
    timelineContainer.appendChild(knob);
    
    // Sort years descending so the bar starts with "All" followed by the newest year first
    const displayYears = [...availableYears].sort((a, b) => b - a);
    
    // Show the timeline selector and bar only if we have years (i.e., data processed)
    if (displayYears.length > 0 && timelineSelectorContainer) {
        timelineSelectorContainer.classList.remove('hidden');
        timelineSelectorContainer.classList.add('flex');
        if (yearTimelineBar) {
            yearTimelineBar.classList.remove('hidden');
            setTimeout(scrollActiveYearToCenter, 80);
        }
    } else if (yearTimelineBar) {
        yearTimelineBar.classList.add('hidden');
    }
    
    // Add "All" button first
    const allYearsBtn = document.createElement('button');
    allYearsBtn.className = 'timeline-year-btn' + (!selectedYear ? ' active' : '');
    allYearsBtn.textContent = 'All';
    allYearsBtn.dataset.year = '';
    allYearsBtn.addEventListener('click', () => selectTimelineYear(''));
    timelineContainer.appendChild(allYearsBtn);

    // Create year buttons (newest to oldest)
    displayYears.forEach((year) => {
        const yearBtn = document.createElement('button');
        yearBtn.className = 'timeline-year-btn';
        if (selectedYear && parseInt(selectedYear) === year) {
            yearBtn.classList.add('active');
        }
        yearBtn.dataset.year = year;
        yearBtn.textContent = year;
        yearBtn.addEventListener('click', () => selectTimelineYear(year.toString()));
        
        timelineContainer.appendChild(yearBtn);
    });

    // If we have years and no selected year (or invalid one), select the most recent one
    if (displayYears.length > 0 && (!selectedYear || !displayYears.includes(parseInt(selectedYear)))) {
        selectedYear = displayYears[0].toString(); // Most recent (first in descending order)
        localStorage.setItem('mapYear', selectedYear);
        // Update title to reflect year
        setRecapHeaderTitle(`Your ${selectedYear} Recap`);
    }

    // Always sync timeline selection (active class + knob position) after building the DOM,
    // so the correct year is shown with the right colour when the map opens for the first time.
    if (displayYears.length > 0) {
        requestAnimationFrame(() => {
            updateTimelineSelection();
        });
    }

    // Center-scroll: when user scrolls the year bar, select the year that ends up in the center
    const shell = document.getElementById('year-timeline-shell');
    if (shell && availableYears.length > 0 && !shell.dataset.scrollListenerAttached) {
        shell.dataset.scrollListenerAttached = '1';
        let scrollEndTimer = null;
        shell.addEventListener('scroll', () => {
            clearTimeout(scrollEndTimer);
            scrollEndTimer = setTimeout(() => {
                const shellRect = shell.getBoundingClientRect();
                const centerX = shellRect.left + shellRect.width / 2;
                const buttons = shell.querySelectorAll('.timeline-year-btn');
                let closest = null;
                let closestDist = Infinity;
                buttons.forEach((btn) => {
                    const r = btn.getBoundingClientRect();
                    const btnCenter = r.left + r.width / 2;
                    const dist = Math.abs(btnCenter - centerX);
                    if (dist < closestDist) {
                        closestDist = dist;
                        closest = btn;
                    }
                });
                if (closest && closest.dataset.year !== (selectedYear || '')) {
                    selectTimelineYear(closest.dataset.year);
                }
            }, 120);
        }, { passive: true });
    }
}

// Select a year from the timeline
function selectTimelineYear(year) {
    selectedYear = year === '' ? null : year;
    localStorage.setItem('mapYear', year);
    updateTimelineSelection();
    
    // Update header title
    if (selectedYear) {
        setRecapHeaderTitle(`Your ${selectedYear} Recap`);
    } else {
        setRecapHeaderTitle(`Your Travel Recap`);
    }
    
    // Trigger the same filter logic as the old dropdown
    onYearFilterChange({ target: { value: year } });
}

// Scroll the year timeline so the selected year is in the center
function scrollActiveYearToCenter() {
    const shell = document.getElementById('year-timeline-shell');
    if (!shell) return;
    const activeBtn = shell.querySelector('.timeline-year-btn.active');
    if (!activeBtn) return;
    const shellRect = shell.getBoundingClientRect();
    const btnRect = activeBtn.getBoundingClientRect();
    const btnCenter = btnRect.left - shellRect.left + btnRect.width / 2;
    const scrollTarget = shell.scrollLeft + btnCenter - shell.clientWidth / 2;
    shell.scrollTo({ left: Math.max(0, scrollTarget), behavior: 'smooth' });
}

// Update visual selection state on timeline
function updateTimelineSelection() {
    const timelineContainer = document.getElementById('timeline-years');
    if (!timelineContainer) return;
    
    // Update all year buttons
    const yearBtns = timelineContainer.querySelectorAll('.timeline-year-btn');
    yearBtns.forEach(btn => {
        const btnYear = btn.dataset.year;
        if (btnYear === (selectedYear || '')) {
            btn.classList.add('active');
        } else {
            btn.classList.remove('active');
        }
    });

    // Move the sliding knob to the active button
    const activeBtn = timelineContainer.querySelector('.timeline-year-btn.active');
    const knob = timelineContainer.querySelector('.timeline-switch-knob');
    if (knob && activeBtn) {
        const left = activeBtn.offsetLeft;
        const width = activeBtn.offsetWidth;
        knob.style.width = `${width}px`;
        knob.style.transform = `translateX(${left}px)`;
    }

    // Keep selected year centered in the timeline bar
    requestAnimationFrame(() => scrollActiveYearToCenter());
}

// ===== GLOBAL THEME SYSTEM =====

let currentTheme = 'dark';

// Initialize global theme (website always dark; toggle only affects globe + map style)
function initGlobalTheme() {
    // Website is always dark
    document.body.classList.add('dark');

    // Globe/map style: saved preference or default dark
    const savedTheme = localStorage.getItem('appTheme');
    if (savedTheme === 'dark' || savedTheme === 'light') {
        currentTheme = savedTheme;
    } else {
        currentTheme = 'dark';
    }

    document.body.setAttribute('data-globe-map-style', currentTheme);
    updateThemeButtons();
    if (map) {
        switchMapStyle(currentTheme);
    } else {
        currentStyle = currentTheme;
    }
    localStorage.setItem('appTheme', currentTheme);
}

// ===== GLOBAL LOADING OVERLAY =====

function showLoadingScreen(message) {
    let overlay = document.getElementById('global-loading-overlay');

    if (!overlay) {
        overlay = document.createElement('div');
        overlay.id = 'global-loading-overlay';
        overlay.style.position = 'fixed';
        overlay.style.inset = '0';
        overlay.style.zIndex = '9998';
        overlay.style.display = 'flex';
        overlay.style.alignItems = 'center';
        overlay.style.justifyContent = 'center';
        overlay.style.background = 'rgba(15, 23, 42, 0.75)'; // slate-900/75
        overlay.style.backdropFilter = 'blur(6px)';

        const inner = document.createElement('div');
        inner.id = 'global-loading-inner';
        inner.style.padding = '20px 28px';
        inner.style.borderRadius = '16px';
        inner.style.background = 'rgba(15, 23, 42, 0.9)';
        inner.style.boxShadow = '0 20px 40px rgba(0,0,0,0.45)';
        inner.style.display = 'flex';
        inner.style.flexDirection = 'row';
        inner.style.alignItems = 'center';
        inner.style.gap = '12px';
        inner.style.color = '#e5e7eb';
        inner.style.fontSize = '14px';
        inner.style.fontWeight = '500';

        const spinner = document.createElement('div');
        spinner.style.width = '18px';
        spinner.style.height = '18px';
        spinner.style.borderRadius = '9999px';
        spinner.style.border = '2px solid rgba(148, 163, 184, 0.5)';
        spinner.style.borderTopColor = '#60a5fa';
        spinner.style.animation = 'travelrecap-spin 0.8s linear infinite';

        const text = document.createElement('span');
        text.id = 'global-loading-message';
        text.textContent = message || 'Processing your timeline...';

        inner.appendChild(spinner);
        inner.appendChild(text);
        overlay.appendChild(inner);
        document.body.appendChild(overlay);

        // Inject a minimal keyframes rule once
        if (!document.getElementById('travelrecap-loading-style')) {
            const style = document.createElement('style');
            style.id = 'travelrecap-loading-style';
            style.textContent = '@keyframes travelrecap-spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }';
            document.head.appendChild(style);
        }
    } else {
        overlay.style.display = 'flex';
        const msgEl = document.getElementById('global-loading-message');
        if (msgEl) {
            msgEl.textContent = message || 'Processing your timeline...';
        }
    }
}

function hideLoadingScreen() {
    const overlay = document.getElementById('global-loading-overlay');
    if (overlay) {
        overlay.style.display = 'none';
    }
}

// Apply globe/map style only (website stays dark)
function applyGlobalTheme(theme) {
    currentTheme = theme;
    const body = document.body;

    body.classList.add('dark');
    body.setAttribute('data-globe-map-style', theme);

    updateThemeButtons();
    if (map) {
        switchMapStyle(theme);
    } else {
        currentStyle = theme;
    }
    localStorage.setItem('appTheme', theme);
}

// Update theme button states
function updateThemeButtons() {
    const lightBtn = document.getElementById('theme-light');
    const darkBtn = document.getElementById('theme-dark');
    
    if (!lightBtn || !darkBtn) return;
    
    if (currentTheme === 'light') {
        lightBtn.classList.add('active');
        darkBtn.classList.remove('active');
        lightBtn.setAttribute('aria-pressed', 'true');
        darkBtn.setAttribute('aria-pressed', 'false');
    } else {
        lightBtn.classList.remove('active');
        darkBtn.classList.add('active');
        lightBtn.setAttribute('aria-pressed', 'false');
        darkBtn.setAttribute('aria-pressed', 'true');
    }
}

// Switch global theme
function switchGlobalTheme(theme) {
    applyGlobalTheme(theme);
}

let isUserUploadedData = false;

// Handle file upload
function handleFileUpload(event) {
    const file = event.target.files[0];
    if (!file) {
        return;
    }

    isUserUploadedData = true;
    if (window.RecapCollections && typeof window.RecapCollections.setUserUploadedData === 'function') {
        window.RecapCollections.setUserUploadedData(true);
    }

    const statusSpan = document.getElementById('upload-status');
    if (!statusSpan) {
        return;
    }
    const sizeMb = file && file.size ? (file.size / (1024 * 1024)).toFixed(1) : null;
    statusSpan.textContent = sizeMb ? `Reading ${sizeMb} MB file…` : 'Parsing...';

    function done() {
        statusSpan.className = 'text-sm font-medium text-green-600';
        statusSpan.textContent = 'Done!';
        timelineUtils.Logger.info('Loaded data successfully');
        hideLoadingScreen();
    }

    function fail(err) {
        timelineUtils.Logger.error('Error parsing JSON:', err);
        statusSpan.innerHTML = `<span class="block">Error: ${err.message}</span>`;
        statusSpan.className = 'text-sm font-medium text-red-600 max-w-md';
        hideLoadingScreen();
    }

    function runSyncFromFile() {
        const reader = new FileReader();
        reader.onload = function (e) {
            const jsonText = e.target.result;
            ensureRbushLoaded().then(() => {
                try {
                    const json = JSON.parse(jsonText);
                    const segments = timelineUtils.getSegmentsFromData(json);
                    if (!segments.length) {
                        const hint = Array.isArray(json)
                            ? ' (root array was empty)'
                            : ` (expected 'semanticSegments', 'timelineObjects', or root array; got keys: ${Object.keys(json).slice(0, 5).join(', ')})`;
                        throw new Error(`Invalid JSON structure. No timeline segments found${hint}`);
                    }
                    processAndRenderData(json);
                    done();
                } catch (error) {
                    fail(error);
                }
            }).catch(() => fail(new Error('Required script failed to load.')));
        };
        reader.onerror = () => fail(new Error('Could not read the selected file.'));
        reader.readAsText(file);
    }

    showLoadingScreen(sizeMb
        ? `Reading ${sizeMb} MB Google Timeline file off the main thread…`
        : 'Loading your Google Timeline file…');

    // Ensure country boundaries are ready before worker processes trips & countries
    Promise.resolve(typeof loadCountryGeoJSON === 'function' ? loadCountryGeoJSON() : null)
        .catch(() => null)
        .finally(() => {
            if (typeof Worker === 'undefined') {
                runSyncFromFile();
                return;
            }
            try {
                const worker = new Worker('timeline-worker.js?v=20261213d');
                worker.onmessage = function (event) {
                    const data = event.data || {};
                    if (data.type === 'progress') {
                        if (data.message) showLoadingScreen(data.message);
                        return;
                    }
                    if (data.error || data.type === 'error') {
                        worker.terminate();
                        if (typeof data.error === 'string' && /is not a function|failed to load/i.test(data.error)) {
                            runSyncFromFile();
                            return;
                        }
                        fail(new Error(data.error || 'Worker parse failed'));
                        return;
                    }
                    worker.terminate();
                    applyProcessedDataFromWorker(data);
                    done();
                };
                worker.onerror = function () {
                    worker.terminate();
                    runSyncFromFile();
                };
                // Pass File directly to Worker so 50MB–150MB+ raw text never duplicates on main thread
                worker.postMessage({
                    file,
                    countryGeoJSON: countryGeoJSONCache || null,
                    probabilityThreshold: getConfig('PROBABILITY_THRESHOLD', 0)
                });
            } catch (err) {
                runSyncFromFile();
            }
        });
}

function loadDemoData() {
    isUserUploadedData = false;
    if (window.RecapCollections && typeof window.RecapCollections.setUserUploadedData === 'function') {
        window.RecapCollections.setUserUploadedData(false);
    }

    const statusSpan = document.getElementById('upload-status');
    if (statusSpan) {
        statusSpan.textContent = 'Loading demo data...';
        statusSpan.className = 'text-sm font-medium text-gray-500 dark:text-gray-400 min-h-[20px]';
    }

    showLoadingScreen('Loading demo experience…');

    (async () => {
        try {
            const demoUrl = getConfig('DATA_DEMO_URL', 'assets/demo-timeline.json');
            const [response] = await Promise.all([
                fetch(demoUrl).then((res) => (res.ok ? res : fetch('assets/demo-timeline.json'))),
                loadCountryGeoJSON()
            ]);
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            const contentType = response.headers.get('content-type') || '';
            if (contentType.includes('text/html')) {
                throw new Error('Demo data endpoint returned HTML instead of JSON');
            }
            const json = await response.json();
            processAndRenderData(json);
            if (statusSpan) {
                statusSpan.textContent = 'Demo loaded!';
                statusSpan.className = 'text-sm font-medium text-green-600';
            }
        } catch (error) {
            timelineUtils.Logger.error('Error loading demo data:', error);
            if (statusSpan) {
                statusSpan.textContent = 'Demo failed to load.';
                statusSpan.className = 'text-sm font-medium text-red-600';
            }
        } finally {
            hideLoadingScreen();
        }
    })();
}

// Apply Worker result (allSegments, allLocations, years, initialStats) and update UI – same as processAndRenderData but without parse/process
function applyProcessedDataFromWorker(payload) {
    const { allSegments: segs, allLocations: locs, years, initialStats, initialAdvancedStats, trips } = payload;
    allSegments = segs;
    allLocations = locs;
    allTrips = Array.isArray(trips) ? trips : (typeof timelineUtils.extractTrips === 'function' ? timelineUtils.extractTrips(allSegments) : []);
    mapYears = [...years];
    isDataLoaded = true;

    // Populate all-time stats cache and clear per-year cache
    cachedAllTimeStats = timelineUtils.calculateStats(allSegments);
    cachedAllTimeAdvancedStats = initialAdvancedStats || timelineUtils.calculateAdvancedStats(allSegments);
    statsCacheByYear = {};

    timelineUtils.Logger.info(`Parsed ${allLocations.length} locations and ${allTrips.length} trips`);

    const visitedCountries = Array.isArray(initialStats.countries) ? initialStats.countries : [];
    hideBackgroundGlobe();

    ensureD3AndGlobeLoaded()
        .then(() => {
            const globeContainer = document.getElementById('globe-container');
            if (globeContainer && typeof Globe === 'function') {
                globeContainer.innerHTML = '';
                window.visitedCountriesArray = visitedCountries;
                globe = new Globe('globe-container', visitedCountries);
                globeContainer.classList.remove('opacity-0');
                globeContainer.classList.add('opacity-50');
            }
        })
        .catch((err) => {
            timelineUtils.Logger.warn('Globe library unavailable, continuing without 3D globe:', err);
        })
        .finally(() => {
            try {
                initializeYearFilter(years);
                if (years.length > 0) {
                    const sortedYears = [...years].sort((a, b) => a - b);
                    selectedYear = sortedYears[sortedYears.length - 1].toString();
                    localStorage.setItem('mapYear', selectedYear);
                    updateTimelineSelection();
                    setRecapHeaderTitle(`Your ${selectedYear} Recap`);
                    const headerDesc = document.getElementById('header-description');
                    if (headerDesc) headerDesc.classList.add('hidden');
                }

                document.body.classList.add('recap-loaded');
                if (window.TripExplorer) {
                    window.TripExplorer.setGeoJSON(countryGeoJSONCache);
                    window.TripExplorer.setTrips(allTrips, selectedYear);
                }
                renderDashboard();

                const uploadSection = document.getElementById('upload-section');
                if (uploadSection) uploadSection.classList.add('hidden');
                const howToCard = document.getElementById('how-to-timeline-card');
                if (howToCard) howToCard.classList.add('hidden');
                const shareButton = document.getElementById('taskbar-share');
                if (shareButton) shareButton.classList.remove('hidden');
                const restartButton = document.getElementById('restart-button');
                if (restartButton) restartButton.classList.remove('hidden');

                if (window.innerWidth < 768) {
                    window.scrollTo({ top: 0, behavior: 'auto' });
                    updateMobileSwipeIndicators();
                    if (typeof triggerGlobeRevealUpdate === 'function') {
                        requestAnimationFrame(() => triggerGlobeRevealUpdate());
                    }
                } else {
                    const dashboard = document.getElementById('dashboard-content');
                    if (dashboard && typeof dashboard.scrollIntoView === 'function') {
                        dashboard.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }
                }
            } catch (renderErr) {
                timelineUtils.Logger.error('Error rendering dashboard:', renderErr);
            }
        });
}

// Process Google Timeline JSON & Update UI (main-thread fallback when Worker unavailable)
function processAndRenderData(json) {
    timelineUtils.Logger.time('Data Processing');
    const probabilityThreshold = getConfig('PROBABILITY_THRESHOLD', 0);
    const processed = timelineUtils.processTimelineData(json, { probabilityThreshold });

    allSegments = processed.allSegments;
    allLocations = processed.allLocations;
    allTrips = typeof timelineUtils.extractTrips === 'function' ? timelineUtils.extractTrips(allSegments) : [];
    const years = processed.years;
    mapYears = [...years];
    isDataLoaded = true;

    // Populate all-time stats cache and clear per-year cache
    const initialStats = timelineUtils.calculateStats(allSegments);
    cachedAllTimeStats = initialStats;
    cachedAllTimeAdvancedStats = timelineUtils.calculateAdvancedStats(allSegments);
    statsCacheByYear = {};

    timelineUtils.Logger.info(`Parsed ${allLocations.length} locations and ${allTrips.length} trips`);
    timelineUtils.Logger.timeEnd('Data Processing');

    hideBackgroundGlobe();

    ensureD3AndGlobeLoaded()
        .then(() => {
            const globeContainer = document.getElementById('globe-container');
            if (globeContainer && typeof Globe === 'function') {
                globeContainer.innerHTML = '';
                const visitedCountries = Array.from(initialStats.countries);
                window.visitedCountriesArray = visitedCountries;
                globe = new Globe('globe-container', visitedCountries);
                globeContainer.classList.remove('opacity-0');
                globeContainer.classList.add('opacity-50');
            }
        })
        .catch((err) => {
            timelineUtils.Logger.warn('Globe library unavailable, continuing without 3D globe:', err);
        })
        .finally(() => {
            try {
                initializeYearFilter(years);
                if (years.length > 0) {
                    const sortedYears = [...years].sort((a, b) => a - b);
                    selectedYear = sortedYears[sortedYears.length - 1].toString();
                    localStorage.setItem('mapYear', selectedYear);
                    updateTimelineSelection();
                    setRecapHeaderTitle(`Your ${selectedYear} Recap`);
                    const headerDesc = document.getElementById('header-description');
                    if (headerDesc) headerDesc.classList.add('hidden');
                }

                document.body.classList.add('recap-loaded');
                if (window.TripExplorer) {
                    window.TripExplorer.setGeoJSON(countryGeoJSONCache);
                    window.TripExplorer.setTrips(allTrips, selectedYear);
                }
                renderDashboard();

                const uploadSection = document.getElementById('upload-section');
                if (uploadSection) uploadSection.classList.add('hidden');
                const howToCard = document.getElementById('how-to-timeline-card');
                if (howToCard) howToCard.classList.add('hidden');
                const shareButton = document.getElementById('taskbar-share');
                if (shareButton) shareButton.classList.remove('hidden');
                const restartButton = document.getElementById('restart-button');
                if (restartButton) restartButton.classList.remove('hidden');

                if (window.innerWidth < 768) {
                    window.scrollTo({ top: 0, behavior: 'auto' });
                    updateMobileSwipeIndicators();
                    if (typeof triggerGlobeRevealUpdate === 'function') {
                        requestAnimationFrame(() => triggerGlobeRevealUpdate());
                    }
                } else {
                    const dashboard = document.getElementById('dashboard-content');
                    if (dashboard && typeof dashboard.scrollIntoView === 'function') {
                        dashboard.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }
                }
            } catch (renderErr) {
                timelineUtils.Logger.error('Error rendering dashboard:', renderErr);
            }
        });
}

// Main render function that updates all sections based on selectedYear
function renderDashboard() {
    // 1. Render Map (skip dropping all-pins markers on top of an active single-trip route)
    const hasActiveMapTrip = Boolean(
        isMapOverlayOpen &&
        window.TripExplorer &&
        typeof window.TripExplorer.getActiveMapTrip === 'function' &&
        window.TripExplorer.getActiveMapTrip()
    );
    if (!hasActiveMapTrip) {
        renderMarkers();
    }

    // 2. Resolve stats from cache or compute
    const currentYear = selectedYear ? parseInt(selectedYear) : null;
    const cacheKey = currentYear === null ? 'all' : String(currentYear);
    let stats, advancedStats, statsSegments;

    if (statsCacheByYear[cacheKey]) {
        const cached = statsCacheByYear[cacheKey];
        stats = cached.stats;
        advancedStats = cached.advancedStats;
        statsSegments = cached.statsSegments;
    } else {
        statsSegments = currentYear
            ? allSegments.filter(s => {
                if (!s.startTime) return false;
                return new Date(s.startTime).getFullYear() === currentYear;
            })
            : allSegments;
        stats = timelineUtils.calculateStats(statsSegments);
        advancedStats = timelineUtils.calculateAdvancedStats(statsSegments);
        statsCacheByYear[cacheKey] = { stats, advancedStats, statsSegments };
    }

    if (currentYear) {
        setRecapHeaderTitle(`Your ${currentYear} Recap`);
    } else {
        setRecapHeaderTitle(`Your Travel Recap`);
    }

    const allTimeStats = cachedAllTimeStats !== null ? cachedAllTimeStats : timelineUtils.calculateStats(allSegments);
    const allTimeAdvancedStats = cachedAllTimeAdvancedStats !== null ? cachedAllTimeAdvancedStats : timelineUtils.calculateAdvancedStats(allSegments);

    lastYearStats = stats;
    lastAllTimeStats = allTimeStats;
    lastAdvancedStats = advancedStats;
    lastAllTimeAdvancedStats = allTimeAdvancedStats;

    // 4. Update UI Sections
    renderStatistics(stats);
    renderTravelSummary(stats);
    renderTravelTrends(stats.transport);
    renderVisitTrends(stats.visits);
    renderHighlights(stats.visits, statsSegments);
    renderAllTimeStats(allTimeStats);

    // 5. Render New Metrics
    renderEcoImpact(advancedStats.eco);
    renderTimeDistribution(advancedStats.time);
    renderRecordBreakers(advancedStats.records, statsSegments);
    
    // 6. Render Transport Breakdown and Top Places (new typography sections)
    renderTransportBreakdown(stats.transport);
    renderTopPlacesSection(stats.visits);

    // 7. Render Interactive Data Visuals across all story cards
    renderDistanceInteractiveVisual(stats);
    renderPlacesInteractiveVisual(stats, statsSegments);
    renderVisitsInteractiveVisual(stats, statsSegments);
    renderSummaryInteractiveVisual(stats);
    renderLifetimeInteractiveVisual();
    if (window.TripExplorer) {
        window.TripExplorer.updateForYear(currentYear);
    }

    // 8. Reveal Dashboard
    const dashboard = document.getElementById('dashboard-content');
    if (dashboard) {
        dashboard.classList.remove('hidden');

        // Initialize general scroll animations for stats
        initScrollAnimations();
        
        // Initialize globe-to-map reveal animation (replaces old globe scroll animation)
        initGlobeMapReveal();

        // Sync active year's real coordinates & focus target onto the 3D globe overlay
        if (typeof syncGlobeTravelPoints === 'function') {
            syncGlobeTravelPoints();
        }

        // Trigger fluid motion graphics & scroll-driven artwork parallax refresh
        if (typeof refreshFluidMotionPosters === 'function') {
            requestAnimationFrame(() => refreshFluidMotionPosters());
        }

        // Refresh MapToPoster live world map & poster studio
        if (typeof refreshMapPosterStudio === 'function') {
            requestAnimationFrame(() => refreshMapPosterStudio());
        }

        // Refresh Countries, States per Country, Digital Passport & Optional Leaderboard Score Card
        if (window.RecapCollections && typeof window.RecapCollections.update === 'function') {
            window.RecapCollections.update({
                allSegments,
                yearSegments: statsSegments,
                selectedYear,
                allTimeStats: cachedAllTimeStats,
                allTimeAdvancedStats: cachedAllTimeAdvancedStats,
                allTrips,
                years: mapYears,
                isUserUploadedData
            });
        }
    }
}

function renderEcoImpact(ecoStats) {
    // Update Typography Story Section for Eco
    const distanceByType = ecoStats.distanceByType || {};
    const nonVehicleKm = (distanceByType.WALKING || 0)
        + (distanceByType.RUNNING || 0)
        + (distanceByType.CYCLING || 0);
    const vehicleFactor = 150; // g CO2 per km for passenger vehicle
    const savedKg = Math.round((nonVehicleKm * vehicleFactor) / 1000);
    const treesNeeded = Math.ceil(savedKg / 25); // Approx 25kg CO2 per tree per year
    
    // Eco CO2 story element
    const ecoCo2El = document.getElementById('stat-eco-co2');
    if (ecoCo2El) {
        setKineticStatText(ecoCo2El, `${savedKg.toLocaleString()} kg CO₂ saved`, savedKg, (v) => `${Math.round(v).toLocaleString()} kg CO₂ saved`);
    }
    
    // Trees count element
    const treesCountEl = document.getElementById('stat-trees-count');
    if (treesCountEl) {
        setKineticStatText(treesCountEl, treesNeeded.toLocaleString(), treesNeeded, (v) => Math.round(v).toLocaleString());
    }

    renderEcoInteractiveVisual(ecoStats, savedKg);
    
    // Keep backward compatibility with hidden grid
    const grid = document.getElementById('eco-impact-grid');
    if (grid) {
        grid.innerHTML = '';
    }
}

function renderTimeDistribution(timeStats) {
    // Convert milliseconds to human-readable format
    function formatDuration(ms) {
        const hours = ms / (1000 * 60 * 60);
        const days = hours / 24;
        
        if (days >= 1) {
            // Show days if >= 1 day
            const roundedDays = Math.round(days * 10) / 10; // 1 decimal place
            return { value: roundedDays, unit: roundedDays === 1 ? 'day' : 'days', decimals: 1 };
        } else {
            // Show hours if < 1 day
            const roundedHours = Math.round(hours);
            return { value: roundedHours, unit: roundedHours === 1 ? 'hour' : 'hours', decimals: 0 };
        }
    }
    
    const movingFormatted = formatDuration(timeStats.moving);
    const stationaryFormatted = formatDuration(timeStats.stationary);
    
    // Time moving story element
    const timeMovingEl = document.getElementById('stat-time-moving');
    const timeMovingUnitEl = document.getElementById('stat-time-moving-unit');
    if (timeMovingEl) {
        setKineticStatText(
            timeMovingEl,
            String(movingFormatted.value),
            movingFormatted.value,
            (v) => (movingFormatted.decimals ? v.toFixed(1) : String(Math.round(v)))
        );
    }
    if (timeMovingUnitEl) {
        timeMovingUnitEl.textContent = movingFormatted.unit;
    }
    
    // Time stationary story element
    const timeStationaryEl = document.getElementById('stat-time-stationary');
    const timeStationaryUnitEl = document.getElementById('stat-time-stationary-unit');
    if (timeStationaryEl) {
        setKineticStatText(
            timeStationaryEl,
            String(stationaryFormatted.value),
            stationaryFormatted.value,
            (v) => (stationaryFormatted.decimals ? v.toFixed(1) : String(Math.round(v)))
        );
    }
    if (timeStationaryUnitEl) {
        timeStationaryUnitEl.textContent = stationaryFormatted.unit;
    }

    renderTimeInteractiveVisual(timeStats);
    
    // Keep backward compatibility with hidden container
    const container = document.getElementById('time-distribution-stats');
    if (container) {
        container.innerHTML = '';
    }
}

function renderRecordBreakers(records, segments) {
    // Calculate records with dates from segments
    let longestDriveRecord = { distance: 0, date: null };
    let longestWalkRecord = { distance: 0, date: null };
    
    segments.forEach(segment => {
        if (segment.activity && segment.activity.distanceMeters) {
            const type = segment.activity.topCandidate?.type || 'UNKNOWN';
            const distance = segment.activity.distanceMeters;
            const date = segment.startTime ? new Date(segment.startTime) : null;
            
            if ((type === 'IN_PASSENGER_VEHICLE' || type === 'IN_VEHICLE') && distance > longestDriveRecord.distance) {
                longestDriveRecord = { distance, date };
            }
            if ((type === 'WALKING' || type === 'RUNNING') && distance > longestWalkRecord.distance) {
                longestWalkRecord = { distance, date };
            }
        }
    });
    
    // Format date helper
    const formatDate = (date) => {
        if (!date) return '';
        return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    };
    
    // Update Typography Story Section for Records
    const driveKmNum = Number((longestDriveRecord.distance / 1000).toFixed(1));
    const walkKmNum = Number((longestWalkRecord.distance / 1000).toFixed(1));
    const driveKm = driveKmNum.toFixed(1);
    const walkKm = walkKmNum.toFixed(1);
    
    // Longest drive story element
    const longestDriveEl = document.getElementById('stat-longest-drive');
    if (longestDriveEl) {
        setKineticStatText(longestDriveEl, `${driveKm} km`, driveKmNum, (v) => `${v.toFixed(1)} km`);
    }
    const longestDriveDateEl = document.getElementById('stat-longest-drive-date');
    if (longestDriveDateEl) {
        longestDriveDateEl.textContent = longestDriveRecord.date ? formatDate(longestDriveRecord.date) : '';
    }
    
    // Longest walk story element
    const longestWalkEl = document.getElementById('stat-longest-walk');
    if (longestWalkEl) {
        setKineticStatText(longestWalkEl, `${walkKm} km`, walkKmNum, (v) => `${v.toFixed(1)} km`);
    }
    const longestWalkDateEl = document.getElementById('stat-longest-walk-date');
    if (longestWalkDateEl) {
        longestWalkDateEl.textContent = longestWalkRecord.date ? formatDate(longestWalkRecord.date) : '';
    }

    renderRecordsInteractiveVisual(driveKmNum, walkKmNum);
    
    // Keep backward compatibility with hidden container
    const container = document.getElementById('record-breakers-stats');
    if (container) {
        container.innerHTML = '';
    }
}

// Transport labels & consistent single-stroke cartographic icons (zero emoji)
const transportConfig = {
    'IN_PASSENGER_VEHICLE': { label: 'Driving', icon: 'car' },
    'IN_VEHICLE': { label: 'Driving', icon: 'car' },
    'IN_TAXI': { label: 'Taxi', icon: 'car' },
    'FLYING': { label: 'Flying', icon: 'plane' },
    'IN_BUS': { label: 'Bus', icon: 'bus' },
    'IN_TRAIN': { label: 'Train', icon: 'train' },
    'IN_SUBWAY': { label: 'Subway', icon: 'train' },
    'IN_TRAM': { label: 'Tram', icon: 'train' },
    'WALKING': { label: 'Walking', icon: 'walk' },
    'RUNNING': { label: 'Running', icon: 'walk' },
    'CYCLING': { label: 'Cycling', icon: 'bike' },
    'MOTORCYCLING': { label: 'Motorcycle', icon: 'bike' },
    'IN_FERRY': { label: 'Ferry', icon: 'ship' },
    'SAILING': { label: 'Sailing', icon: 'ship' },
    'SKIING': { label: 'Skiing', icon: 'mountain' }
};

function getTransportSvgIcon(kind) {
    const paths = {
        plane: '<path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5Z"/>',
        car: '<path d="M5 17h14M6 12l1.5-4.5A2 2 0 0 1 9.4 6h5.2a2 2 0 0 1 1.9 1.5L18 12M4 12h16v5H4z"/><circle cx="7.5" cy="17" r="1.5"/><circle cx="16.5" cy="17" r="1.5"/>',
        train: '<rect x="5" y="3" width="14" height="13" rx="2.5"/><path d="M5 10h14M9 16l-2 4M15 16l2 4"/><circle cx="9" cy="13" r="0.8"/><circle cx="15" cy="13" r="0.8"/>',
        bus: '<rect x="4" y="4" width="16" height="12" rx="2"/><path d="M4 10h16M7 16v3M17 16v3"/><circle cx="8" cy="13" r="0.8"/><circle cx="16" cy="13" r="0.8"/>',
        walk: '<circle cx="12" cy="4.5" r="1.8"/><path d="M10 9.5 12 8l2.5 2.5 2.5.5M12 8l-1 5.5 3.5 3 1 4.5M11 13.5 8.5 17 7 21"/>',
        bike: '<circle cx="6" cy="16.5" r="3.2"/><circle cx="18" cy="16.5" r="3.2"/><path d="M6 16.5 10 9.5h4.5l3.5 7M10 9.5l3 7h-7M14.5 9.5 13 6.5h-2"/>',
        ship: '<path d="M3 16c2 1.2 4 1.2 6 0s4-1.2 6 0 4 1.2 6 0M5 15l1.5-5h11L19 15M9 10V6h6v4"/>',
        mountain: '<path d="m3 19 6.5-11 4.5 7 3-4.5L21 19H3Z"/>'
    };
    const content = paths[kind] || paths.car;
    return `<svg class="transport-manifest-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${content}</svg>`;
}

function renderTransportBreakdown(transportStats) {
    const grid = document.getElementById('stat-transport-grid');
    if (!grid) return;

    grid.innerHTML = '';

    // Sort by distance (descending), exclude UNKNOWN/Other, take top 6
    const sortedTransport = Object.entries(transportStats)
        .filter(([type]) => type !== 'UNKNOWN')
        .sort(([, a], [, b]) => b.distanceMeters - a.distanceMeters)
        .slice(0, 6);

    if (sortedTransport.length === 0) {
        grid.innerHTML = '<p class="col-span-full text-[#cbd5e1] text-center">No transport data available</p>';
        return;
    }

    sortedTransport.forEach(([type, data], idx) => {
        const config = transportConfig[type];
        if (!config) return;
        const distanceKm = Math.round(data.distanceMeters / 1000);
        const durationHours = Math.round(data.durationMs / (1000 * 60 * 60));

        const item = document.createElement('div');
        item.className = 'transport-manifest-item';
        item.style.setProperty('--item-idx', String(idx));
        item.innerHTML = `
            <div class="transport-manifest-head">
                ${getTransportSvgIcon(config.icon)}
                <span>${config.label}</span>
            </div>
            <div class="transport-value kinetic-stat-display">${distanceKm.toLocaleString()} km</div>
            <div class="transport-sublabel">${data.count.toLocaleString()} trips · ${durationHours.toLocaleString()} hrs</div>
        `;
        const valEl = item.querySelector('.transport-value');
        setKineticStatText(valEl, `${distanceKm.toLocaleString()} km`, distanceKm, (v) => `${Math.round(v).toLocaleString()} km`);
        grid.appendChild(item);
    });
}

function renderTopPlacesSection(visitStats) {
    const grid = document.getElementById('stat-top-places-grid');
    if (!grid) return;

    grid.innerHTML = '';

    const allPlaces = Object.values(visitStats)
        .sort((a, b) => b.count - a.count)
        .slice(0, 3);

    if (allPlaces.length === 0) {
        grid.innerHTML = '<p class="text-[#cbd5e1] text-center">No places found</p>';
        return;
    }

    const usePlaceDetailsApi = isGooglePlacesConfigured() && getPlaceDetailsOptIn();

    allPlaces.forEach((place, index) => {
        const card = document.createElement('div');
        card.className = 'place-gazetteer-row';
        card.style.setProperty('--item-idx', String(index));

        const hasName = place.name && place.name !== "Unknown Place";
        const initialTitle = hasName ? place.name : (usePlaceDetailsApi ? 'Loading…' : `Favorite spot #${index + 1}`);
        const googleMapsUrl = getGoogleMapsUrl(place.latLng);

        const placeDetailsHtml = usePlaceDetailsApi
            ? `<div class="place-details mt-1 text-xs text-[#cbd5e1]">Loading…</div>`
            : '';

        const countryPart = place.country ? ` · ${place.country}` : '';
        const nameContent = googleMapsUrl
            ? `<a href="${googleMapsUrl}" target="_blank" rel="noopener noreferrer" class="place-maps-link place-name hover:text-[#fdba74] transition-colors">${initialTitle.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</a>`
            : `<span class="place-name">${initialTitle.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</span>`;

        card.innerHTML = `
            ${nameContent}
            <p class="place-count-inline">${place.count.toLocaleString()} visits${countryPart}</p>
            ${placeDetailsHtml}
        `;
        if (place.latLng && typeof place.latLng === 'string') {
            const parsed = timelineUtils && typeof timelineUtils.parseLatLngString === 'function'
                ? timelineUtils.parseLatLngString(place.latLng)
                : null;
            if (parsed && Number.isFinite(parsed.lat) && Number.isFinite(parsed.lng)) {
                const triggerFocus = () => {
                    if (globe && typeof globe.focusOn === 'function') {
                        globe.focusOn(parsed.lng, parsed.lat, place.name || '');
                    }
                };
                card.addEventListener('mouseenter', triggerFocus);
                card.addEventListener('touchstart', triggerFocus, { passive: true });
            }
        }
        grid.appendChild(card);

        if (usePlaceDetailsApi && place.latLng) {
            const nameEl = card.querySelector('.place-name');
            const detailsEl = card.querySelector('.place-details');
            const mapsLinkEl = card.querySelector('.place-maps-link');
            if (detailsEl) {
                fetchPlaceDetails(place.latLng).then(function (details) {
                    if (!detailsEl.parentNode) return;
                    if (details && details.displayName && nameEl) {
                        nameEl.textContent = details.displayName;
                        nameEl.title = details.formattedAddress || details.displayName;
                    } else if (!details && nameEl && !hasName) {
                        nameEl.textContent = `Favorite spot #${index + 1}`;
                    }
                    if (details && details.googleMapsUri && mapsLinkEl) {
                        mapsLinkEl.href = details.googleMapsUri;
                    }
                    detailsEl.textContent = '';
                    if (!details) {
                        return;
                    }
                    if (details.formattedAddress) {
                        const addrSpan = document.createElement('span');
                        addrSpan.className = 'block mt-0.5';
                        addrSpan.textContent = details.formattedAddress;
                        detailsEl.appendChild(addrSpan);
                    }
                });
            }
        }
    });
}

// Helper to format lat/lng string for display
function formatLatLng(latLngStr) {
    if (!latLngStr) return 'Unknown Location';
    // Parse and format to shorter decimal places
    const parts = latLngStr.replace(/°/g, '').split(',');
    if (parts.length !== 2) return latLngStr;
    const lat = parseFloat(parts[0].trim());
    const lng = parseFloat(parts[1].trim());
    if (isNaN(lat) || isNaN(lng)) return latLngStr;
    return `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
}

// Helper to parse lat/lng string (handles "lat,lng", "geo:lat,lng", and degree symbols)
function parseLatLngForUrl(latLngStr) {
    if (!latLngStr || typeof latLngStr !== 'string') return null;
    const normalized = latLngStr.replace(/^geo:/i, '').replace(/°/g, '').trim();
    const parts = normalized.split(',');
    if (parts.length !== 2) return null;
    const lat = parseFloat(parts[0].trim());
    const lng = parseFloat(parts[1].trim());
    if (isNaN(lat) || isNaN(lng)) return null;
    return { lat, lng };
}

// Helper to build a Google Maps URL for a given lat/lng string (opens spot in Google Maps)
function getGoogleMapsUrl(latLngStr) {
    const parsed = parseLatLngForUrl(latLngStr);
    if (!parsed) return '';
    return `https://www.google.com/maps?q=${parsed.lat},${parsed.lng}`;
}

// In-flight request deduplication for Google Place details
// (Never caches Place details or photo URIs per Google Maps Platform ToS Section 3.2.3(b).)
const placeDetailsInFlight = {};
let placesApiHalted = false;

function placeDetailsRequestKey(lat, lng) {
    return `${Number(lat).toFixed(4)},${Number(lng).toFixed(4)}`;
}

/**
 * Fetch place details (name, address, Google Maps URI, photo + attributions) directly in the
 * browser via the Google Maps JavaScript API Places library (Place.searchNearby).
 * Works both on static deployments (e.g. Vercel) and in local/preview environments.
 * Halts without auto-retry on quota/permission/invalid-request errors until user retries.
 * Reference: https://developers.google.com/maps/documentation/javascript/nearby-search?utm_campaign=gmp_mcp_codeassist_v1_aistudio
 */
async function fetchPlaceDetails(latLngStr) {
    if (placesApiHalted || !isGooglePlacesConfigured()) return null;

    const parsed = parseLatLngForUrl(latLngStr);
    if (!parsed) return null;

    const key = placeDetailsRequestKey(parsed.lat, parsed.lng);
    if (placeDetailsInFlight[key]) return placeDetailsInFlight[key];

    const requestPromise = (async () => {
        try {
            const { Place, SearchNearbyRankPreference } = await ensurePlacesLibraryLoaded();
            const { places } = await Place.searchNearby({
                fields: ['id', 'displayName', 'formattedAddress', 'googleMapsURI', 'photos'],
                locationRestriction: {
                    center: { lat: parsed.lat, lng: parsed.lng },
                    radius: 50
                },
                maxResultCount: 1,
                rankPreference: SearchNearbyRankPreference.DISTANCE,
                internalUsageAttributionIds: [GMP_ATTRIBUTION_ID]
            });

            if (!Array.isArray(places) || places.length === 0) {
                return null;
            }

            const place = places[0];
            const displayName = typeof place.displayName === 'string' && place.displayName.trim()
                ? place.displayName.trim()
                : null;
            const formattedAddress = place.formattedAddress || null;
            const googleMapsUri = place.googleMapsURI || null;

            let photoUrl = null;
            let photoAttributions = [];
            if (Array.isArray(place.photos) && place.photos.length > 0) {
                const firstPhoto = place.photos[0];
                if (typeof firstPhoto.getURI === 'function') {
                    photoUrl = firstPhoto.getURI({ maxWidth: 400 });
                }
                if (Array.isArray(firstPhoto.authorAttributions)) {
                    photoAttributions = firstPhoto.authorAttributions
                        .map((attr) => ({
                            displayName: typeof attr.displayName === 'string' ? attr.displayName : '',
                            uri: typeof attr.uri === 'string' ? attr.uri : ''
                        }))
                        .filter((attr) => attr.displayName);
                }
            }

            return {
                id: place.id || null,
                displayName,
                formattedAddress,
                googleMapsUri,
                photoUrl,
                photoAttributions
            };
        } catch (err) {
            const errText = String((err && (err.code || err.status || err.message)) || err || '');
            if (/429|403|400|RESOURCE_EXHAUSTED|PERMISSION_DENIED|INVALID_ARGUMENT|REQUEST_DENIED|OVER_QUERY_LIMIT/i.test(errText)) {
                placesApiHalted = true;
            }
            logWarn('fetchPlaceDetails error', err);
            return null;
        } finally {
            delete placeDetailsInFlight[key];
        }
    })();

    placeDetailsInFlight[key] = requestPromise;
    return requestPromise;
}

function renderStatistics(stats) {
    // Update Typography Story Sections (new approach)
    const distanceKm = Math.round(stats.totalDistanceMeters / 1000);
    const uniquePlacesCount = Object.keys(stats.visits || {}).length;
    const countriesCount = stats.countries.size;
    
    // Distance story section
    const distanceEl = document.getElementById('stat-distance');
    if (distanceEl) {
        setKineticStatText(distanceEl, `${distanceKm.toLocaleString()} km`, distanceKm, (v) => `${Math.round(v).toLocaleString()} km`);
    }
    
    const distanceSubtitle = document.getElementById('stat-distance-subtitle');
    if (distanceSubtitle) {
        if (distanceKm > 40000) {
            distanceSubtitle.textContent = "That's like travelling around the Earth!";
        } else if (distanceKm > 10000) {
            distanceSubtitle.textContent = "You've covered some serious ground.";
        } else if (distanceKm > 1000) {
            distanceSubtitle.textContent = "You've been on quite the journey.";
        } else {
            distanceSubtitle.textContent = "Every kilometer counts.";
        }
    }
    
    // Places & Countries story section
    const placesCount = document.getElementById('stat-places-count');
    if (placesCount) {
        setKineticStatText(placesCount, uniquePlacesCount.toLocaleString(), uniquePlacesCount, (v) => Math.round(v).toLocaleString());
    }
    
    const countriesCountEl = document.getElementById('stat-countries-count');
    if (countriesCountEl) {
        setKineticStatText(countriesCountEl, countriesCount.toLocaleString(), countriesCount, (v) => Math.round(v).toLocaleString());
    }
    
    // Visits story section
    const visitsEl = document.getElementById('stat-visits');
    if (visitsEl) {
        setKineticStatText(visitsEl, stats.totalVisits.toLocaleString(), stats.totalVisits, (v) => Math.round(v).toLocaleString());
    }
    
    // Also keep backward compatibility with hidden grid (for any other code referencing it)
    const grid = document.getElementById('statistics-grid');
    if (grid) {
        grid.innerHTML = '';
    }
}

// ===== KINETIC TYPOGRAPHY COUNT-UP & INTERACTIVE DATA VISUALS =====
const kineticFormattersMap = new WeakMap();

/**
 * Sets synchronous textContent immediately (for unit tests & a11y) while storing
 * numeric target & formatter so scroll-into-view triggers a smooth eased kinetic count-up.
 */
function setKineticStatText(el, finalText, numericTarget, formatterFn) {
    if (!el) return;
    el.textContent = finalText;
    el.dataset.kineticFinal = finalText;
    el.dataset.kineticValue = String(Number(numericTarget) || 0);
    el.dataset.kineticPlayed = 'false';
    if (typeof formatterFn === 'function') {
        kineticFormattersMap.set(el, formatterFn);
    }
}

function playKineticCountUp(el) {
    if (!el || el.dataset.kineticPlayed === 'true') return;
    el.dataset.kineticPlayed = 'true';

    const finalText = el.dataset.kineticFinal;
    const targetVal = parseFloat(el.dataset.kineticValue || '0');
    const formatter = kineticFormattersMap.get(el);
    if (!finalText || !formatter || !isFinite(targetVal) || targetVal <= 0) {
        if (finalText) el.textContent = finalText;
        return;
    }

    if (typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        el.textContent = finalText;
        return;
    }

    const duration = 900;
    const startTime = performance.now();

    function tick(now) {
        const elapsed = now - startTime;
        const t = Math.min(1, Math.max(0, elapsed / duration));
        const eased = 1 - Math.pow(1 - t, 3);
        if (t < 1) {
            el.textContent = formatter(targetVal * eased);
            requestAnimationFrame(tick);
        } else {
            el.textContent = finalText;
        }
    }

    requestAnimationFrame(tick);
}

const kineticCycleIntervals = new WeakMap();

function bindKineticPhraseCycler(container, phrases) {
    if (!container || !Array.isArray(phrases) || phrases.length === 0) return;
    const prevTimer = kineticCycleIntervals.get(container);
    if (prevTimer) clearInterval(prevTimer);

    const visiblePhrases = phrases.slice(0, 2);
    const isMulti = visiblePhrases.length > 1;
    container.innerHTML = `
        <div class="kinetic-phrase-stack ${isMulti ? 'is-multi' : ''}">
            ${visiblePhrases.map((phrase, idx) => `
                <div class="kinetic-phrase-block" style="--phrase-idx: ${idx}">
                    <span class="kinetic-headline-phrase">${phrase.main}</span>
                    ${phrase.sub ? `<span class="kinetic-sub-phrase">${phrase.sub}</span>` : ''}
                </div>
            `).join('')}
        </div>
    `;
}

function renderDistanceInteractiveVisual(stats) {
    const container = document.getElementById('distance-interactive-visual');
    if (!container || !stats) return;

    const distanceKm = Math.round((stats.totalDistanceMeters || 0) / 1000);
    const equatorialLaps = (distanceKm / 40075).toFixed(2);
    const moonPct = ((distanceKm / 384400) * 100).toFixed(1);
    const dailyPaceKm = (distanceKm / 365).toFixed(1);
    const flightHours = Math.max(1, Math.round(distanceKm / 880)).toLocaleString();

    bindKineticPhraseCycler(container, [
        {
            main: `<span class="kinetic-headline-accent">${equatorialLaps}×</span> around the Earth`,
            sub: `Measured against Earth's 40,075 km equator`
        },
        {
            main: `<span class="kinetic-headline-accent">${moonPct}%</span> of the way to the Moon`,
            sub: `Across the 384,400 km lunar voyage`
        },
        {
            main: `<span class="kinetic-headline-accent">${dailyPaceKm} km</span> in motion every day`,
            sub: `Your average daily horizon pace`
        },
        {
            main: `<span class="kinetic-headline-accent">${flightHours} hours</span> at jetliner speed`,
            sub: `Non-stop flight equivalent across the skies`
        }
    ]);
}

function renderPlacesInteractiveVisual(stats) {
    const container = document.getElementById('places-interactive-visual');
    if (!container || !stats) return;

    const countryCounts = {};
    Array.from(stats.countries || []).forEach((c) => {
        if (c) countryCounts[c] = 0;
    });
    Object.values(stats.visits || {}).forEach((place) => {
        if (place && place.country) {
            countryCounts[place.country] = (countryCounts[place.country] || 0) + (place.count || 1);
        }
    });

    const sortedCountries = Object.entries(countryCounts)
        .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));

    if (sortedCountries.length === 0) {
        container.innerHTML = '';
        return;
    }

    const totalCountryVisits = sortedCountries.reduce((acc, [, c]) => acc + c, 0) || 1;
    const topCountry = sortedCountries[0];
    const topShare = Math.max(1, Math.round((topCountry[1] / totalCountryVisits) * 100));

    container.innerHTML = `
        <div class="kinetic-headline-phrase" id="places-territory-readout">
            <span class="kinetic-headline-accent">${topCountry[0]}</span> · ${topCountry[1].toLocaleString()} visits (${topShare}%)
        </div>
        <div class="kinetic-word-flow" role="list">
            ${sortedCountries.slice(0, 12).map(([country, count], idx) => {
                const share = Math.max(1, Math.round((count / totalCountryVisits) * 100));
                return `
                    <button type="button" class="kinetic-word-token ${idx === 0 ? 'is-active' : ''}" style="--word-idx: ${idx}" data-country="${country.replace(/"/g, '&quot;')}" data-count="${count}" data-share="${share}">
                        ${country}
                    </button>
                `;
            }).join('')}
        </div>
    `;

    const readoutEl = container.querySelector('#places-territory-readout');
    const tokens = container.querySelectorAll('.kinetic-word-token');
    tokens.forEach((token) => {
        const inspectCountry = () => {
            tokens.forEach((t) => t.classList.toggle('is-active', t === token));
            const cName = token.dataset.country || '';
            const cCount = parseInt(token.dataset.count || '0', 10);
            const cShare = token.dataset.share || '0';
            if (readoutEl) {
                readoutEl.style.animation = 'none';
                void readoutEl.offsetWidth;
                readoutEl.innerHTML = cCount > 0
                    ? `<span class="kinetic-headline-accent">${cName}</span> · ${cCount.toLocaleString()} visits (${cShare}%)`
                    : `<span class="kinetic-headline-accent">${cName}</span> · Explored territory`;
                readoutEl.style.animation = '';
            }
            if (cName && globe && typeof globe.focusOn === 'function') {
                const normTarget = window.MapPosterEngine
                    ? window.MapPosterEngine.normalizeCountryName(cName)
                    : cName.toLowerCase();
                const matchLoc = allLocations.find((loc) => {
                    if (!loc || !Number.isFinite(loc.lat) || !Number.isFinite(loc.lng) || !loc.country) return false;
                    const normLoc = window.MapPosterEngine
                        ? window.MapPosterEngine.normalizeCountryName(loc.country)
                        : loc.country.toLowerCase();
                    return normLoc === normTarget;
                });
                if (matchLoc) {
                    globe.focusOn(matchLoc.lng, matchLoc.lat);
                }
            }
        };
        token.addEventListener('click', inspectCountry);
        token.addEventListener('mouseenter', inspectCountry);
    });
}

function renderVisitsInteractiveVisual(stats, statsSegments) {
    const container = document.getElementById('visits-interactive-visual');
    if (!container || !stats) return;

    const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    const monthCounts = new Array(12).fill(0);

    if (Array.isArray(statsSegments)) {
        statsSegments.forEach((seg) => {
            if (!seg || !seg.visit || !seg.startTime) return;
            const d = new Date(seg.startTime);
            const m = d.getMonth();
            if (m >= 0 && m < 12) {
                monthCounts[m] += 1;
            }
        });
    }

    const totalBucketed = monthCounts.reduce((a, b) => a + b, 0);
    if (totalBucketed === 0 && (stats.totalVisits || 0) > 0) {
        const base = Math.max(1, Math.floor((stats.totalVisits || 12) / 12));
        for (let i = 0; i < 12; i++) {
            monthCounts[i] = Math.max(1, Math.round(base * (0.7 + 0.6 * Math.sin((i / 12) * Math.PI * 2 + 0.8))));
        }
    }

    let peakIdx = 0;
    monthCounts.forEach((val, idx) => {
        if (val > monthCounts[peakIdx]) peakIdx = idx;
    });
    const dailyCheckins = Math.max(1, ((stats.totalVisits || 0) / 365).toFixed(1));

    bindKineticPhraseCycler(container, [
        {
            main: `Peak month <span class="kinetic-headline-accent">${monthNames[peakIdx]}</span>`,
            sub: `${monthCounts[peakIdx].toLocaleString()} check-ins recorded at your busiest rhythm`
        },
        {
            main: `<span class="kinetic-headline-accent">${dailyCheckins}</span> check-ins per day`,
            sub: `Footprints stamped across your timeline`
        }
    ]);
}

function renderTimeInteractiveVisual(timeStats) {
    const container = document.getElementById('time-interactive-visual');
    if (!container || !timeStats) return;

    const movingHours = Math.round((timeStats.moving || 0) / (1000 * 60 * 60));
    const stationaryHours = Math.round((timeStats.stationary || 0) / (1000 * 60 * 60));
    const totalHours = Math.max(1, movingHours + stationaryHours);
    const movingPct = Math.max(1, Math.round((movingHours / totalHours) * 100));
    const restPct = 100 - movingPct;

    bindKineticPhraseCycler(container, [
        {
            main: `<span class="kinetic-headline-accent">${movingPct}%</span> in motion · <span class="poster-ink">${restPct}%</span> anchored`,
            sub: `${movingHours.toLocaleString()} hours moving across ${stationaryHours.toLocaleString()} hours at rest`
        },
        {
            main: `<span class="kinetic-headline-accent">${movingHours.toLocaleString()} hours</span> in active transit`,
            sub: `Every hour spent crossing roads, rails, and skies`
        }
    ]);
}

function renderRecordsInteractiveVisual(driveKm, walkKm) {
    const container = document.getElementById('records-interactive-visual');
    if (!container) return;

    const marathons = (walkKm / 42.195).toFixed(2);
    bindKineticPhraseCycler(container, [
        {
            main: `<span class="kinetic-headline-accent">${marathons}×</span> a full 42.2 km marathon`,
            sub: `Your single longest foot push compared to marathon distance`
        },
        {
            main: `<span class="kinetic-headline-accent">${driveKm.toLocaleString()} km</span> non-stop road push`,
            sub: `Your farthest continuous overland drive`
        }
    ]);
}

function renderEcoInteractiveVisual(ecoStats) {
    const container = document.getElementById('eco-interactive-visual');
    if (!container || !ecoStats) return;

    const byType = ecoStats.distanceByType || {};
    const walkKm = Math.round(byType.WALKING || 0);
    const runKm = Math.round(byType.RUNNING || 0);
    const cycleKm = Math.round(byType.CYCLING || 0);
    const totalActiveKm = walkKm + runKm + cycleKm;

    bindKineticPhraseCycler(container, [
        {
            main: `<span class="kinetic-headline-accent">${totalActiveKm.toLocaleString()} km</span> human-powered`,
            sub: `Walking ${walkKm.toLocaleString()} km · Cycling ${cycleKm.toLocaleString()} km · Running ${runKm.toLocaleString()} km`
        },
        {
            main: `Zero-emission footsteps across the Earth`,
            sub: `Every active kilometer kept carbon in the ground`
        }
    ]);
}

function renderSummaryInteractiveVisual(stats) {
    const container = document.getElementById('summary-interactive-visual');
    if (!container || !stats) return;

    const { value: lapsVal } = getTripsAroundEarth(stats);
    const nextLapNumber = Math.floor(lapsVal) + 1;
    const remainingKm = Math.max(0, Math.round((nextLapNumber - lapsVal) * EARTH_CIRCUMFERENCE_KM));

    bindKineticPhraseCycler(container, [
        {
            main: `<span class="kinetic-headline-accent">${remainingKm.toLocaleString()} km</span> to complete Lap #${nextLapNumber}`,
            sub: `One full equatorial orbit equals 40,075 km`
        }
    ]);
}

function renderLifetimeInteractiveVisual() {
    const container = document.getElementById('lifetime-interactive-visual');
    if (!container) return;

    const sortedYears = [...(mapYears || [])].sort((a, b) => a - b);
    if (sortedYears.length === 0) {
        container.innerHTML = '';
        return;
    }

    const yearRows = sortedYears.map((yr) => {
        const key = String(yr);
        let yearStats = statsCacheByYear[key] && statsCacheByYear[key].stats;
        if (!yearStats) {
            const segs = (allSegments || []).filter((s) => s.startTime && new Date(s.startTime).getFullYear() === Number(yr));
            yearStats = timelineUtils.calculateStats(segs);
        }
        const km = Math.round(((yearStats && yearStats.totalDistanceMeters) || 0) / 1000);
        return { year: key, km };
    });

    const activeRow = yearRows.find((r) => r.year === String(selectedYear || '')) || yearRows[yearRows.length - 1];

    container.innerHTML = `
        <div class="kinetic-headline-phrase" id="lifetime-year-readout">
            <span class="kinetic-headline-accent">${activeRow.year}</span> · ${activeRow.km.toLocaleString()} km travelled
        </div>
        <div class="kinetic-word-flow" role="group" aria-label="Switch timeline year">
            ${yearRows.map((r, idx) => {
                const isActive = String(selectedYear || '') === r.year;
                return `
                    <button type="button" class="kinetic-word-token ${isActive ? 'is-active' : ''}" style="--word-idx: ${idx}" data-year="${r.year}" data-km="${r.km}">
                        ${r.year}
                    </button>
                `;
            }).join('')}
        </div>
    `;

    const readoutEl = container.querySelector('#lifetime-year-readout');
    container.querySelectorAll('.kinetic-word-token').forEach((token) => {
        token.addEventListener('mouseenter', () => {
            const yr = token.dataset.year || '';
            const km = parseInt(token.dataset.km || '0', 10);
            if (readoutEl) {
                readoutEl.style.animation = 'none';
                void readoutEl.offsetWidth;
                readoutEl.innerHTML = `<span class="kinetic-headline-accent">${yr}</span> · ${km.toLocaleString()} km travelled`;
                readoutEl.style.animation = '';
            }
        });
        token.addEventListener('click', () => {
            const yr = token.dataset.year || '';
            if (yr) {
                selectTimelineYear(yr);
            }
        });
    });
}


function createStatCard(title, value, iconName) {
    const div = document.createElement('div');
    // Glass styling for stat cards
    div.className = 'glass rounded-2xl p-6 shadow-sm flex items-center transform hover:scale-105 transition-transform duration-300';
    div.innerHTML = `
        <div class="p-4 rounded-xl bg-gradient-to-br from-blue-50 to-indigo-50 text-blue-600 mr-4 shadow-inner">
            <span class="material-icons-round" style="font-size: 28px;">${iconName}</span> 
        </div>
        <div>
            <p class="text-sm font-medium text-gray-500 uppercase tracking-wide">${title}</p>
            <p class="text-3xl font-bold text-gray-900">${value}</p>
        </div>
    `;
    return div;
}

// ===== ANIMATED STAT SCENE SYSTEM =====

/**
 * Creates an SVG scene layer based on the scene type
 */
function createSceneLayer(sceneType, data = {}) {
    const layer = document.createElement('div');
    layer.className = 'stat-scene-layer';

    switch (sceneType) {
        case 'plane':
            layer.innerHTML = `
                <div class="absolute inset-0 bg-gradient-to-br from-sky-100 to-blue-200">
                    <svg class="absolute w-16 h-16 text-blue-500 animate-plane-glide" viewBox="0 0 24 24" fill="currentColor" style="top: 30%; left: 0;">
                        <path d="M21 16v-2l-8-5V3.5c0-.83-.67-1.5-1.5-1.5S10 2.67 10 3.5V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z"/>
                    </svg>
                    <div class="absolute bottom-0 left-0 right-0 h-8 bg-gradient-to-t from-blue-300/30 to-transparent"></div>
                </div>
            `;
            break;

        case 'car':
            layer.innerHTML = `
                <div class="absolute inset-0 bg-gradient-to-br from-slate-100 to-gray-200">
                    <div class="absolute bottom-4 left-0 right-0 h-1 bg-gray-400/50"></div>
                    <svg class="absolute w-12 h-12 text-blue-600 animate-car-drive" viewBox="0 0 24 24" fill="currentColor" style="bottom: 8px; left: 0;">
                        <path d="M18.92 6.01C18.72 5.42 18.16 5 17.5 5h-11c-.66 0-1.21.42-1.42 1.01L3 12v8c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-1h12v1c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-8l-2.08-5.99zM6.5 16c-.83 0-1.5-.67-1.5-1.5S5.67 13 6.5 13s1.5.67 1.5 1.5S7.33 16 6.5 16zm11 0c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zM5 11l1.5-4.5h11L19 11H5z"/>
                    </svg>
                </div>
            `;
            break;

        case 'train':
            layer.innerHTML = `
                <div class="absolute inset-0 bg-gradient-to-br from-orange-50 to-amber-100">
                    <div class="absolute bottom-4 left-0 right-0 h-1 bg-amber-400/50"></div>
                    <svg class="absolute w-12 h-12 text-amber-600 animate-train-drive" viewBox="0 0 24 24" fill="currentColor" style="bottom: 8px; left: 0;">
                        <path d="M12 2c-4 0-8 .5-8 4v9.5C4 17.43 5.57 19 7.5 19L6 20.5v.5h2.23l2-2H14l2 2h2v-.5L16.5 19c1.93 0 3.5-1.57 3.5-3.5V6c0-3.5-3.58-4-8-4zM7.5 17c-.83 0-1.5-.67-1.5-1.5S6.67 14 7.5 14s1.5.67 1.5 1.5S8.33 17 7.5 17zm3.5-6H6V8h5v3zm2 0V8h5v3h-5zm3.5 6c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5z"/>
                    </svg>
                </div>
            `;
            break;

        case 'bus':
            layer.innerHTML = `
                <div class="absolute inset-0 bg-gradient-to-br from-green-50 to-emerald-100">
                    <div class="absolute bottom-4 left-0 right-0 h-1 bg-emerald-400/50"></div>
                    <svg class="absolute w-12 h-12 text-emerald-600 animate-car-drive" viewBox="0 0 24 24" fill="currentColor" style="bottom: 8px; left: 0;">
                        <path d="M4 16c0 .88.39 1.67 1 2.22V20c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-1h8v1c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-1.78c.61-.55 1-1.34 1-2.22V6c0-3.5-3.58-4-8-4s-8 .5-8 4v10zm3.5 1c-.83 0-1.5-.67-1.5-1.5S6.67 14 7.5 14s1.5.67 1.5 1.5S8.33 17 7.5 17zm9 0c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zm1.5-6H6V6h12v5z"/>
                    </svg>
                </div>
            `;
            break;

        case 'walking':
            layer.innerHTML = `
                <div class="absolute inset-0 bg-gradient-to-br from-green-50 to-teal-100">
                    <div class="absolute bottom-2 left-0 right-0 h-2 bg-gradient-to-r from-green-200/50 via-green-300/50 to-green-200/50 rounded-full"></div>
                    <svg class="absolute w-10 h-10 text-teal-600 animate-walk-cycle" viewBox="0 0 24 24" fill="currentColor" style="bottom: 12px; left: 0;">
                        <path d="M13.5 5.5c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zM9.8 8.9L7 23h2.1l1.8-8 2.1 2v6h2v-7.5l-2.1-2 .6-3C14.8 12 16.8 13 19 13v-2c-1.9 0-3.5-1-4.3-2.4l-1-1.6c-.4-.6-1-1-1.7-1-.3 0-.5.1-.8.1L6 8.3V13h2V9.6l1.8-.7"/>
                    </svg>
                    <!-- Dust particles -->
                    <div class="absolute bottom-3 left-1/4 w-1 h-1 bg-teal-300 rounded-full opacity-50 animate-ping"></div>
                    <div class="absolute bottom-3 left-1/2 w-1 h-1 bg-teal-300 rounded-full opacity-50 animate-ping animation-delay-300"></div>
                </div>
            `;
            break;

        case 'cycling':
            layer.innerHTML = `
                <div class="absolute inset-0 bg-gradient-to-br from-lime-50 to-green-100">
                    <div class="absolute bottom-4 left-0 right-0 h-1 bg-green-400/50"></div>
                    <svg class="absolute w-12 h-12 text-green-600 animate-bike-ride" viewBox="0 0 24 24" fill="currentColor" style="bottom: 8px; left: 0;">
                        <path d="M15.5 5.5c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zM5 12c-2.8 0-5 2.2-5 5s2.2 5 5 5 5-2.2 5-5-2.2-5-5-5zm0 8.5c-1.9 0-3.5-1.6-3.5-3.5s1.6-3.5 3.5-3.5 3.5 1.6 3.5 3.5-1.6 3.5-3.5 3.5zm5.8-10l2.4-2.4.8.8c1.3 1.3 3 2.1 5.1 2.1V9c-1.5 0-2.7-.6-3.6-1.5l-1.9-1.9c-.5-.4-1-.6-1.6-.6s-1.1.2-1.4.6L7.8 8.4c-.4.4-.6.9-.6 1.4 0 .6.2 1.1.6 1.4L11 14v5h2v-6.2l-2.2-2.3zM19 12c-2.8 0-5 2.2-5 5s2.2 5 5 5 5-2.2 5-5-2.2-5-5-5zm0 8.5c-1.9 0-3.5-1.6-3.5-3.5s1.6-3.5 3.5-3.5 3.5 1.6 3.5 3.5-1.6 3.5-3.5 3.5z"/>
                    </svg>
                </div>
            `;
            break;

        case 'motorcycle':
            layer.innerHTML = `
                <div class="absolute inset-0 bg-gradient-to-br from-red-50 to-orange-100">
                    <div class="absolute bottom-4 left-0 right-0 h-1 bg-orange-400/50"></div>
                    <svg class="absolute w-12 h-12 text-orange-600 animate-car-drive" viewBox="0 0 24 24" fill="currentColor" style="bottom: 8px; left: 0;">
                        <path d="M19.44 9.03L15.41 5H11v2h3.59l2 2H5c-2.8 0-5 2.2-5 5s2.2 5 5 5c2.46 0 4.45-1.69 4.9-4h1.65l2.77-2.77c-.21.54-.32 1.14-.32 1.77 0 2.8 2.2 5 5 5s5-2.2 5-5c0-2.65-1.97-4.77-4.56-4.97zM7.82 15C7.4 16.15 6.28 17 5 17c-1.63 0-3-1.37-3-3s1.37-3 3-3c1.28 0 2.4.85 2.82 2H5v2h2.82zM19 17c-1.66 0-3-1.34-3-3s1.34-3 3-3 3 1.34 3 3-1.34 3-3 3z"/>
                    </svg>
                </div>
            `;
            break;

        case 'city':
            const buildingCount = Math.min(Math.max(data.count || 3, 3), 8);
            let buildings = '';
            for (let i = 0; i < buildingCount; i++) {
                const height = 30 + Math.random() * 40;
                const width = 12 + Math.random() * 8;
                const left = (i * (100 / buildingCount)) + Math.random() * 5;
                const delay = i * 100;
                const windows = Math.floor(height / 12);
                let windowsHtml = '';
                for (let w = 0; w < windows; w++) {
                    windowsHtml += `<div class="w-1 h-1 bg-yellow-300 rounded-sm animate-window-twinkle" style="animation-delay: ${w * 300 + delay}ms"></div>`;
                }
                buildings += `
                    <div class="absolute bottom-0 bg-gradient-to-t from-slate-600 to-slate-500 rounded-t-sm animate-city-breathe flex flex-col items-center justify-end gap-1 pb-1" 
                         style="height: ${height}%; width: ${width}%; left: ${left}%; animation-delay: ${delay}ms;">
                        ${windowsHtml}
                    </div>
                `;
            }
            layer.innerHTML = `
                <div class="absolute inset-0 bg-gradient-to-b from-indigo-100 via-purple-50 to-slate-200">
                    ${buildings}
                    <div class="absolute bottom-0 left-0 right-0 h-2 bg-slate-400"></div>
                </div>
            `;
            break;

        case 'places':
            layer.innerHTML = `
                <div class="absolute inset-0 bg-gradient-to-br from-rose-50 to-pink-100">
                    <svg class="absolute w-8 h-8 text-rose-500 animate-pin-drop" viewBox="0 0 24 24" fill="currentColor" style="top: 20%; left: 25%;">
                        <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/>
                    </svg>
                    <svg class="absolute w-6 h-6 text-rose-400 animate-pin-drop animation-delay-200" viewBox="0 0 24 24" fill="currentColor" style="top: 35%; left: 60%;">
                        <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/>
                    </svg>
                    <svg class="absolute w-5 h-5 text-rose-300 animate-pin-drop animation-delay-500" viewBox="0 0 24 24" fill="currentColor" style="top: 50%; left: 40%;">
                        <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/>
                    </svg>
                </div>
            `;
            break;

        case 'globe':
            layer.innerHTML = `
                <div class="absolute inset-0 bg-gradient-to-br from-blue-100 to-indigo-200">
                    <div class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-20 h-20 rounded-full bg-gradient-to-br from-blue-400 to-indigo-500 animate-orbital-float shadow-lg">
                        <div class="absolute inset-2 rounded-full border-2 border-blue-200/50"></div>
                        <div class="absolute top-1/2 left-0 right-0 h-0.5 bg-blue-200/50 -translate-y-1/2"></div>
                    </div>
                </div>
            `;
            break;

        case 'trees':
            const treeCount = Math.min(Math.max(data.count || 3, 2), 6);
            let trees = '';
            for (let i = 0; i < treeCount; i++) {
                const height = 40 + Math.random() * 30;
                const left = 10 + (i * (80 / treeCount)) + Math.random() * 5;
                const delay = i * 200;
                trees += `
                    <div class="absolute bottom-2" style="left: ${left}%; animation-delay: ${delay}ms;">
                        <div class="animate-tree-grow" style="animation-delay: ${delay}ms;">
                            <svg class="w-8 h-12 text-green-600 animate-tree-sway" style="animation-delay: ${delay + 500}ms;" viewBox="0 0 24 24" fill="currentColor">
                                <path d="M12 2L4 12h3v8h2v-8h2l-3-4h2l-3-4h2l-3-4zm-1 14h2v6h-2v-6z"/>
                            </svg>
                        </div>
                    </div>
                `;
            }
            layer.innerHTML = `
                <div class="absolute inset-0 bg-gradient-to-b from-sky-100 to-green-100">
                    ${trees}
                    <div class="absolute bottom-0 left-0 right-0 h-3 bg-gradient-to-t from-amber-700 to-amber-600 rounded-t"></div>
                </div>
            `;
            break;

        case 'eco-footprint':
            layer.innerHTML = `
                <div class="absolute inset-0 bg-gradient-to-br from-gray-100 to-slate-200">
                    <div class="absolute bottom-4 left-1/2 -translate-x-1/2">
                        <svg class="w-16 h-16 text-slate-400 animate-character-breathe" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M12 3c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm-2 18h4v-6h3l-3-9H9l-3 9h3v6z"/>
                        </svg>
                    </div>
                    <!-- CO2 cloud -->
                    <div class="absolute top-4 right-4 w-8 h-5 bg-gray-400/50 rounded-full animate-smoke-puff"></div>
                    <div class="absolute top-6 right-8 w-6 h-4 bg-gray-400/40 rounded-full animate-smoke-puff animation-delay-500"></div>
                </div>
            `;
            break;

        case 'factory':
            layer.innerHTML = `
                <div class="absolute inset-0 bg-gradient-to-br from-orange-50 to-red-100">
                    <div class="absolute bottom-0 left-1/4 w-12 h-16 bg-gradient-to-t from-gray-600 to-gray-500 rounded-t">
                        <div class="absolute -top-2 left-1/2 -translate-x-1/2 w-4 h-6 bg-gray-700 rounded-t"></div>
                    </div>
                    <!-- Smoke -->
                    <div class="absolute top-4 left-1/3 w-4 h-4 bg-gray-400 rounded-full animate-smoke-puff"></div>
                    <div class="absolute top-6 left-1/3 w-3 h-3 bg-gray-300 rounded-full animate-smoke-puff animation-delay-300"></div>
                    <div class="absolute top-8 left-1/4 w-5 h-5 bg-gray-400 rounded-full animate-smoke-puff animation-delay-700"></div>
                </div>
            `;
            break;

        case 'stationary':
            layer.innerHTML = `
                <div class="absolute inset-0 bg-gradient-to-br from-blue-50 to-indigo-100">
                    <div class="absolute bottom-4 left-1/2 -translate-x-1/2">
                        <!-- Person sitting on bench -->
                        <div class="relative animate-character-breathe">
                            <svg class="w-12 h-12 text-indigo-500" viewBox="0 0 24 24" fill="currentColor">
                                <path d="M12 2c1.1 0 2 .9 2 2s-.9 2-2 2-2-.9-2-2 .9-2 2-2zm9 7h-6v13h-2v-6h-2v6H9V9H3V7h18v2z"/>
                            </svg>
                        </div>
                        <!-- Bench -->
                        <div class="absolute -bottom-1 left-1/2 -translate-x-1/2 w-14 h-1.5 bg-amber-700 rounded"></div>
                    </div>
                </div>
            `;
            break;

        case 'moving':
            layer.innerHTML = `
                <div class="absolute inset-0 bg-gradient-to-br from-green-50 to-emerald-100">
                    <div class="absolute bottom-2 left-0 right-0 h-1 bg-emerald-300/50 rounded-full"></div>
                    <svg class="absolute w-10 h-10 text-emerald-600 animate-walk-cycle" viewBox="0 0 24 24" fill="currentColor" style="bottom: 8px; left: 0;">
                        <path d="M13.5 5.5c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zM9.8 8.9L7 23h2.1l1.8-8 2.1 2v6h2v-7.5l-2.1-2 .6-3C14.8 12 16.8 13 19 13v-2c-1.9 0-3.5-1-4.3-2.4l-1-1.6c-.4-.6-1-1-1.7-1-.3 0-.5.1-.8.1L6 8.3V13h2V9.6l1.8-.7"/>
                    </svg>
                </div>
            `;
            break;

        case 'distance':
            layer.innerHTML = `
                <div class="absolute inset-0 bg-gradient-to-br from-blue-100 to-cyan-100">
                    <svg class="absolute inset-0 w-full h-full" viewBox="0 0 100 60" preserveAspectRatio="none">
                        <path d="M0,50 Q25,30 50,40 T100,35" stroke="#60a5fa" stroke-width="2" fill="none" stroke-dasharray="4 2" class="animate-road-dash"/>
                    </svg>
                    <svg class="absolute w-8 h-8 text-blue-600 animate-plane-glide" viewBox="0 0 24 24" fill="currentColor" style="top: 20%; left: 0;">
                        <path d="M21 16v-2l-8-5V3.5c0-.83-.67-1.5-1.5-1.5S10 2.67 10 3.5V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z"/>
                    </svg>
                </div>
            `;
            break;

        default:
            layer.innerHTML = `
                <div class="absolute inset-0 bg-gradient-to-br from-gray-100 to-slate-200"></div>
            `;
    }

    return layer;
}

/**
 * Creates an animated stat scene container with background animation and content overlay
 */
function createAnimatedStatScene({ title, value, subtitle, sceneType, data = {} }) {
    const container = document.createElement('div');
    container.className = 'stat-scene opacity-0 scroll-trigger transform hover:scale-[1.02] transition-transform duration-300 shadow-lg';

    // Create the animated background layer
    const sceneLayer = createSceneLayer(sceneType, data);
    container.appendChild(sceneLayer);

    // Create the content overlay
    const content = document.createElement('div');
    content.className = 'stat-scene-content bg-gradient-to-t from-black/40 via-black/20 to-transparent';
    content.innerHTML = `
        <p class="text-xs font-semibold text-white/80 uppercase tracking-wider drop-shadow-sm">${title}</p>
        <p class="text-2xl font-bold text-white drop-shadow-md">${value}</p>
        ${subtitle ? `<p class="text-xs text-white/70 drop-shadow-sm">${subtitle}</p>` : ''}
    `;
    container.appendChild(content);

    return container;
}

/**
 * Creates an animated transport mode card for travel trends
 */
function createTransportSceneCard(type, distanceKm, durationHours) {
    let sceneType = 'car';
    let label = type;

    switch (type) {
        case 'IN_PASSENGER_VEHICLE': sceneType = 'car'; label = 'Car'; break;
        case 'WALKING': sceneType = 'walking'; label = 'Walking'; break;
        case 'IN_TRAIN': sceneType = 'train'; label = 'Train'; break;
        case 'IN_BUS': sceneType = 'bus'; label = 'Bus'; break;
        case 'FLYING': sceneType = 'plane'; label = 'Flying'; break;
        case 'CYCLING': sceneType = 'cycling'; label = 'Cycling'; break;
        case 'MOTORCYCLING': sceneType = 'motorcycle'; label = 'Motorbike'; break;
        default: sceneType = 'car'; label = type.replace('IN_', '').replace(/_/g, ' ');
    }

    return createAnimatedStatScene({
        title: label,
        value: `${distanceKm.toLocaleString()} km`,
        subtitle: `${durationHours} hrs`,
        sceneType: sceneType,
        data: { distanceKm, durationHours }
    });
}

/**
 * Creates an animated time distribution scene with sitting vs walking figures
 */
function createTimeDistributionScene(movingPct, stationaryPct, movingHours, stationaryHours) {
    const container = document.createElement('div');
    container.className = 'space-y-4';

    // Stationary scene
    const stationaryScene = document.createElement('div');
    stationaryScene.className = 'relative overflow-hidden rounded-xl h-24 opacity-0 scroll-trigger';
    const stationaryOpacity = 0.5 + (stationaryPct / 200);
    stationaryScene.innerHTML = `
        <div class="absolute inset-0 bg-gradient-to-br from-blue-50 to-indigo-100">
            <div class="absolute bottom-2 left-6">
                <div class="relative animate-character-breathe" style="opacity: ${stationaryOpacity}">
                    <svg class="w-10 h-10 text-indigo-500" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M12 2c1.1 0 2 .9 2 2s-.9 2-2 2-2-.9-2-2 .9-2 2-2zm9 7h-6v13h-2v-6h-2v6H9V9H3V7h18v2z"/>
                    </svg>
                </div>
                <div class="absolute -bottom-0.5 left-1/2 -translate-x-1/2 w-12 h-1 bg-amber-700 rounded"></div>
            </div>
        </div>
        <div class="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent"></div>
        <div class="absolute bottom-0 left-0 right-0 p-3 flex items-center justify-between">
            <span class="text-white font-medium text-sm drop-shadow">Stationary</span>
            <div class="text-right">
                <span class="text-white font-bold text-lg drop-shadow">${stationaryPct}%</span>
                <span class="text-white/70 text-xs block drop-shadow">${Math.round(stationaryHours)} hrs</span>
            </div>
        </div>
        <div class="absolute top-0 left-0 right-0 h-1 bg-white/20">
            <div class="h-full bg-indigo-400 transition-all duration-1000" style="width: ${stationaryPct}%"></div>
        </div>
    `;
    container.appendChild(stationaryScene);

    // Moving scene
    const movingScene = document.createElement('div');
    movingScene.className = 'relative overflow-hidden rounded-xl h-24 opacity-0 scroll-trigger';
    // Add a slight delay via data attribute or just let the observer stagger naturally if they are separate
    // Or we can add a specific class for delay if needed, but let's stick to simple first.
    // To maintain the staggered feel, we can add a data-delay attribute if we want to get fancy with the observer,
    // but the original had animation-delay-200 class. We can keep that class, but it applies to the animation which is now triggered by the class addition.
    // So if we add the animation class later, the delay will still apply.
    movingScene.classList.add('animation-delay-200');

    const movingOpacity = 0.5 + (movingPct / 200);
    movingScene.innerHTML = `
        <div class="absolute inset-0 bg-gradient-to-br from-green-50 to-emerald-100">
            <div class="absolute bottom-1 left-0 right-0 h-1 bg-emerald-300/50 rounded-full"></div>
            <svg class="absolute w-8 h-8 text-emerald-600 animate-walk-cycle" viewBox="0 0 24 24" fill="currentColor" style="bottom: 8px; left: 0; opacity: ${movingOpacity}">
                <path d="M13.5 5.5c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zM9.8 8.9L7 23h2.1l1.8-8 2.1 2v6h2v-7.5l-2.1-2 .6-3C14.8 12 16.8 13 19 13v-2c-1.9 0-3.5-1-4.3-2.4l-1-1.6c-.4-.6-1-1-1.7-1-.3 0-.5.1-.8.1L6 8.3V13h2V9.6l1.8-.7"/>
            </svg>
        </div>
        <div class="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent"></div>
        <div class="absolute bottom-0 left-0 right-0 p-3 flex items-center justify-between">
            <span class="text-white font-medium text-sm drop-shadow">On the Move</span>
            <div class="text-right">
                <span class="text-white font-bold text-lg drop-shadow">${movingPct}%</span>
                <span class="text-white/70 text-xs block drop-shadow">${Math.round(movingHours)} hrs</span>
            </div>
        </div>
        <div class="absolute top-0 left-0 right-0 h-1 bg-white/20">
            <div class="h-full bg-emerald-400 transition-all duration-1000" style="width: ${movingPct}%"></div>
        </div>
    `;
    container.appendChild(movingScene);

    return container;
}

/**
 * Creates an animated record breaker scene
 */
function createRecordBreakerScene(type, value, unit) {
    const container = document.createElement('div');
    container.className = 'relative overflow-hidden rounded-xl h-20 opacity-0 scroll-trigger transform hover:scale-[1.02] transition-transform duration-300';

    const isWalk = type === 'walk';
    const bgGradient = isWalk ? 'from-green-50 to-teal-100' : 'from-slate-100 to-blue-100';
    const iconColor = isWalk ? 'text-teal-600' : 'text-blue-600';
    const animClass = isWalk ? 'animate-walk-cycle' : 'animate-car-drive';
    const barColor = isWalk ? 'bg-teal-400' : 'bg-blue-400';

    const icon = isWalk
        ? `<path d="M13.5 5.5c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zM9.8 8.9L7 23h2.1l1.8-8 2.1 2v6h2v-7.5l-2.1-2 .6-3C14.8 12 16.8 13 19 13v-2c-1.9 0-3.5-1-4.3-2.4l-1-1.6c-.4-.6-1-1-1.7-1-.3 0-.5.1-.8.1L6 8.3V13h2V9.6l1.8-.7"/>`
        : `<path d="M18.92 6.01C18.72 5.42 18.16 5 17.5 5h-11c-.66 0-1.21.42-1.42 1.01L3 12v8c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-1h12v1c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-8l-2.08-5.99zM6.5 16c-.83 0-1.5-.67-1.5-1.5S5.67 13 6.5 13s1.5.67 1.5 1.5S7.33 16 6.5 16zm11 0c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zM5 11l1.5-4.5h11L19 11H5z"/>`;

    container.innerHTML = `
        <div class="absolute inset-0 bg-gradient-to-br ${bgGradient}">
            <div class="absolute bottom-2 left-0 right-0 h-0.5 bg-gray-400/30"></div>
            <svg class="absolute w-8 h-8 ${iconColor} ${animClass}" viewBox="0 0 24 24" fill="currentColor" style="bottom: 6px; left: 0;">
                ${icon}
            </svg>
        </div>
        <div class="absolute inset-0 bg-gradient-to-t from-black/25 to-transparent"></div>
        <div class="absolute bottom-0 left-0 right-0 p-3 flex items-center justify-between">
            <span class="text-white font-medium text-sm drop-shadow">${isWalk ? 'Longest Walk' : 'Longest Drive'}</span>
            <span class="text-white font-bold text-lg drop-shadow">${value} ${unit}</span>
        </div>
        <div class="absolute top-0 left-0 right-0 h-1 ${barColor}"></div>
    `;

    return container;
}

// Share Card Functionality
function showShareToast(message, tone = 'info') {
    const toast = document.createElement('div');
    toast.textContent = message;
    toast.style.cssText = `
        position: fixed;
        bottom: 24px;
        left: 50%;
        transform: translateX(-50%);
        background: ${tone === 'error' ? '#fee2e2' : tone === 'success' ? '#dcfce7' : '#f3f4f6'};
        color: ${tone === 'error' ? '#991b1b' : tone === 'success' ? '#166534' : '#111827'};
        padding: 10px 14px;
        border-radius: 10px;
        box-shadow: 0 10px 20px rgba(0,0,0,0.15);
        font-size: 12px;
        z-index: 9999;
        opacity: 1;
        transition: opacity 0.3s ease, transform 0.3s ease;
    `;
    document.body.appendChild(toast);
    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateX(-50%) translateY(10px)';
    }, 2500);
    setTimeout(() => toast.remove(), 3000);
}

function triggerDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.download = filename;
    link.href = url;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const SHARE_CARD_TEMPLATES = [
    { id: 'overview', label: 'Overview', caption: 'Full world summary with globe & headline stats' },
    { id: 'map_poster', label: 'Map Poster', caption: 'MapToPoster themed world map poster' },
    { id: 'distance', label: 'Distance', caption: 'Total distance, Earth orbits & time on the move' },
    { id: 'countries', label: 'Countries', caption: 'Countries explored, unique places & check-ins' },
    { id: 'transport', label: 'Transport', caption: 'Breakdown of how you moved by air, road & rail' },
    { id: 'records', label: 'Top Spots', caption: 'Your favorite places & longest distance records' },
    { id: 'eco', label: 'Eco Impact', caption: 'Carbon saved & active human-powered travel' }
];

const STORY_SHARE_CARDS = {
    distance:   { id: 'distance',   sectionId: 'story-distance',           label: 'Distance',           kicker: 'Distance Traveled' },
    places:     { id: 'places',     sectionId: 'story-places',             label: 'Places & Countries', kicker: 'World Footprint' },
    visits:     { id: 'visits',     sectionId: 'story-visits',             label: 'Arrivals & Visits',  kicker: 'Stamped Check-Ins' },
    time:       { id: 'time',       sectionId: 'story-time',               label: 'Time Spent',         kicker: 'Hours in Motion' },
    transport:  { id: 'transport',  sectionId: 'story-transport',          label: 'How You Moved',      kicker: 'Land, Sea & Sky' },
    top_places: { id: 'top_places', sectionId: 'story-top-places',         label: 'Favorite Anchors',   kicker: 'Most Returned Spots' },
    records:    { id: 'records',    sectionId: 'story-records',            label: 'Personal Records',   kicker: 'Endurance Milestones' },
    eco:        { id: 'eco',        sectionId: 'story-eco',                label: 'Eco Impact',         kicker: 'Active Travel Impact' },
    summary:    { id: 'summary',    sectionId: 'travel-summary-card',      label: 'Around the Earth',   kicker: 'Orbital Summary' },
    lifetime:         { id: 'lifetime',         sectionId: 'all-time-foreground-text', label: 'Lifetime Archive',   kicker: 'All-Time Record', forceOverall: true },
    trips:            { id: 'trips',            sectionId: 'story-trips',              label: 'Trips',              kicker: 'Trips Through the Years' },
    countries_card:   { id: 'countries_card',   sectionId: 'story-countries-card',     label: 'Countries Visited',  kicker: 'Flag Collection', isCollectionCard: true },
    states_card:      { id: 'states_card',      sectionId: 'story-states-card',        label: 'States & Regions',   kicker: 'Country Footprint', isCollectionCard: true },
    digital_passport: { id: 'digital_passport', sectionId: 'story-passport-card',      label: 'Digital Passport',   kicker: 'Official Visa Stamps', forceOverall: true, isCollectionCard: true }
};

const SHARE_VERSIONS = [
    { id: 'live_card',   label: 'Website Card', caption: '' },
    { id: 'card_view',   label: 'Card View',    caption: '' },
    { id: 'poster_view', label: 'Map Poster',   caption: '' }
];

const TRIP_SHARE_VERSIONS = [
    { id: 'trip_replay', label: 'Trip Replay', caption: 'Animated route replay', isAnimatedReplay: true }
];

const COLLECTION_SHARE_VERSIONS = [
    { id: 'collection_card', label: 'Collectible Card', caption: '' }
];

const LEGACY_TEMPLATE_TO_STORY_CARD = {
    overview: 'summary',
    map_poster: 'lifetime',
    distance: 'distance',
    countries: 'places',
    transport: 'transport',
    records: 'records',
    eco: 'eco',
    trips: 'trips',
    countries_card: 'countries_card',
    states_card: 'states_card',
    digital_passport: 'digital_passport'
};

let sharePreviewState = {
    mode: 'year',
    activeCardId: 'distance',
    activeSectionEl: null,
    selectedVersionId: 'live_card',
    selectedTripId: null, // null = All Trips summary, or a specific trip.id
    selectedCountryKey: null, // ISO2 or country name for states_card
    openedFromWorldMap: false,
    replayRafId: null,
    cards: {},
    blob: null,
    url: null,
    filename: '',
    requestId: 0
};

function getSelectedShareTrip() {
    if (sharePreviewState.activeCardId !== 'trips' || !sharePreviewState.selectedTripId) return null;
    if (window.TripExplorer && typeof window.TripExplorer.getTripById === 'function') {
        return window.TripExplorer.getTripById(sharePreviewState.selectedTripId);
    }
    return (allTrips || []).find((t) => t.id === sharePreviewState.selectedTripId) || null;
}

function getActiveShareVersions() {
    const spec = STORY_SHARE_CARDS[sharePreviewState.activeCardId];
    if (spec && spec.isCollectionCard) return COLLECTION_SHARE_VERSIONS;
    return getSelectedShareTrip() ? TRIP_SHARE_VERSIONS : SHARE_VERSIONS;
}

function stopShareTripReplayLoop() {
    if (sharePreviewState.replayRafId) {
        cancelAnimationFrame(sharePreviewState.replayRafId);
        sharePreviewState.replayRafId = null;
    }
}

function renderShareTripSelector() {
    const container = document.getElementById('share-trip-selector');
    if (!container) return;

    // Country selector strip for the per-country States & Regions shareable card
    if (sharePreviewState.activeCardId === 'states_card' && window.RecapCollections) {
        const countries = window.RecapCollections.getCountriesForMode(sharePreviewState.mode);
        if (!countries || !countries.length) {
            container.classList.add('hidden');
            container.innerHTML = '';
            return;
        }
        const currentKey = sharePreviewState.selectedCountryKey
            || window.RecapCollections.getSelectedStateCountryKey()
            || (countries[0].code || countries[0].name);
        sharePreviewState.selectedCountryKey = currentKey;

        container.classList.remove('hidden');
        container.innerHTML = '';

        countries.forEach((country) => {
            const key = country.code || country.name;
            const isActive = key === currentKey;
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = `share-trip-chip${isActive ? ' is-active' : ''}`;
            btn.setAttribute('role', 'tab');
            btn.setAttribute('aria-selected', String(isActive));
            btn.textContent = `${country.flag || '🌍'} ${country.name} (${country.stateCount})`;
            btn.title = `${country.name} — ${country.stateCount} states/regions`;
            btn.addEventListener('click', () => {
                if (sharePreviewState.selectedCountryKey === key) return;
                sharePreviewState.selectedCountryKey = key;
                window.RecapCollections.setSelectedStateCountryKey(key);
                renderShareTripSelector();
                generateSharePreview(sharePreviewState.mode, { softUpdate: false });
            });
            container.appendChild(btn);
        });

        const activeBtn = container.querySelector('.share-trip-chip.is-active');
        if (activeBtn && typeof activeBtn.scrollIntoView === 'function') {
            activeBtn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
        }
        return;
    }

    const trips = (window.TripExplorer && typeof window.TripExplorer.getTripsForYear === 'function')
        ? window.TripExplorer.getTripsForYear(sharePreviewState.mode === 'year' ? selectedYear : null)
        : (allTrips || []);

    if (sharePreviewState.activeCardId !== 'trips' || !trips.length) {
        container.classList.add('hidden');
        container.innerHTML = '';
        return;
    }

    // Ensure a specifically selected trip from another year is still shown in the chips
    const selectedTrip = getSelectedShareTrip();
    const list = selectedTrip && !trips.some((t) => t.id === selectedTrip.id)
        ? [selectedTrip, ...trips]
        : trips;

    container.classList.remove('hidden');
    container.innerHTML = '';

    const makeChip = (label, tripId, isActive) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `share-trip-chip${isActive ? ' is-active' : ''}`;
        btn.setAttribute('role', 'tab');
        btn.setAttribute('aria-selected', String(isActive));
        btn.textContent = label;
        btn.title = label;
        btn.addEventListener('click', () => {
            if (sharePreviewState.selectedTripId === tripId) return;
            sharePreviewState.selectedTripId = tripId;
            sharePreviewState.selectedVersionId = tripId ? 'trip_replay' : 'live_card';
            renderShareTripSelector();
            generateSharePreview(sharePreviewState.mode, { softUpdate: false });
        });
        return btn;
    };

    container.appendChild(makeChip('All Trips', null, !sharePreviewState.selectedTripId));
    list.forEach((trip) => {
        const emoji = window.TripExplorer && typeof window.TripExplorer.getTripModeEmojis === 'function'
            ? window.TripExplorer.getTripModeEmojis(trip, 1)[0]
            : '🧭';
        const isActive = sharePreviewState.selectedTripId === trip.id;
        container.appendChild(makeChip(`${emoji} ${trip.title}`, trip.id, isActive));
    });

    const activeBtn = container.querySelector('.share-trip-chip.is-active');
    if (activeBtn && typeof activeBtn.scrollIntoView === 'function') {
        activeBtn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
}

function getActiveStoryCardSpec() {
    const vh = Math.max(1, window.innerHeight || 800);
    const viewportCenter = vh * 0.5;
    let bestSpec = STORY_SHARE_CARDS.distance;
    let bestEl = document.getElementById(bestSpec.sectionId);
    let bestDist = Infinity;

    Object.values(STORY_SHARE_CARDS).forEach((spec) => {
        const el = document.getElementById(spec.sectionId);
        if (!el || el.classList.contains('hidden')) return;
        const rect = el.getBoundingClientRect();
        if (rect.height < 20) return;
        const center = rect.top + rect.height * 0.5;
        const dist = Math.abs(center - viewportCenter);
        if (dist < bestDist) {
            bestDist = dist;
            bestSpec = spec;
            bestEl = el;
        }
    });

    return { spec: bestSpec, el: bestEl };
}

function clearSharePreviewBlob() {
    stopShareTripReplayLoop();
    Object.values(sharePreviewState.cards || {}).forEach((entry) => {
        if (entry && entry.url) {
            URL.revokeObjectURL(entry.url);
        }
    });
    sharePreviewState.cards = {};
    sharePreviewState.blob = null;
    sharePreviewState.url = null;
    sharePreviewState.filename = '';
}

function getSelectedShareCard() {
    return (sharePreviewState.cards && sharePreviewState.cards[sharePreviewState.selectedVersionId]) || null;
}

function syncSelectedShareVersion(versionId, shouldScrollCarousel = false) {
    const versions = getActiveShareVersions();
    const validVersion = versions.find((v) => v.id === versionId) || versions[0];
    sharePreviewState.selectedVersionId = validVersion.id;

    const entry = sharePreviewState.cards[validVersion.id] || null;
    sharePreviewState.blob = entry ? entry.blob : null;
    sharePreviewState.url = entry ? entry.url : null;
    sharePreviewState.filename = entry ? entry.filename : '';

    const captionEl = document.getElementById('share-selected-caption');
    if (captionEl) {
        captionEl.textContent = validVersion.caption;
    }

    document.querySelectorAll('#share-version-tabs .share-version-tab').forEach((btn) => {
        const isActive = btn.dataset.versionId === validVersion.id;
        btn.classList.toggle('is-active', isActive);
        btn.setAttribute('aria-selected', String(isActive));
    });

    const hasMultiple = versions.length > 1;
    const dotsWrap = document.getElementById('share-swipe-dots');
    if (dotsWrap) {
        dotsWrap.classList.toggle('hidden', !hasMultiple);
    }

    // Keep the swipe dots synchronized with active versions
    const dots = document.querySelectorAll('#share-swipe-dots .share-swipe-dot');
    dots.forEach((dot, i) => {
        const ver = versions[i];
        if (ver) {
            dot.dataset.dotVersion = ver.id;
            dot.classList.remove('hidden');
            dot.classList.toggle('is-active', ver.id === validVersion.id);
        } else {
            dot.classList.add('hidden');
        }
    });

    const slides = document.querySelectorAll('#share-carousel .share-slide');
    slides.forEach((slide) => {
        const isSelected = slide.dataset.versionId === validVersion.id;
        slide.classList.toggle('is-selected', isSelected);
        slide.setAttribute('aria-pressed', String(isSelected));
        if (isSelected && shouldScrollCarousel && typeof slide.scrollIntoView === 'function') {
            slide.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
        }
    });

    const idx = versions.findIndex((v) => v.id === validVersion.id);
    const prevBtn = document.getElementById('share-carousel-prev');
    const nextBtn = document.getElementById('share-carousel-next');
    if (prevBtn) {
        prevBtn.disabled = !hasMultiple || idx <= 0;
        prevBtn.classList.toggle('sm:flex', hasMultiple);
    }
    if (nextBtn) {
        nextBtn.disabled = !hasMultiple || idx >= versions.length - 1;
        nextBtn.classList.toggle('sm:flex', hasMultiple);
    }

    // Update Download button label for animated Trip Replay vs static PNG
    const downloadBtn = document.getElementById('share-action-download');
    if (downloadBtn) {
        const dlLabel = downloadBtn.querySelector('span:last-child');
        if (dlLabel) {
            const isReplay = validVersion.id === 'trip_replay' && typeof MediaRecorder !== 'undefined';
            dlLabel.textContent = isReplay ? 'Save Replay' : 'Save PNG';
        }
    }

    if (entry) {
        setSharePreviewUiState('ready');
    }
}

function updateShareDialogHeading() {
    const spec = STORY_SHARE_CARDS[sharePreviewState.activeCardId] || STORY_SHARE_CARDS.distance;
    const titleEl = document.getElementById('share-dialog-title');
    if (titleEl) {
        const yearPart = (spec.forceOverall || sharePreviewState.mode === 'overall' || !selectedYear)
            ? 'All Time'
            : String(selectedYear);
        titleEl.textContent = `${spec.label} · ${yearPart}`;
    }
}

function setSharePreviewUiState(state, message) {
    const imgSlot = document.getElementById('share-preview-image-slot');
    const loadingEl = document.getElementById('share-preview-loading');
    const errorEl = document.getElementById('share-preview-error');
    const errorTextEl = document.getElementById('share-preview-error-text');
    const downloadBtn = document.getElementById('share-action-download');
    const nativeBtn = document.getElementById('share-action-native');
    const copyBtn = document.getElementById('share-action-copy');
    const prevBtn = document.getElementById('share-carousel-prev');
    const nextBtn = document.getElementById('share-carousel-next');

    const isReady = state === 'ready';
    if (imgSlot) imgSlot.classList.toggle('hidden', !isReady);
    if (loadingEl) loadingEl.classList.toggle('hidden', state !== 'loading');
    if (errorEl) {
        errorEl.classList.toggle('hidden', state !== 'error');
        errorEl.classList.toggle('flex', state === 'error');
    }
    if (errorTextEl && message) {
        errorTextEl.textContent = message;
    }
    const hasMultiple = getActiveShareVersions().length > 1;
    if (prevBtn) prevBtn.classList.toggle('sm:flex', isReady && hasMultiple);
    if (nextBtn) nextBtn.classList.toggle('sm:flex', isReady && hasMultiple);
    const dotsWrap = document.getElementById('share-swipe-dots');
    if (dotsWrap) dotsWrap.classList.toggle('hidden', !isReady || !hasMultiple);

    const activeCard = getSelectedShareCard();
    const canAct = isReady && Boolean(activeCard && activeCard.blob);
    if (downloadBtn) downloadBtn.disabled = !canAct;
    if (nativeBtn) nativeBtn.disabled = !canAct;
    if (copyBtn) copyBtn.disabled = !canAct;

    const supportsNativeShare = canAct && typeof navigator !== 'undefined' && typeof navigator.share === 'function';

    if (nativeBtn && downloadBtn) {
        if (supportsNativeShare) {
            nativeBtn.classList.remove('hidden');
            downloadBtn.classList.remove('share-primary-action', 'flex-1');
            downloadBtn.classList.add('share-secondary-action', 'px-3.5');
            const dlLabel = downloadBtn.querySelector('span:last-child');
            if (dlLabel) dlLabel.className = 'hidden sm:inline';
        } else {
            nativeBtn.classList.add('hidden');
            downloadBtn.classList.add('share-primary-action', 'flex-1');
            downloadBtn.classList.remove('share-secondary-action', 'px-3.5');
            const dlLabel = downloadBtn.querySelector('span:last-child');
            if (dlLabel) dlLabel.className = '';
        }
    }

    if (copyBtn) {
        const canCopy = typeof window.ClipboardItem === 'function' && navigator.clipboard && typeof navigator.clipboard.write === 'function';
        copyBtn.classList.toggle('hidden', !canCopy);
    }
}

let shareCloseTimer = null;

function openShareDialog(preselectedCardOrTemplate, forceMode, initialVersionId, preselectedTripId) {
    if (!lastAllTimeStats || !lastYearStats) {
        showShareToast('Load a timeline first to share.', 'error');
        return;
    }

    const dialog = document.getElementById('share-dialog');
    const shareBtn = document.getElementById('taskbar-share');

    // If clicked from bottom bar while already open (no explicit card override), close cleanly
    if (!preselectedCardOrTemplate && dialog && !dialog.classList.contains('hidden')) {
        closeShareDialog();
        return;
    }

    if (shareCloseTimer) {
        clearTimeout(shareCloseTimer);
        shareCloseTimer = null;
    }

    // If user clicks Share while viewing the World Map (#map-overlay), preserve map context:
    // - Active trip route -> share that exact trip
    // - All-pins world map -> share Lifetime World Archive (avoid falling back to #story-trips while #all-time-foreground-text is hidden)
    let resolvedTripId = preselectedTripId || null;
    let cardId = null;
    let sectionEl = null;
    const openedFromWorldMap = Boolean(isMapOverlayOpen);
    if (!preselectedCardOrTemplate && openedFromWorldMap) {
        const activeMapTrip = (window.TripExplorer && typeof window.TripExplorer.getActiveMapTrip === 'function')
            ? window.TripExplorer.getActiveMapTrip()
            : null;
        if (activeMapTrip) {
            cardId = 'trips';
            resolvedTripId = activeMapTrip.id;
            sectionEl = null;
        } else {
            cardId = 'lifetime';
            resolvedTripId = null;
            sectionEl = null;
        }
    }

    // Resolve which particular story card is being shared
    if (!cardId && typeof preselectedCardOrTemplate === 'string') {
        if (STORY_SHARE_CARDS[preselectedCardOrTemplate]) {
            cardId = preselectedCardOrTemplate;
        } else if (LEGACY_TEMPLATE_TO_STORY_CARD[preselectedCardOrTemplate]) {
            cardId = LEGACY_TEMPLATE_TO_STORY_CARD[preselectedCardOrTemplate];
        }
    }
    if (!cardId) {
        const active = getActiveStoryCardSpec();
        cardId = active.spec.id;
        sectionEl = active.el;
    } else if (!sectionEl && !openedFromWorldMap) {
        sectionEl = document.getElementById(STORY_SHARE_CARDS[cardId].sectionId);
    }

    // Clear previous faded card if any, then fade out the active card smoothly
    document.querySelectorAll('.is-sharing-out').forEach((el) => el.classList.remove('is-sharing-out'));
    if (sectionEl) {
        sectionEl.classList.add('is-sharing-out');
    }

    const spec = STORY_SHARE_CARDS[cardId] || STORY_SHARE_CARDS.distance;
    const initialMode = spec.forceOverall
        ? 'overall'
        : (forceMode === 'overall' || forceMode === 'year' ? forceMode : (selectedYear ? 'year' : 'overall'));

    sharePreviewState.activeCardId = spec.id;
    sharePreviewState.activeSectionEl = sectionEl;
    sharePreviewState.selectedTripId = spec.id === 'trips' ? resolvedTripId : null;
    sharePreviewState.selectedCountryKey = spec.id === 'states_card' && window.RecapCollections
        ? window.RecapCollections.getSelectedStateCountryKey()
        : null;
    sharePreviewState.openedFromWorldMap = openedFromWorldMap;

    if (spec.isCollectionCard) {
        sharePreviewState.selectedVersionId = 'collection_card';
    } else if (spec.id === 'trips' && sharePreviewState.selectedTripId) {
        sharePreviewState.selectedVersionId = 'trip_replay';
    } else {
        sharePreviewState.selectedVersionId = initialVersionId === 'poster_view' || preselectedCardOrTemplate === 'map_poster'
            ? 'poster_view'
            : (initialVersionId === 'card_view' ? 'card_view' : 'live_card');
    }

    if (shareBtn) shareBtn.classList.add('is-share-active');
    updateShareDialogHeading();
    renderShareTripSelector();

    if (dialog) {
        dialog.classList.remove('hidden');
        void dialog.offsetWidth;
        dialog.classList.add('is-open');
    }
    setMobileModalOpen(true);

    generateSharePreview(initialMode, { softUpdate: false });
}

function drawCanvasFluidRibbons(ctx, w, h, colors, seed = 1) {
    ctx.save();
    const palette = Array.isArray(colors) && colors.length
        ? colors
        : ['rgba(56, 189, 248, 0.28)', 'rgba(251, 191, 36, 0.22)', 'rgba(45, 212, 191, 0.22)'];

    // Soft, borderless filled fluid silk washes — zero hard stroked lines
    for (let layer = 0; layer < 3; layer++) {
        const baseY = h * (0.26 + layer * 0.24);
        const amp1 = 72 + layer * 24;
        const amp2 = 40 + layer * 16;
        const thickness = 110 + layer * 28;
        const phase = seed * 1.3 + layer * 1.15;

        const ribbonGrad = ctx.createLinearGradient(0, baseY - amp1, w, baseY + amp1 + thickness);
        ribbonGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
        ribbonGrad.addColorStop(0.35, palette[layer % palette.length]);
        ribbonGrad.addColorStop(0.7, palette[(layer + 1) % palette.length]);
        ribbonGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');

        ctx.beginPath();
        for (let x = -24; x <= w + 24; x += 24) {
            const nx = x / w;
            const y = baseY
                + Math.sin(nx * Math.PI * 2.2 + phase) * amp1
                + Math.cos(nx * Math.PI * 3.8 - phase * 0.7) * amp2;
            if (x <= -24) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        }
        for (let x = w + 24; x >= -24; x -= 24) {
            const nx = x / w;
            const y = baseY + thickness
                + Math.sin(nx * Math.PI * 2.2 + phase + 0.45) * (amp1 * 0.85)
                + Math.cos(nx * Math.PI * 3.5 - phase * 0.65) * (amp2 * 0.85);
            ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.fillStyle = ribbonGrad;
        ctx.fill();
    }
    ctx.restore();
}

function closeShareDialog() {
    sharePreviewState.requestId += 1;
    stopShareTripReplayLoop();
    const dialog = document.getElementById('share-dialog');
    const shareBtn = document.getElementById('taskbar-share');
    const tripSelector = document.getElementById('share-trip-selector');
    if (shareBtn) shareBtn.classList.remove('is-share-active');
    if (tripSelector) tripSelector.classList.add('hidden');

    // Smoothly fade the underlying story card back into place
    document.querySelectorAll('.is-sharing-out').forEach((el) => el.classList.remove('is-sharing-out'));
    sharePreviewState.activeSectionEl = null;
    sharePreviewState.openedFromWorldMap = false;

    if (dialog) {
        dialog.classList.remove('is-open');
        if (shareCloseTimer) clearTimeout(shareCloseTimer);
        shareCloseTimer = setTimeout(() => {
            dialog.classList.add('hidden');
            const carouselEl = document.getElementById('share-carousel');
            if (carouselEl) carouselEl.innerHTML = '';
            const imgSlot = document.getElementById('share-preview-image-slot');
            if (imgSlot) imgSlot.classList.add('hidden');
            clearSharePreviewBlob();
            shareCloseTimer = null;
        }, 280);
    } else {
        clearSharePreviewBlob();
    }
    if (!isMapOverlayOpen) setMobileModalOpen(false);
}

const EARTH_CIRCUMFERENCE_KM = 40075;

/** Same stat as Travel Summary "Trips Around Earth" – single source of truth. */
function getTripsAroundEarth(stats) {
    if (!stats || stats.totalDistanceMeters <= 0) return { value: 0, display: '0' };
    const distanceKm = stats.totalDistanceMeters / 1000;
    const value = distanceKm / EARTH_CIRCUMFERENCE_KM;
    const display = value.toFixed(1);
    return { value, display };
}

function buildShareDataset(mode, useGlobeBackground = false) {
    const useOverall = mode === 'overall';
    const stats = useOverall ? lastAllTimeStats : lastYearStats;
    const advanced = useOverall ? lastAllTimeAdvancedStats : lastAdvancedStats;
    if (!stats) return null;

    const totalKm = Math.round((stats.totalDistanceMeters || 0) / 1000);
    const countriesList = Array.from(stats.countries || []).sort();
    const uniquePlacesCount = Object.keys(stats.visits || {}).length;
    const totalVisits = stats.totalVisits || 0;
    const subtitle = useOverall ? 'Lifetime' : (selectedYear ? String(selectedYear) : 'All Years');
    const tripsAroundEarth = stats.totalDistanceMeters > 0 ? getTripsAroundEarth(stats) : { value: 0, display: '0.0' };

    const topPlaces = Object.values(stats.visits || {})
        .sort((a, b) => (b.count || 0) - (a.count || 0))
        .slice(0, 3)
        .map((place, idx) => ({
            rank: String(idx + 1).padStart(2, '0'),
            name: place.name && place.name !== 'Unknown Place' ? place.name : `Favorite Spot #${idx + 1}`,
            country: place.country || '',
            count: place.count || 0
        }));

    const transportRows = Object.entries(stats.transport || {})
        .filter(([type, d]) => type !== 'UNKNOWN' && d && d.distanceMeters > 0)
        .sort(([, a], [, b]) => b.distanceMeters - a.distanceMeters)
        .slice(0, 5)
        .map(([type, data]) => {
            const cfg = transportConfig[type] || { label: type.replace(/_/g, ' ') };
            return {
                type,
                label: cfg.label,
                km: Math.round(data.distanceMeters / 1000),
                trips: data.count || 0,
                hours: Math.round((data.durationMs || 0) / (1000 * 60 * 60))
            };
        });

    const movingHours = advanced && advanced.time ? Math.round((advanced.time.moving || 0) / (1000 * 60 * 60)) : 0;
    const stationaryHours = advanced && advanced.time ? Math.round((advanced.time.stationary || 0) / (1000 * 60 * 60)) : 0;
    const longestDriveKm = advanced && advanced.records ? Number(((advanced.records.longestDrive || 0) / 1000).toFixed(1)) : 0;
    const longestWalkKm = advanced && advanced.records ? Number(((advanced.records.longestWalk || 0) / 1000).toFixed(1)) : 0;

    const distanceByType = (advanced && advanced.eco && advanced.eco.distanceByType) || {};
    const activeKm = Math.round((distanceByType.WALKING || 0) + (distanceByType.RUNNING || 0) + (distanceByType.CYCLING || 0));
    const savedCo2Kg = Math.round((activeKm * 150) / 1000);
    const treesEquiv = Math.max(0, Math.round(savedCo2Kg / 21));

    return {
        title: 'My Travel Recap',
        subtitle,
        totalKm,
        countriesCount: countriesList.length,
        countriesList,
        uniquePlacesCount,
        totalVisits,
        tripsAroundEarth: tripsAroundEarth.value,
        tripsDisplay: tripsAroundEarth.display,
        shareParallelLatitude: useGlobeBackground && stats.totalDistanceMeters > 0 ? 0 : null,
        movingHours,
        stationaryHours,
        longestDriveKm,
        longestWalkKm,
        activeKm,
        savedCo2Kg,
        treesEquiv,
        topPlaces,
        transportRows
    };
}

const SHARE_IMAGE_WIDTH = getConfig('SHARE_IMAGE_WIDTH', 1080);
const SHARE_IMAGE_HEIGHT = getConfig('SHARE_IMAGE_HEIGHT', 1920);

function truncateCanvasText(ctx, text, maxWidth) {
    if (ctx.measureText(text).width <= maxWidth) return text;
    let out = text;
    while (out.length > 1 && ctx.measureText(`${out}…`).width > maxWidth) {
        out = out.slice(0, -1);
    }
    return `${out}…`;
}

function getSharePosterThemePalette() {
    if (window.MapPosterEngine) {
        const themeId = typeof getActiveMapPosterThemeId === 'function'
            ? getActiveMapPosterThemeId()
            : window.MapPosterEngine.DEFAULT_MAP_POSTER_THEME;
        const t = window.MapPosterEngine.getMapPosterTheme(themeId);
        return {
            theme: t,
            ink: t.isDark ? '#F8FAFC' : t.text,
            inkMuted: t.isDark ? window.MapPosterEngine.toRgba('#F8FAFC', 0.78) : window.MapPosterEngine.toRgba(t.text, 0.78),
            accent: t.road_motorway || t.text,
            accentAlt: t.road_primary || t.text,
            toRgba: window.MapPosterEngine.toRgba
        };
    }
    return {
        theme: { id: 'midnight_blue', name: 'Midnight Blue', isDark: true, bg: '#0A1628', water: '#061020', text: '#D4AF37', road_motorway: '#D4AF37', road_primary: '#C9A227', road_secondary: '#A8893A', road_tertiary: '#8B7355', gradient_color: '#0A1628' },
        ink: '#F8FAFC',
        inkMuted: 'rgba(248, 250, 252, 0.78)',
        accent: '#D4AF37',
        accentAlt: '#C9A227',
        toRgba: hexToRgba
    };
}

function drawShareMapBackdrop(ctx, w, h, data, modeHint = 'world') {
    const pal = getSharePosterThemePalette();
    const t = pal.theme;
    const toRgba = pal.toRgba;

    if (window.MapPosterEngine) {
        // Render real themed MapToPoster world map directly behind the typography
        const tempCanvas = document.createElement('canvas');
        tempCanvas.width = w;
        tempCanvas.height = h;
        const locs = Array.isArray(allLocations) ? allLocations : [];
        window.MapPosterEngine.renderWorldMapPoster(tempCanvas, {
            themeId: t.id,
            worldGeoJSON: countryGeoJSONCache,
            visitedCountries: data.countriesList || [],
            locations: locs,
            totalKm: data.totalKm || 0,
            isPosterLayout: false,
            showRoutes: modeHint !== 'countries',
            showGraticule: false
        });
        ctx.fillStyle = t.bg;
        ctx.fillRect(0, 0, w, h);
        ctx.save();
        ctx.globalAlpha = t.isDark ? 0.52 : 0.44;
        ctx.drawImage(tempCanvas, 0, 0, w, h);
        ctx.restore();
    } else {
        ctx.fillStyle = t.bg;
        ctx.fillRect(0, 0, w, h);
    }

    // Soft MapToPoster vertical & radial contrast fade so massive hero typography stays razor-sharp
    const scrim = ctx.createLinearGradient(0, 0, 0, h);
    scrim.addColorStop(0, toRgba(t.gradient_color || t.bg, 0.92));
    scrim.addColorStop(0.28, toRgba(t.gradient_color || t.bg, 0.58));
    scrim.addColorStop(0.68, toRgba(t.gradient_color || t.bg, 0.62));
    scrim.addColorStop(1, toRgba(t.gradient_color || t.bg, 0.96));
    ctx.fillStyle = scrim;
    ctx.fillRect(0, 0, w, h);

    // Subtle MapToPoster framing hairline inset
    ctx.save();
    ctx.strokeStyle = toRgba(t.text, 0.24);
    ctx.lineWidth = 2;
    ctx.strokeRect(42, 42, w - 84, h - 84);
    ctx.restore();

    return pal;
}

function drawShareHeaderAndFooter(ctx, w, h, subtitle, accentColor, footerTag, palOpt) {
    const pal = palOpt || getSharePosterThemePalette();
    const pad = 84;
    ctx.fillStyle = accentColor || pal.accent;
    ctx.font = `700 30px 'JetBrains Mono', monospace`;
    ctx.textBaseline = 'top';
    ctx.fillText(subtitle.toUpperCase(), pad, 88);

    // Signature MapToPoster thin footer rule
    ctx.save();
    ctx.strokeStyle = pal.toRgba(pal.theme.text, 0.42);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(pad, h - 148);
    ctx.lineTo(w - pad, h - 148);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = pal.inkMuted;
    ctx.font = `500 26px 'JetBrains Mono', monospace`;
    ctx.fillText('MYTRAVELRECAP.COM', pad, h - 116);

    ctx.textAlign = 'right';
    ctx.fillStyle = accentColor || pal.accent;
    ctx.fillText(footerTag, w - pad, h - 116);
    ctx.textAlign = 'left';
}

function drawShareOverviewCard(ctx, w, h, data, capturedCanvas, useMapBackground) {
    const pal = drawShareMapBackdrop(ctx, w, h, data, 'overview');

    if (capturedCanvas && capturedCanvas.width > 0 && capturedCanvas.height > 0) {
        const sourceAspect = capturedCanvas.width / capturedCanvas.height;
        const targetAspect = w / h;
        let drawWidth = w;
        let drawHeight = h;
        let offsetX = 0;
        let offsetY = 0;
        if (sourceAspect > targetAspect) {
            drawHeight = h;
            drawWidth = capturedCanvas.width * (h / capturedCanvas.height);
            offsetX = (w - drawWidth) / 2;
        } else {
            drawWidth = w;
            drawHeight = capturedCanvas.height * (w / capturedCanvas.width);
            offsetY = (h - drawHeight) / 2;
        }
        if (!useMapBackground) {
            offsetX += w * 0.16;
        }
        ctx.save();
        ctx.globalAlpha = 0.46;
        ctx.drawImage(capturedCanvas, offsetX, offsetY, drawWidth, drawHeight);
        ctx.restore();
    }

    drawShareHeaderAndFooter(ctx, w, h, data.subtitle, pal.accent, 'WORLD OVERVIEW', pal);

    const pad = 84;
    ctx.fillStyle = pal.ink;
    ctx.font = `800 112px 'Bricolage Grotesque', sans-serif`;
    ctx.fillText('My Travel', pad, 178);
    ctx.fillText('Recap', pad, 290);

    ctx.fillStyle = pal.inkMuted;
    ctx.font = `600 28px 'JetBrains Mono', monospace`;
    ctx.fillText('TOTAL DISTANCE ROAMED', pad, 464);

    const distStr = `${data.totalKm.toLocaleString()} km`;
    ctx.fillStyle = pal.accent;
    ctx.font = `800 ${distStr.length > 10 ? 124 : 154}px 'Bricolage Grotesque', sans-serif`;
    ctx.fillText(distStr, pad, 512);

    const statsList = [
        { value: data.countriesCount.toLocaleString(), label: data.countriesCount === 1 ? 'Country visited' : 'Countries visited', color: pal.ink },
        { value: data.uniquePlacesCount.toLocaleString(), label: 'Unique places discovered', color: pal.ink },
        { value: data.totalVisits.toLocaleString(), label: 'Moments & check-ins logged', color: pal.accentAlt },
        { value: `${data.tripsDisplay}×`, label: 'Trips around the Earth', color: pal.accent }
    ];

    let yCursor = 760;
    statsList.forEach((item) => {
        ctx.fillStyle = item.color;
        ctx.font = `800 108px 'Bricolage Grotesque', sans-serif`;
        ctx.fillText(item.value, pad, yCursor);

        ctx.fillStyle = pal.inkMuted;
        ctx.font = `600 36px 'DM Sans', sans-serif`;
        ctx.fillText(item.label, pad, yCursor + 114);

        yCursor += 232;
    });
}

function drawShareDistanceCard(ctx, w, h, data) {
    const pal = drawShareMapBackdrop(ctx, w, h, data, 'distance');
    drawShareHeaderAndFooter(ctx, w, h, data.subtitle, pal.accent, 'DISTANCE & ORBIT', pal);

    const pad = 84;
    ctx.fillStyle = pal.inkMuted;
    ctx.font = `600 42px 'DM Sans', sans-serif`;
    ctx.fillText('Across the Earth, you covered', pad, 224);

    const distText = `${data.totalKm.toLocaleString()} km`;
    const distFontSize = distText.length > 10 ? 132 : 168;
    ctx.fillStyle = pal.ink;
    ctx.font = `800 ${distFontSize}px 'Bricolage Grotesque', sans-serif`;
    ctx.fillText(distText, pad, 298);

    ctx.fillStyle = pal.accent;
    ctx.font = `800 132px 'Bricolage Grotesque', sans-serif`;
    ctx.fillText(`${data.tripsDisplay}×`, pad, 625);

    ctx.fillStyle = pal.ink;
    ctx.font = `700 54px 'Bricolage Grotesque', sans-serif`;
    ctx.fillText('orbits around the equator', pad, 768);

    ctx.fillStyle = pal.inkMuted;
    ctx.font = `500 30px 'JetBrains Mono', monospace`;
    ctx.fillText('1 EARTH ORBIT  ·  40,075 KM', pad, 850);

    const movDays = (data.movingHours / 24).toFixed(1);
    const statDays = (data.stationaryHours / 24).toFixed(1);

    ctx.fillStyle = pal.accent;
    ctx.font = `800 116px 'Bricolage Grotesque', sans-serif`;
    ctx.fillText(`${movDays} days`, pad, 1085);

    ctx.fillStyle = pal.inkMuted;
    ctx.font = `600 38px 'DM Sans', sans-serif`;
    ctx.fillText(`in active motion (${data.movingHours.toLocaleString()} hours)`, pad, 1216);

    ctx.fillStyle = pal.ink;
    ctx.font = `800 116px 'Bricolage Grotesque', sans-serif`;
    ctx.fillText(`${statDays} days`, pad, 1380);

    ctx.fillStyle = pal.inkMuted;
    ctx.font = `600 38px 'DM Sans', sans-serif`;
    ctx.fillText('anchored & exploring on site', pad, 1512);
}

function drawShareCountriesCard(ctx, w, h, data) {
    const pal = drawShareMapBackdrop(ctx, w, h, data, 'countries');
    drawShareHeaderAndFooter(ctx, w, h, data.subtitle, pal.accent, 'COUNTRIES & ATLAS', pal);

    const pad = 84;
    ctx.fillStyle = pal.ink;
    ctx.font = `800 228px 'Bricolage Grotesque', sans-serif`;
    ctx.fillText(String(data.countriesCount), pad, 184);

    ctx.fillStyle = pal.accent;
    ctx.font = `800 68px 'Bricolage Grotesque', sans-serif`;
    ctx.fillText(data.countriesCount === 1 ? 'Country Explored' : 'Countries Explored', pad, 434);

    ctx.fillStyle = pal.inkMuted;
    ctx.font = `600 40px 'DM Sans', sans-serif`;
    ctx.fillText(`${data.uniquePlacesCount.toLocaleString()} unique places  ·  ${data.totalVisits.toLocaleString()} check-ins`, pad, 530);

    const listTop = 695;
    const countriesToShow = data.countriesList.slice(0, 10);

    if (countriesToShow.length > 0) {
        ctx.fillStyle = pal.accent;
        ctx.font = `700 28px 'JetBrains Mono', monospace`;
        ctx.fillText('TERRITORIES IN YOUR ARCHIVE', pad, listTop - 58);

        countriesToShow.forEach((country, idx) => {
            const col = idx % 2;
            const row = Math.floor(idx / 2);
            const colW = (w - pad * 2 - 48) / 2;
            const x = pad + col * (colW + 48);
            const y = listTop + row * 182;

            ctx.fillStyle = pal.accent;
            ctx.font = `700 26px 'JetBrains Mono', monospace`;
            ctx.fillText(String(idx + 1).padStart(2, '0'), x, y);

            ctx.fillStyle = pal.ink;
            ctx.font = `800 54px 'Bricolage Grotesque', sans-serif`;
            ctx.fillText(truncateCanvasText(ctx, country, colW - 12), x, y + 36);
        });

        if (data.countriesList.length > 10) {
            ctx.fillStyle = pal.accent;
            ctx.font = `700 38px 'Bricolage Grotesque', sans-serif`;
            ctx.fillText(`+ ${data.countriesList.length - 10} more countries explored`, pad, listTop + 5 * 182 + 24);
        }
    } else {
        ctx.fillStyle = pal.inkMuted;
        ctx.font = `600 42px 'Bricolage Grotesque', sans-serif`;
        ctx.fillText('Every journey begins with a single coordinate.', pad, listTop);
    }
}

function drawShareTransportCard(ctx, w, h, data) {
    const pal = drawShareMapBackdrop(ctx, w, h, data, 'transport');
    drawShareHeaderAndFooter(ctx, w, h, data.subtitle, pal.accent, 'HOW YOU MOVED', pal);

    const pad = 84;
    ctx.fillStyle = pal.ink;
    ctx.font = `800 108px 'Bricolage Grotesque', sans-serif`;
    ctx.fillText('By land,', pad, 184);
    ctx.fillText('sea & sky', pad, 294);

    const rows = data.transportRows;
    const startY = 480;
    const rowSpacing = 244;

    if (rows.length === 0) {
        ctx.fillStyle = pal.inkMuted;
        ctx.font = `600 40px 'Bricolage Grotesque', sans-serif`;
        ctx.fillText('No transport activity recorded for this timeframe.', pad, startY);
        return;
    }

    rows.forEach((row, idx) => {
        const y = startY + idx * rowSpacing;
        ctx.fillStyle = idx === 0 ? pal.accent : pal.ink;
        ctx.font = `800 96px 'Bricolage Grotesque', sans-serif`;
        ctx.fillText(`${row.km.toLocaleString()} km`, pad, y);

        ctx.fillStyle = idx === 0 ? pal.ink : pal.accentAlt;
        ctx.font = `700 46px 'Bricolage Grotesque', sans-serif`;
        ctx.fillText(row.label, pad, y + 104);

        ctx.textAlign = 'right';
        ctx.fillStyle = pal.inkMuted;
        ctx.font = `600 30px 'JetBrains Mono', monospace`;
        ctx.fillText(`${row.trips.toLocaleString()} TRIPS · ${row.hours.toLocaleString()} HRS`, w - pad, y + 116);
        ctx.textAlign = 'left';
    });
}

function drawShareRecordsCard(ctx, w, h, data) {
    const pal = drawShareMapBackdrop(ctx, w, h, data, 'records');
    drawShareHeaderAndFooter(ctx, w, h, data.subtitle, pal.accent, 'SPOTS & RECORDS', pal);

    const pad = 84;
    ctx.fillStyle = pal.ink;
    ctx.font = `800 98px 'Bricolage Grotesque', sans-serif`;
    ctx.fillText('Favorite anchors', pad, 186);

    const placesY = 345;
    if (data.topPlaces.length > 0) {
        data.topPlaces.forEach((place, idx) => {
            const y = placesY + idx * 232;

            ctx.fillStyle = pal.accent;
            ctx.font = `700 28px 'JetBrains Mono', monospace`;
            ctx.fillText(place.country ? `${place.rank}  ·  ${place.country.toUpperCase()}` : `ANCHOR ${place.rank}`, pad, y);

            ctx.fillStyle = pal.ink;
            ctx.font = `800 62px 'Bricolage Grotesque', sans-serif`;
            ctx.fillText(truncateCanvasText(ctx, place.name, w - pad * 2 - 210), pad, y + 42);

            ctx.textAlign = 'right';
            ctx.fillStyle = pal.accent;
            ctx.font = `800 76px 'Bricolage Grotesque', sans-serif`;
            ctx.fillText(`${place.count}×`, w - pad, y + 28);
            ctx.textAlign = 'left';
        });
    } else {
        ctx.fillStyle = pal.inkMuted;
        ctx.font = `600 38px 'Bricolage Grotesque', sans-serif`;
        ctx.fillText('No recurring favorite places recorded.', pad, placesY + 40);
    }

    const recY = 1105;
    ctx.fillStyle = pal.accent;
    ctx.font = `700 30px 'JetBrains Mono', monospace`;
    ctx.fillText('PERSONAL ENDURANCE RECORDS', pad, recY);

    ctx.fillStyle = pal.ink;
    ctx.font = `800 120px 'Bricolage Grotesque', sans-serif`;
    ctx.fillText(`${data.longestDriveKm.toLocaleString()} km`, pad, recY + 60);

    ctx.fillStyle = pal.inkMuted;
    ctx.font = `600 38px 'DM Sans', sans-serif`;
    ctx.fillText('Longest single continuous drive', pad, recY + 190);

    ctx.fillStyle = pal.accent;
    ctx.font = `800 120px 'Bricolage Grotesque', sans-serif`;
    ctx.fillText(`${data.longestWalkKm.toLocaleString()} km`, pad, recY + 308);

    ctx.fillStyle = pal.inkMuted;
    ctx.font = `600 38px 'DM Sans', sans-serif`;
    ctx.fillText('Longest single continuous walk', pad, recY + 438);
}

function drawShareEcoCard(ctx, w, h, data) {
    const pal = drawShareMapBackdrop(ctx, w, h, data, 'eco');
    drawShareHeaderAndFooter(ctx, w, h, data.subtitle, pal.accent, 'EARTH FOOTPRINT', pal);

    const pad = 84;
    ctx.fillStyle = pal.inkMuted;
    ctx.font = `600 42px 'DM Sans', sans-serif`;
    ctx.fillText('Carbon emissions avoided', pad, 224);

    ctx.fillStyle = pal.ink;
    ctx.font = `800 164px 'Bricolage Grotesque', sans-serif`;
    ctx.fillText(`${data.savedCo2Kg.toLocaleString()} kg`, pad, 300);

    ctx.fillStyle = pal.accent;
    ctx.font = `700 56px 'Bricolage Grotesque', sans-serif`;
    ctx.fillText('CO₂ saved by human-powered travel', pad, 496);

    ctx.fillStyle = pal.accent;
    ctx.font = `800 152px 'Bricolage Grotesque', sans-serif`;
    ctx.fillText(data.treesEquiv.toLocaleString(), pad, 745);

    ctx.fillStyle = pal.ink;
    ctx.font = `600 42px 'DM Sans', sans-serif`;
    ctx.fillText('Trees absorbing carbon for a full year', pad, 916);

    ctx.fillStyle = pal.ink;
    ctx.font = `800 138px 'Bricolage Grotesque', sans-serif`;
    ctx.fillText(`${data.activeKm.toLocaleString()} km`, pad, 1175);

    ctx.fillStyle = pal.inkMuted;
    ctx.font = `600 42px 'DM Sans', sans-serif`;
    ctx.fillText('Covered by walking, running & cycling', pad, 1332);
}

/** Capture the live 3D Globe SVG + synchronized animated overlay canvas cleanly centered on a transparent square canvas (zero offset/box background) */
async function captureLiveGlobeCanvas() {
    const activeGlobe = (globe && globe.svg && globe.svg.node())
        ? globe
        : ((bgGlobe && bgGlobe.svg && bgGlobe.svg.node()) ? bgGlobe : null);
    if (!activeGlobe) return null;

    const svgNode = activeGlobe.svg.node();
    if (!svgNode) return null;

    const svgSize = 900;
    const canvasSize = Math.round(svgSize * 1.32); // matches .globe-overlay-canvas 132% centered box
    const svgOffset = Math.round((canvasSize - svgSize) / 2);

    const outCanvas = document.createElement('canvas');
    outCanvas.width = canvasSize;
    outCanvas.height = canvasSize;
    const ctx = outCanvas.getContext('2d');
    if (!ctx) return null;

    try {
        const clonedSvg = svgNode.cloneNode(true);
        clonedSvg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
        clonedSvg.setAttribute('width', String(svgSize));
        clonedSvg.setAttribute('height', String(svgSize));
        clonedSvg.removeAttribute('style');
        // Keep hidden share-only parallels hidden so the captured globe matches the live website globe exactly
        clonedSvg.querySelectorAll('.globe-parallels-share-only').forEach((el) => el.remove());

        const svgString = new XMLSerializer().serializeToString(clonedSvg);
        const svgUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgString)}`;

        await new Promise((resolve, reject) => {
            const img = new Image();
            img.onload = () => {
                ctx.drawImage(img, svgOffset, svgOffset, svgSize, svgSize);
                resolve();
            };
            img.onerror = reject;
            img.src = svgUrl;
        });

        // Composite the live viewBox-locked overlay canvas (geodesic arcs, beacons, orbital rings, focus reticle)
        if (activeGlobe.overlayCanvas && activeGlobe.overlayCanvas.width > 0 && activeGlobe.overlayCanvas.height > 0) {
            ctx.drawImage(activeGlobe.overlayCanvas, 0, 0, canvasSize, canvasSize);
        }
        return outCanvas;
    } catch (err) {
        logWarn('Direct live globe canvas capture failed', err);
        return null;
    }
}

/** Render a crisp, CORS-safe, theme-matched 2D World Map visual for share images opened from #map-overlay */
async function captureWorldMapVisual(mode, data) {
    if (!window.MapPosterEngine || typeof window.MapPosterEngine.renderWorldMapPoster !== 'function') {
        return null;
    }
    if (!countryGeoJSONCache && typeof loadCountryGeoJSON === 'function') {
        try { await loadCountryGeoJSON(); } catch (_) { /* continue gracefully */ }
    }

    const themeId = typeof getActiveMapPosterThemeId === 'function'
        ? getActiveMapPosterThemeId()
        : window.MapPosterEngine.DEFAULT_MAP_POSTER_THEME;
    const useOverall = mode === 'overall' || sharePreviewState.activeCardId === 'lifetime';
    const locs = useOverall
        ? allLocations
        : allLocations.filter((l) => l.startTime && selectedYear && new Date(l.startTime).getFullYear() === parseInt(selectedYear, 10));
    const effectiveLocs = locs.length > 0 ? locs : allLocations;
    const visitedCountries = (data && Array.isArray(data.countriesList))
        ? data.countriesList
        : Array.from(new Set(effectiveLocs.map((l) => l.country).filter(Boolean)));
    const totalKm = data ? (data.totalKm || 0) : 0;

    const mapCanvas = document.createElement('canvas');
    mapCanvas.width = 1600;
    mapCanvas.height = 900;
    window.MapPosterEngine.renderWorldMapPoster(mapCanvas, {
        themeId,
        worldGeoJSON: countryGeoJSONCache,
        visitedCountries,
        locations: effectiveLocs,
        totalKm,
        isPosterLayout: false,
        showRoutes: true,
        showGraticule: false
    });
    return mapCanvas;
}

async function captureOverviewVisual(mode, data) {
    const mapOverlay = document.getElementById('map-overlay');
    const isMapOpen = Boolean(sharePreviewState.openedFromWorldMap || (mapOverlay && !mapOverlay.classList.contains('hidden')));

    // Only use the 2D World Map image when Share was opened from the World Map (#map-overlay);
    // keep the live 3D Globe visual whenever Share is opened from the Globe Map / story cards.
    if (isMapOpen) {
        const worldMapCanvas = await captureWorldMapVisual(mode, data);
        if (worldMapCanvas) {
            return { capturedCanvas: worldMapCanvas, useMapBackground: true };
        }
    }

    const directGlobeCanvas = await captureLiveGlobeCanvas();
    return { capturedCanvas: directGlobeCanvas, useMapBackground: false };
}

function getSingleCardShareMeta(cardId, data) {
    const movingDays = data.movingHours >= 24 ? `${Math.round(data.movingHours / 24)} days` : `${data.movingHours} hrs`;
    const stationaryDays = data.stationaryHours >= 24 ? `${Math.round(data.stationaryHours / 24)} days` : `${data.stationaryHours} hrs`;
    const topTransport = data.transportRows && data.transportRows[0];
    const topPlace = data.topPlaces && data.topPlaces[0];

    switch (cardId) {
        case 'distance':
            return {
                kicker: `${data.subtitle} · Distance`,
                heroValue: `${data.totalKm.toLocaleString()} km`,
                heroSub: `${data.tripsDisplay} trips around the Earth`,
                detail: 'Logged across your real journey',
                posterTitle: `${data.totalKm.toLocaleString()} KM`,
                posterSubtitle: `${data.tripsDisplay}× Around Earth · ${data.subtitle}`
            };
        case 'places':
            return {
                kicker: `${data.subtitle} · World Footprint`,
                heroValue: `${data.uniquePlacesCount.toLocaleString()}`,
                heroUnit: 'unique places',
                heroSub: `across ${data.countriesCount} ${data.countriesCount === 1 ? 'country' : 'countries'}`,
                listItems: (data.countriesList || []).slice(0, 8),
                posterTitle: `${data.countriesCount} ${data.countriesCount === 1 ? 'COUNTRY' : 'COUNTRIES'}`,
                posterSubtitle: `${data.uniquePlacesCount.toLocaleString()} Unique Places · ${data.subtitle}`
            };
        case 'visits':
            return {
                kicker: `${data.subtitle} · Arrivals`,
                heroValue: `${data.totalVisits.toLocaleString()}`,
                heroUnit: 'arrivals & check-ins',
                heroSub: `stamped across ${data.uniquePlacesCount.toLocaleString()} places`,
                posterTitle: `${data.totalVisits.toLocaleString()} VISITS`,
                posterSubtitle: `${data.uniquePlacesCount.toLocaleString()} Places Stamped · ${data.subtitle}`
            };
        case 'time':
            return {
                kicker: `${data.subtitle} · Time in Motion`,
                splitStats: [
                    { value: movingDays, label: 'on the move' },
                    { value: stationaryDays, label: 'at rest' }
                ],
                posterTitle: `${movingDays.toUpperCase()} MOVING`,
                posterSubtitle: `${stationaryDays} At Rest · ${data.subtitle}`
            };
        case 'transport':
            return {
                kicker: `${data.subtitle} · Land, Sea & Sky`,
                sectionTitle: 'How you moved',
                rows: (data.transportRows || []).slice(0, 4).map((r) => ({
                    primary: r.label,
                    value: `${r.km.toLocaleString()} km`,
                    meta: `${r.trips.toLocaleString()} trips`
                })),
                posterTitle: topTransport ? `${topTransport.km.toLocaleString()} KM` : 'BY LAND & SKY',
                posterSubtitle: topTransport
                    ? `Top mode: ${topTransport.label} · ${data.subtitle}`
                    : `Transport footprint · ${data.subtitle}`
            };
        case 'top_places':
            return {
                kicker: `${data.subtitle} · Favorite Anchors`,
                sectionTitle: 'Places you returned to',
                rows: (data.topPlaces || []).slice(0, 3).map((p) => ({
                    primary: p.name,
                    value: `${p.count.toLocaleString()} visits`,
                    meta: p.country || ''
                })),
                posterTitle: topPlace ? topPlace.name.toUpperCase().slice(0, 18) : 'FAVORITE SPOTS',
                posterSubtitle: topPlace
                    ? `${topPlace.count.toLocaleString()} Visits · ${data.subtitle}`
                    : `Most visited anchors · ${data.subtitle}`
            };
        case 'records':
            return {
                kicker: `${data.subtitle} · Personal Records`,
                sectionTitle: 'Endurance milestones',
                splitStats: [
                    { value: `${data.longestDriveKm} km`, label: 'Longest single drive' },
                    { value: `${data.longestWalkKm} km`, label: 'Longest single walk' }
                ],
                posterTitle: `${data.longestDriveKm} KM DRIVE`,
                posterSubtitle: `${data.longestWalkKm} km Walk Record · ${data.subtitle}`
            };
        case 'eco':
            return {
                kicker: `${data.subtitle} · Eco Impact`,
                heroValue: `${data.savedCo2Kg.toLocaleString()} kg`,
                heroUnit: 'CO₂ saved',
                heroSub: `Equivalent to ${data.treesEquiv.toLocaleString()} trees · ${data.activeKm.toLocaleString()} active km`,
                posterTitle: `${data.savedCo2Kg.toLocaleString()} KG CO₂`,
                posterSubtitle: `${data.treesEquiv.toLocaleString()} Trees Equivalent · ${data.subtitle}`
            };
        case 'lifetime':
            return {
                kicker: 'Lifetime World Archive',
                sectionTitle: 'Your world so far',
                tripleStats: [
                    { value: `${data.totalKm.toLocaleString()} km`, label: 'Total distance' },
                    { value: `${data.totalVisits.toLocaleString()}`, label: 'Total visits' },
                    { value: `${data.countriesCount}`, label: 'Countries visited' }
                ],
                posterTitle: 'WORLD ATLAS',
                posterSubtitle: `${data.countriesCount} Countries · ${data.totalKm.toLocaleString()} km`
            };
        case 'trips': {
            const tripsList = (window.TripExplorer && typeof window.TripExplorer.getTripsForYear === 'function')
                ? window.TripExplorer.getTripsForYear(sharePreviewState.mode === 'year' ? selectedYear : null)
                : (allTrips || []);
            const totalTripsKm = tripsList.reduce((s, t) => s + (t.totalDistanceKm || 0), 0);
            return {
                kicker: `${data.subtitle} · Trips`,
                sectionTitle: `${tripsList.length} ${tripsList.length === 1 ? 'Trip' : 'Trips'}`,
                rows: tripsList.slice(0, 4).map((t) => {
                    const em = window.TripExplorer ? window.TripExplorer.getTripModeEmojis(t, 2).join(' ') : '';
                    return {
                        primary: t.title,
                        value: `${Math.round(t.totalDistanceKm || 0).toLocaleString()} km`,
                        meta: `${t.durationDays}d ${em}`.trim()
                    };
                }),
                posterTitle: `${tripsList.length} ${tripsList.length === 1 ? 'TRIP' : 'TRIPS'}`,
                posterSubtitle: `${totalTripsKm.toLocaleString()} km · ${data.subtitle}`
            };
        }
        case 'summary':
        default:
            return {
                kicker: `${data.subtitle} · Around the Earth`,
                heroValue: `${data.tripsDisplay}×`,
                heroUnit: 'Trips Around Earth',
                heroSub: `${data.totalKm.toLocaleString()} km across ${data.countriesCount} countries`,
                posterTitle: `${data.tripsDisplay}× ORBITS`,
                posterSubtitle: `${data.totalKm.toLocaleString()} km · ${data.subtitle}`
            };
    }
}

function readCleanDomText(elementId, fallback = '') {
    const el = typeof elementId === 'string' ? document.getElementById(elementId) : elementId;
    if (!el) return fallback;
    const kineticFinal = el.dataset && el.dataset.kineticFinal ? el.dataset.kineticFinal.trim() : '';
    const raw = (kineticFinal || el.textContent || '').replace(/\s+/g, ' ').trim();
    return raw || fallback;
}

function readKineticNarrativeDom(containerId) {
    const container = document.getElementById(containerId);
    if (!container) return { phrases: [], main: '', sub: '', tokens: [] };

    const blocks = Array.from(container.querySelectorAll('.kinetic-phrase-block'));
    const phrases = blocks.length > 0
        ? blocks.map((blk) => {
            const m = blk.querySelector('.kinetic-headline-phrase');
            const s = blk.querySelector('.kinetic-sub-phrase');
            return {
                main: m ? (m.textContent || '').replace(/\s+/g, ' ').trim() : '',
                sub: s ? (s.textContent || '').replace(/\s+/g, ' ').trim() : ''
            };
        }).filter((p) => p.main || p.sub)
        : [];

    if (phrases.length === 0) {
        const mainEl = container.querySelector('.kinetic-headline-phrase');
        const subEl = container.querySelector('.kinetic-sub-phrase');
        const main = mainEl ? (mainEl.textContent || '').replace(/\s+/g, ' ').trim() : '';
        const sub = subEl ? (subEl.textContent || '').replace(/\s+/g, ' ').trim() : '';
        if (main || sub) phrases.push({ main, sub });
    }

    const tokens = Array.from(container.querySelectorAll('.kinetic-word-token')).map((btn) => ({
        text: (btn.textContent || '').replace(/\s+/g, ' ').trim(),
        active: btn.classList.contains('is-active')
    })).filter((t) => t.text);

    return {
        phrases,
        main: phrases[0] ? phrases[0].main : '',
        sub: phrases[0] ? phrases[0].sub : '',
        tokens
    };
}

function wrapCanvasTextLines(ctx, text, maxWidth, maxLines = 3) {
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
                const rest = words.slice(i).join(' ');
                lines.push(truncateCanvasText(ctx, rest, maxWidth));
                return lines;
            }
        }
    }
    if (current) lines.push(truncateCanvasText(ctx, current, maxWidth));
    return lines.slice(0, maxLines);
}

/** Version 1 (Live Website Card): hero text above centered live globe (or 2D World Map when shared from #map-overlay), MapToPoster top/bottom fading, supporting text below, and MYTRAVELRECAP.COM footer */
function drawExactLiveWebsiteCardShare(ctx, w, h, cardId, data, capturedGlobeCanvas, useMapBackground = false) {
    const pal = getSharePosterThemePalette();
    const t = pal.theme;
    const toRgba = pal.toRgba;

    // 1. Exact website theme canvas background (clean — no grid)
    ctx.fillStyle = t.bg;
    ctx.fillRect(0, 0, w, h);

    // 2. Centered World Map band (when opened from World Map) OR Centered 3D Globe (when opened from Globe Map / cards)
    if (useMapBackground && capturedGlobeCanvas && capturedGlobeCanvas.width > 0) {
        const bandTop = 445;
        const bandH = 850;
        const srcAspect = capturedGlobeCanvas.width / Math.max(1, capturedGlobeCanvas.height);
        const dstAspect = w / bandH;
        let drawW = w;
        let drawH = bandH;
        if (srcAspect > dstAspect) {
            drawH = bandH;
            drawW = bandH * srcAspect;
        } else {
            drawW = w;
            drawH = w / srcAspect;
        }
        const dx = Math.round((w - drawW) / 2);
        const dy = Math.round(bandTop + (bandH - drawH) / 2);

        ctx.save();
        ctx.beginPath();
        ctx.rect(0, bandTop, w, bandH);
        ctx.clip();
        ctx.globalAlpha = t.isDark ? 0.94 : 0.92;
        ctx.drawImage(capturedGlobeCanvas, dx, dy, drawW, drawH);

        // Soft vertical edge blends so the world map melts cleanly into the card canvas
        const edgeH = 140;
        const topBlend = ctx.createLinearGradient(0, bandTop, 0, bandTop + edgeH);
        topBlend.addColorStop(0, toRgba(t.bg, 1));
        topBlend.addColorStop(1, toRgba(t.bg, 0));
        ctx.fillStyle = topBlend;
        ctx.fillRect(0, bandTop, w, edgeH);

        const botBlend = ctx.createLinearGradient(0, bandTop + bandH - edgeH, 0, bandTop + bandH);
        botBlend.addColorStop(0, toRgba(t.bg, 0));
        botBlend.addColorStop(1, toRgba(t.bg, 1));
        ctx.fillStyle = botBlend;
        ctx.fillRect(0, bandTop + bandH - edgeH, w, edgeH);
        ctx.restore();
    } else {
        const globeDrawSize = Math.round(w * 0.94);
        const globeCenterY = 895;
        const gx = Math.round((w - globeDrawSize) / 2);
        const gy = Math.round(globeCenterY - globeDrawSize / 2);
        if (capturedGlobeCanvas && capturedGlobeCanvas.width > 0) {
            ctx.save();
            ctx.globalAlpha = t.isDark ? 0.96 : 0.94;
            ctx.drawImage(capturedGlobeCanvas, gx, gy, globeDrawSize, globeDrawSize);
            ctx.restore();
        } else {
            ctx.save();
            const r = Math.round(w * 0.315);
            ctx.fillStyle = toRgba(t.water || t.bg, 0.85);
            ctx.strokeStyle = toRgba(t.road_primary || t.text, 0.48);
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(w * 0.5, globeCenterY, r, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.restore();
        }
    }

    // 3. Signature MapToPoster top & bottom vertical fade gradients (matching the 3rd poster!)
    const fadeHex = t.gradient_color || t.bg;
    if (window.MapPosterEngine && typeof window.MapPosterEngine.drawPosterFadeGradients === 'function') {
        window.MapPosterEngine.drawPosterFadeGradients(ctx, fadeHex, w, h, 0.25, 0.34);
    } else {
        const topH = Math.round(h * 0.25);
        const topGrad = ctx.createLinearGradient(0, 0, 0, topH);
        topGrad.addColorStop(0, toRgba(fadeHex, 1));
        topGrad.addColorStop(0.55, toRgba(fadeHex, 0.72));
        topGrad.addColorStop(1, toRgba(fadeHex, 0));
        ctx.fillStyle = topGrad;
        ctx.fillRect(0, 0, w, topH);

        const bottomH = Math.round(h * 0.34);
        const botGrad = ctx.createLinearGradient(0, h - bottomH, 0, h);
        botGrad.addColorStop(0, toRgba(fadeHex, 0));
        botGrad.addColorStop(0.42, toRgba(fadeHex, 0.78));
        botGrad.addColorStop(0.85, toRgba(fadeHex, 0.98));
        botGrad.addColorStop(1, toRgba(fadeHex, 1));
        ctx.fillStyle = botGrad;
        ctx.fillRect(0, h - bottomH, w, bottomH);
    }

    // Helper for drawing crisp shadowed live-card text
    const shadowCol = t.isDark ? 'rgba(0, 0, 0, 0.36)' : 'rgba(255, 255, 255, 0.55)';
    const drawLines = (lines, startY, lineHeight, font, color, centerX = w * 0.5) => {
        ctx.save();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = font;
        ctx.fillStyle = color;
        ctx.shadowColor = shadowCol;
        ctx.shadowBlur = t.isDark ? 14 : 8;
        ctx.shadowOffsetY = t.isDark ? 3 : 1;
        lines.forEach((ln, idx) => {
            ctx.fillText(ln, centerX, startY + idx * lineHeight);
        });
        ctx.restore();
        return startY + lines.length * lineHeight;
    };

    const drawKineticFooter = (narrative, startY) => {
        let curY = startY;
        const phraseList = (narrative.phrases && narrative.phrases.length > 0)
            ? narrative.phrases
            : ((narrative.main || narrative.sub) ? [{ main: narrative.main, sub: narrative.sub }] : []);
        const isMulti = phraseList.length > 1;
        const mainSize = isMulti ? 36 : 42;
        const mainLH = isMulti ? 46 : 54;
        const subSize = isMulti ? 27 : 31;
        const subLH = isMulti ? 36 : 40;

        phraseList.forEach((ph, idx) => {
            if (idx > 0) curY += 22;
            if (ph.main) {
                ctx.font = `700 ${mainSize}px "Bricolage Grotesque", "DM Sans", sans-serif`;
                const mainLines = wrapCanvasTextLines(ctx, ph.main, w - 130, 2);
                curY = drawLines(mainLines, curY, mainLH, ctx.font, idx === 0 ? pal.accent : pal.ink);
            }
            if (ph.sub) {
                ctx.font = `500 ${subSize}px "DM Sans", sans-serif`;
                const subLines = wrapCanvasTextLines(ctx, ph.sub, w - 150, 2);
                curY = drawLines(subLines, curY + 4, subLH, ctx.font, pal.inkMuted);
            }
        });
        if (narrative.tokens && narrative.tokens.length > 0) {
            const tokenStrs = narrative.tokens.slice(0, 12).map((tk) => tk.text);
            const row1 = tokenStrs.slice(0, 4).join('   ·   ');
            const row2 = tokenStrs.slice(4, 8).join('   ·   ');
            const row3 = tokenStrs.slice(8, 12).join('   ·   ');
            const rows = [row1, row2, row3].filter(Boolean);
            drawLines(rows, curY + 22, 44, '600 26px "JetBrains Mono", monospace', pal.inkMuted);
        }
    };

    const maxTextW = w - 120;
    const belowGlobeY = 1315;

    switch (cardId) {
        case 'distance': {
            const kicker = readCleanDomText('mobile-recap-title', `${data.subtitle} Travel Recap`);
            const hero = readCleanDomText('stat-distance', `${data.totalKm.toLocaleString()} km`);
            const lead = readCleanDomText('stat-distance-subtitle', `You've been on quite the journey across the Earth.`);
            const narrative = readKineticNarrativeDom('distance-interactive-visual');

            // TOP (above globe): kicker + hero stat
            drawLines([kicker.toUpperCase()], 160, 42, '700 30px "JetBrains Mono", monospace', pal.accent);
            const heroSize = hero.length > 10 ? 128 : 168;
            ctx.font = `800 ${heroSize}px "Bricolage Grotesque", "DM Sans", sans-serif`;
            const heroLines = wrapCanvasTextLines(ctx, hero, maxTextW, 2);
            drawLines(heroLines, heroLines.length > 1 ? 265 : 315, heroSize * 1.04, ctx.font, pal.ink);

            // BOTTOM (below globe): lead copy + both highlight statements
            ctx.font = '600 40px "DM Sans", sans-serif';
            const leadLines = wrapCanvasTextLines(ctx, lead, maxTextW - 30, 2);
            const afterLeadY = drawLines(leadLines, belowGlobeY, 52, ctx.font, pal.ink);
            drawKineticFooter(narrative, afterLeadY + 38);
            break;
        }
        case 'places': {
            const hero = readCleanDomText('stat-places', `${data.uniquePlacesCount.toLocaleString()} unique places`);
            const countriesLine = readCleanDomText('stat-countries-text', `across ${data.countriesCount} countries`);
            const narrative = readKineticNarrativeDom('places-interactive-visual');

            // TOP (above globe): hero places + countries line
            const heroSize = hero.length > 16 ? 102 : 128;
            ctx.font = `800 ${heroSize}px "Bricolage Grotesque", "DM Sans", sans-serif`;
            const heroLines = wrapCanvasTextLines(ctx, hero, maxTextW, 2);
            const afterHeroY = drawLines(heroLines, heroLines.length > 1 ? 205 : 260, heroSize * 1.06, ctx.font, pal.ink);

            ctx.font = '700 50px "DM Sans", sans-serif';
            const subLines = wrapCanvasTextLines(ctx, countriesLine, maxTextW, 1);
            drawLines(subLines, Math.min(445, afterHeroY + 20), 60, ctx.font, pal.accent);

            // BOTTOM (below globe): territory readout + country cloud
            drawKineticFooter(narrative, belowGlobeY + 35);
            break;
        }
        case 'visits': {
            const hero = readCleanDomText('stat-visits', `${data.totalVisits.toLocaleString()}`);
            const lead = 'arrivals & check-ins stamped across your journey';
            const narrative = readKineticNarrativeDom('visits-interactive-visual');

            // TOP (above globe): massive visits hero + lead
            const heroSize = hero.length > 7 ? 148 : 186;
            drawLines([hero], 245, heroSize * 1.04, `800 ${heroSize}px "Bricolage Grotesque", "DM Sans", sans-serif`, pal.ink);

            ctx.font = '600 40px "DM Sans", sans-serif';
            const leadLines = wrapCanvasTextLines(ctx, lead, maxTextW - 40, 2);
            drawLines(leadLines, 395, 52, ctx.font, pal.accent);

            // BOTTOM (below globe): both highlight statements
            drawKineticFooter(narrative, belowGlobeY + 45);
            break;
        }
        case 'time': {
            const movingVal = readCleanDomText('stat-time-moving', `${Math.round((data.movingHours || 0) / 24)}`);
            const movingUnit = readCleanDomText('stat-time-moving-unit', 'days');
            const restVal = readCleanDomText('stat-time-stationary', `${Math.round((data.stationaryHours || 0) / 24)}`);
            const restUnit = readCleanDomText('stat-time-stationary-unit', 'days');
            const narrative = readKineticNarrativeDom('time-interactive-visual');

            // TOP (above globe): moving & at-rest hero stats side-by-side
            drawLines([movingVal], 260, 148, '800 144px "Bricolage Grotesque", "DM Sans", sans-serif', pal.accent, w * 0.28);
            drawLines([`${movingUnit} on the move`], 372, 48, '600 36px "DM Sans", sans-serif', pal.ink, w * 0.28);

            drawLines([restVal], 260, 148, '800 144px "Bricolage Grotesque", "DM Sans", sans-serif', pal.ink, w * 0.72);
            drawLines([`${restUnit} at rest`], 372, 48, '600 36px "DM Sans", sans-serif', pal.inkMuted, w * 0.72);

            // BOTTOM (below globe): both highlight statements
            drawKineticFooter(narrative, belowGlobeY + 45);
            break;
        }
        case 'transport': {
            // TOP (above globe): hero title + subtitle
            drawLines(['By land, sea & sky'], 240, 88, '800 84px "Bricolage Grotesque", "DM Sans", sans-serif', pal.ink);
            drawLines(['How you moved across the world'], 345, 52, '600 40px "DM Sans", sans-serif', pal.accent);

            // BOTTOM (below globe): compact 2-column transport breakdown
            const gridEl = document.getElementById('stat-transport-grid');
            const domItems = gridEl
                ? Array.from(gridEl.querySelectorAll('.transport-manifest-item')).slice(0, 4).map((item) => ({
                    label: readCleanDomText(item.querySelector('.transport-manifest-head span'), ''),
                    value: readCleanDomText(item.querySelector('.transport-value'), ''),
                    sub: readCleanDomText(item.querySelector('.transport-sublabel'), '')
                })).filter((it) => it.label || it.value)
                : [];

            const items = domItems.length > 0
                ? domItems
                : (data.transportRows || []).slice(0, 4).map((r) => ({
                    label: r.label,
                    value: `${r.km.toLocaleString()} km`,
                    sub: `${r.trips.toLocaleString()} trips`
                }));

            const cols = items.length <= 2 ? 1 : 2;
            const colCenters = cols === 1 ? [w * 0.5] : [w * 0.29, w * 0.71];
            const startY = belowGlobeY + 15;
            const rowHeight = items.length > 2 ? 205 : 210;

            items.forEach((it, idx) => {
                const col = idx % cols;
                const row = Math.floor(idx / cols);
                const cx = colCenters[col];
                const cy = startY + row * rowHeight;
                const cellMaxW = cols === 1 ? maxTextW : (w * 0.42);

                ctx.save();
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.shadowColor = shadowCol;
                ctx.shadowBlur = t.isDark ? 12 : 6;

                ctx.fillStyle = pal.accent;
                ctx.font = '700 25px "JetBrains Mono", monospace';
                ctx.fillText(truncateCanvasText(ctx, (it.label || '').toUpperCase(), cellMaxW), cx, cy);

                ctx.fillStyle = pal.ink;
                ctx.font = '800 54px "Bricolage Grotesque", "DM Sans", sans-serif';
                ctx.fillText(truncateCanvasText(ctx, it.value || '', cellMaxW), cx, cy + 52);

                if (it.sub) {
                    ctx.fillStyle = pal.inkMuted;
                    ctx.font = '500 24px "DM Sans", sans-serif';
                    ctx.fillText(truncateCanvasText(ctx, it.sub, cellMaxW), cx, cy + 100);
                }
                ctx.restore();
            });
            break;
        }
        case 'top_places': {
            // TOP (above globe): hero title + subtitle
            drawLines(['Your favorite anchors'], 240, 88, '800 84px "Bricolage Grotesque", "DM Sans", sans-serif', pal.ink);
            drawLines(['The places you returned to most'], 345, 52, '600 40px "DM Sans", sans-serif', pal.accent);

            // BOTTOM (below globe): top 3 favorite places
            const gridEl = document.getElementById('stat-top-places-grid');
            const domRows = gridEl
                ? Array.from(gridEl.querySelectorAll('.place-gazetteer-row')).slice(0, 3).map((row) => {
                    const detailsText = readCleanDomText(row.querySelector('.place-details'), '');
                    return {
                        name: readCleanDomText(row.querySelector('.place-name'), ''),
                        countLine: readCleanDomText(row.querySelector('.place-count-inline'), ''),
                        details: detailsText && detailsText !== 'Loading…' ? detailsText : ''
                    };
                }).filter((r) => r.name)
                : [];

            const rows = domRows.length > 0
                ? domRows
                : (data.topPlaces || []).slice(0, 3).map((p) => ({
                    name: p.name,
                    countLine: `${p.count.toLocaleString()} visits${p.country ? ` · ${p.country}` : ''}`,
                    details: ''
                }));

            let curY = belowGlobeY + 15;
            rows.forEach((row, idx) => {
                ctx.font = '800 52px "Bricolage Grotesque", "DM Sans", sans-serif';
                const nameText = truncateCanvasText(ctx, row.name, maxTextW - 20);
                curY = drawLines([nameText], curY, 60, ctx.font, idx === 0 ? pal.accent : pal.ink);
                if (row.countLine) {
                    curY = drawLines([truncateCanvasText(ctx, row.countLine, maxTextW)], curY + 2, 42, '600 30px "DM Sans", sans-serif', pal.inkMuted);
                }
                curY += 38;
            });
            break;
        }
        case 'records': {
            const driveVal = readCleanDomText('stat-longest-drive', `${data.longestDriveKm} km`);
            const driveDate = readCleanDomText('stat-longest-drive-date', '');
            const walkVal = readCleanDomText('stat-longest-walk', `${data.longestWalkKm} km`);
            const walkDate = readCleanDomText('stat-longest-walk-date', '');
            const narrative = readKineticNarrativeDom('records-interactive-visual');

            // TOP (above globe): title + 2 endurance records side-by-side
            drawLines(['Endurance across terrain'], 185, 80, '800 72px "Bricolage Grotesque", "DM Sans", sans-serif', pal.ink);

            drawLines(['Longest single drive'], 285, 42, '700 30px "DM Sans", sans-serif', pal.accent, w * 0.28);
            drawLines([truncateCanvasText(ctx, driveVal, w * 0.42)], 365, 96, '800 88px "Bricolage Grotesque", "DM Sans", sans-serif', pal.ink, w * 0.28);
            if (driveDate) {
                drawLines([driveDate], 430, 32, '600 24px "JetBrains Mono", monospace', pal.inkMuted, w * 0.28);
            }

            drawLines(['Longest single walk'], 285, 42, '700 30px "DM Sans", sans-serif', pal.accent, w * 0.72);
            drawLines([truncateCanvasText(ctx, walkVal, w * 0.42)], 365, 96, '800 88px "Bricolage Grotesque", "DM Sans", sans-serif', pal.ink, w * 0.72);
            if (walkDate) {
                drawLines([walkDate], 430, 32, '600 24px "JetBrains Mono", monospace', pal.inkMuted, w * 0.72);
            }

            // BOTTOM (below globe): both highlight statements
            drawKineticFooter(narrative, belowGlobeY + 45);
            break;
        }
        case 'eco': {
            const hero = readCleanDomText('stat-eco-co2', `${data.savedCo2Kg.toLocaleString()} kg CO₂ saved`);
            const lead = readCleanDomText('stat-eco-trees', `Equivalent to ${data.treesEquiv.toLocaleString()} trees absorbing carbon for a year`);
            const narrative = readKineticNarrativeDom('eco-interactive-visual');

            // TOP (above globe): CO2 saved hero + trees equivalent
            const heroSize = hero.length > 14 ? 104 : 132;
            ctx.font = `800 ${heroSize}px "Bricolage Grotesque", "DM Sans", sans-serif`;
            const heroLines = wrapCanvasTextLines(ctx, hero, maxTextW, 2);
            const afterHeroY = drawLines(heroLines, heroLines.length > 1 ? 205 : 255, heroSize * 1.06, ctx.font, pal.ink);

            ctx.font = '600 36px "DM Sans", sans-serif';
            const leadLines = wrapCanvasTextLines(ctx, lead, maxTextW - 40, 2);
            drawLines(leadLines, Math.min(415, afterHeroY + 22), 48, ctx.font, pal.accent);

            // BOTTOM (below globe): both eco highlight statements
            drawKineticFooter(narrative, belowGlobeY + 45);
            break;
        }
        case 'lifetime': {
            const dist = readCleanDomText('all-time-distance', `${data.totalKm.toLocaleString()} km`);
            const visits = readCleanDomText('all-time-visits', `${data.totalVisits.toLocaleString()}`);
            const countries = readCleanDomText('all-time-countries', `${data.countriesCount}`);
            const narrative = readKineticNarrativeDom('lifetime-interactive-visual');

            // TOP (above globe): title + 3 lifetime hero stats in a clean 3-column row
            drawLines(['Lifetime World Archive'], 195, 82, '800 74px "Bricolage Grotesque", "DM Sans", sans-serif', pal.ink);

            const cols = [
                { val: dist, lbl: 'Total distance', color: pal.ink, x: w * 0.21 },
                { val: visits, lbl: 'Total visits', color: pal.accent, x: w * 0.53 },
                { val: countries, lbl: 'Countries', color: pal.ink, x: w * 0.82 }
            ];
            cols.forEach((col) => {
                ctx.font = '800 66px "Bricolage Grotesque", "DM Sans", sans-serif';
                drawLines([truncateCanvasText(ctx, col.val, w * 0.3)], 335, 74, ctx.font, col.color, col.x);
                drawLines([col.lbl], 405, 36, '600 28px "DM Sans", sans-serif', pal.inkMuted, col.x);
            });

            // BOTTOM (below globe): lifetime year timeline readout & tokens
            drawKineticFooter(narrative, belowGlobeY + 40);
            break;
        }
        case 'trips': {
            const tripsList = (window.TripExplorer && typeof window.TripExplorer.getTripsForYear === 'function')
                ? window.TripExplorer.getTripsForYear(sharePreviewState.mode === 'year' ? selectedYear : null)
                : (allTrips || []);
            const countText = `${tripsList.length} ${tripsList.length === 1 ? 'Trip' : 'Trips'}`;
            const totalTripsKm = tripsList.reduce((s, t) => s + (t.totalDistanceKm || 0), 0);

            drawLines([countText], 230, 140, '800 132px "Bricolage Grotesque", "DM Sans", sans-serif', pal.ink);
            drawLines([`${totalTripsKm.toLocaleString()} km mapped across your journeys`], 360, 46, '600 34px "DM Sans", sans-serif', pal.accent);

            let curY = belowGlobeY + 10;
            tripsList.slice(0, 4).forEach((t, idx) => {
                const em = window.TripExplorer ? window.TripExplorer.getTripModeEmojis(t, 2).join(' ') : '';
                ctx.font = '800 42px "Bricolage Grotesque", "DM Sans", sans-serif';
                curY = drawLines([truncateCanvasText(ctx, t.title, maxTextW - 20)], curY, 52, ctx.font, idx === 0 ? pal.accent : pal.ink);
                const metaLine = `${t.durationDays}d · ${Math.round(t.totalDistanceKm || 0).toLocaleString()} km ${em}`.trim();
                curY = drawLines([truncateCanvasText(ctx, metaLine, maxTextW)], curY + 2, 36, '600 26px "JetBrains Mono", monospace', pal.inkMuted);
                curY += 24;
            });
            break;
        }
        case 'summary':
        default: {
            const pct = readCleanDomText('world-percentage', `${data.tripsDisplay}`);
            const label = readCleanDomText('world-percentage-label', 'Trips Around Earth');
            const desc = readCleanDomText('travel-description', `${data.totalKm.toLocaleString()} km across ${data.countriesCount} countries.`);
            const narrative = readKineticNarrativeDom('summary-interactive-visual');

            // TOP (above globe): title + massive trips around Earth stat
            drawLines(['Around the Earth'], 165, 80, '800 72px "Bricolage Grotesque", "DM Sans", sans-serif', pal.ink);
            drawLines([pct], 305, 160, '800 156px "Bricolage Grotesque", "DM Sans", sans-serif', pal.accent);
            drawLines([label], 425, 52, '700 44px "DM Sans", sans-serif', pal.ink);

            // BOTTOM (below globe): travel description + orbital lap narrative
            ctx.font = '500 36px "DM Sans", sans-serif';
            const descLines = wrapCanvasTextLines(ctx, desc, maxTextW - 30, 3);
            const afterDescY = drawLines(descLines, belowGlobeY, 48, ctx.font, pal.inkMuted);
            drawKineticFooter(narrative, afterDescY + 36);
            break;
        }
    }

    // 4. Bottom branding wordmark — identical to the other shareable posters
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = pal.inkMuted;
    ctx.font = '600 24px "JetBrains Mono", monospace';
    ctx.fillText('MYTRAVELRECAP.COM', w * 0.5, h - 105);
    ctx.restore();
}

/** Version 2 (Card View): editorial card edition with centered 3D globe (or full-bleed World Map when shared from #map-overlay) */
function drawSingleCardViewShare(ctx, w, h, cardId, data, capturedGlobeCanvas, useMapBackground = false) {
    const pal = getSharePosterThemePalette();
    const t = pal.theme;
    const toRgba = pal.toRgba;
    const meta = getSingleCardShareMeta(cardId, data);

    // 1. Live theme canvas background (clean — no grid)
    ctx.fillStyle = t.bg;
    ctx.fillRect(0, 0, w, h);

    // 2. Full-bleed World Map backdrop (when opened from World Map) OR Editorial side-framed 3D Globe (Globe Map / cards)
    if (useMapBackground && capturedGlobeCanvas && capturedGlobeCanvas.width > 0) {
        const srcAspect = capturedGlobeCanvas.width / Math.max(1, capturedGlobeCanvas.height);
        const dstAspect = w / h;
        let drawW = w;
        let drawH = h;
        if (srcAspect > dstAspect) {
            drawH = h;
            drawW = h * srcAspect;
        } else {
            drawW = w;
            drawH = w / srcAspect;
        }
        const dx = Math.round((w - drawW) / 2);
        const dy = Math.round((h - drawH) / 2);
        ctx.save();
        ctx.globalAlpha = t.isDark ? 0.54 : 0.46;
        ctx.drawImage(capturedGlobeCanvas, dx, dy, drawW, drawH);
        ctx.restore();
    } else {
        const globeDrawSize = Math.round(w * 1.48);
        const gx = Math.round(w * 0.14);
        const gy = Math.round((h - globeDrawSize) * 0.5);
        if (capturedGlobeCanvas && capturedGlobeCanvas.width > 0) {
            ctx.save();
            ctx.globalAlpha = t.isDark ? 0.68 : 0.62;
            ctx.drawImage(capturedGlobeCanvas, gx, gy, globeDrawSize, globeDrawSize);
            ctx.restore();
        } else {
            ctx.save();
            const r = Math.round(w * 0.5);
            const cx = Math.round(w * 0.88);
            const cy = h * 0.5;
            ctx.fillStyle = toRgba(t.water || t.bg, 0.65);
            ctx.strokeStyle = toRgba(t.road_primary || t.text, 0.42);
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(cx, cy, r, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.restore();
        }
    }

    // 3. Signature MapToPoster top & bottom vertical fade gradients (matching the 3rd poster!)
    const fadeHex = t.gradient_color || t.bg;
    if (window.MapPosterEngine && typeof window.MapPosterEngine.drawPosterFadeGradients === 'function') {
        window.MapPosterEngine.drawPosterFadeGradients(ctx, fadeHex, w, h, 0.26, 0.32);
    } else {
        const topH = Math.round(h * 0.26);
        const topGrad = ctx.createLinearGradient(0, 0, 0, topH);
        topGrad.addColorStop(0, toRgba(fadeHex, 1));
        topGrad.addColorStop(0.55, toRgba(fadeHex, 0.72));
        topGrad.addColorStop(1, toRgba(fadeHex, 0));
        ctx.fillStyle = topGrad;
        ctx.fillRect(0, 0, w, topH);

        const bottomH = Math.round(h * 0.32);
        const botGrad = ctx.createLinearGradient(0, h - bottomH, 0, h);
        botGrad.addColorStop(0, toRgba(fadeHex, 0));
        botGrad.addColorStop(0.42, toRgba(fadeHex, 0.78));
        botGrad.addColorStop(0.85, toRgba(fadeHex, 0.98));
        botGrad.addColorStop(1, toRgba(fadeHex, 1));
        ctx.fillStyle = botGrad;
        ctx.fillRect(0, h - bottomH, w, bottomH);
    }

    // 4. Monumental Card Typography (ONLY this card's stats!)
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Top kicker
    ctx.fillStyle = pal.accent;
    ctx.font = '700 32px "JetBrains Mono", monospace';
    ctx.fillText(meta.kicker.toUpperCase(), w * 0.5, 220);

    if (meta.splitStats) {
        let curY = meta.sectionTitle ? 620 : 720;
        if (meta.sectionTitle) {
            ctx.fillStyle = pal.ink;
            ctx.font = '800 68px "Bricolage Grotesque", "DM Sans", sans-serif';
            ctx.fillText(truncateCanvasText(ctx, meta.sectionTitle, w - 120), w * 0.5, 430);
        }
        meta.splitStats.forEach((st, idx) => {
            const y = curY + idx * 360;
            ctx.fillStyle = idx === 0 ? pal.accent : pal.ink;
            ctx.font = '800 132px "Bricolage Grotesque", "DM Sans", sans-serif';
            ctx.fillText(truncateCanvasText(ctx, st.value, w - 110), w * 0.5, y);
            ctx.fillStyle = pal.inkMuted;
            ctx.font = '600 42px "DM Sans", sans-serif';
            ctx.fillText(st.label, w * 0.5, y + 104);
        });
    } else if (meta.tripleStats) {
        ctx.fillStyle = pal.ink;
        ctx.font = '800 72px "Bricolage Grotesque", "DM Sans", sans-serif';
        ctx.fillText(meta.sectionTitle || 'Lifetime World Archive', w * 0.5, 420);
        meta.tripleStats.forEach((st, idx) => {
            const y = 680 + idx * 300;
            ctx.fillStyle = idx === 1 ? pal.accent : pal.ink;
            ctx.font = '800 120px "Bricolage Grotesque", "DM Sans", sans-serif';
            ctx.fillText(truncateCanvasText(ctx, st.value, w - 110), w * 0.5, y);
            ctx.fillStyle = pal.inkMuted;
            ctx.font = '600 38px "DM Sans", sans-serif';
            ctx.fillText(st.label, w * 0.5, y + 88);
        });
    } else if (meta.rows) {
        ctx.fillStyle = pal.ink;
        ctx.font = '800 74px "Bricolage Grotesque", "DM Sans", sans-serif';
        ctx.fillText(truncateCanvasText(ctx, meta.sectionTitle || '', w - 120), w * 0.5, 420);

        const rowStartY = 640;
        const rowGap = 245;
        meta.rows.forEach((row, idx) => {
            const y = rowStartY + idx * rowGap;
            ctx.fillStyle = idx === 0 ? pal.accent : pal.ink;
            ctx.font = '800 76px "Bricolage Grotesque", "DM Sans", sans-serif';
            ctx.fillText(truncateCanvasText(ctx, row.value, w - 120), w * 0.5, y);

            ctx.fillStyle = pal.ink;
            ctx.font = '700 42px "DM Sans", sans-serif';
            ctx.fillText(truncateCanvasText(ctx, row.primary, w - 140), w * 0.5, y + 66);

            if (row.meta) {
                ctx.fillStyle = pal.inkMuted;
                ctx.font = '600 28px "JetBrains Mono", monospace';
                ctx.fillText(truncateCanvasText(ctx, row.meta, w - 160), w * 0.5, y + 114);
            }
        });
    } else {
        // Monumental single-stat hero centerpiece
        const heroFontSize = meta.heroValue.length > 9 ? 142 : 186;
        ctx.fillStyle = pal.ink;
        ctx.font = `800 ${heroFontSize}px "Bricolage Grotesque", "DM Sans", sans-serif`;
        ctx.fillText(truncateCanvasText(ctx, meta.heroValue, w - 100), w * 0.5, meta.heroUnit ? 850 : 900);

        let nextY = meta.heroUnit ? 985 : 1035;
        if (meta.heroUnit) {
            ctx.fillStyle = pal.accent;
            ctx.font = '800 66px "Bricolage Grotesque", "DM Sans", sans-serif';
            ctx.fillText(meta.heroUnit, w * 0.5, nextY);
            nextY += 96;
        }
        if (meta.heroSub) {
            ctx.fillStyle = pal.inkMuted;
            ctx.font = '600 42px "DM Sans", sans-serif';
            ctx.fillText(truncateCanvasText(ctx, meta.heroSub, w - 140), w * 0.5, nextY);
            nextY += 92;
        }
        if (meta.listItems && meta.listItems.length > 0) {
            ctx.fillStyle = pal.accent;
            ctx.font = '600 30px "JetBrains Mono", monospace';
            const line1 = meta.listItems.slice(0, 4).join('  ·  ');
            const line2 = meta.listItems.slice(4, 8).join('  ·  ');
            ctx.fillText(truncateCanvasText(ctx, line1, w - 130), w * 0.5, nextY + 26);
            if (line2) {
                ctx.fillText(truncateCanvasText(ctx, line2, w - 130), w * 0.5, nextY + 74);
            }
        }
    }

    // Quiet footer wordmark
    ctx.fillStyle = pal.inkMuted;
    ctx.font = '600 24px "JetBrains Mono", monospace';
    ctx.fillText('MYTRAVELRECAP.COM', w * 0.5, h - 115);
    ctx.restore();
}

/** Version 3 (Map Poster): full MapToPoster cartographic poster tailored specifically to that single card's stats */
async function drawSingleCardPosterShare(canvas, cardId, data, mode) {
    if (!countryGeoJSONCache && typeof loadCountryGeoJSON === 'function') {
        try { await loadCountryGeoJSON(); } catch (_) { /* continue gracefully */ }
    }
    const meta = getSingleCardShareMeta(cardId, data);
    const themeId = typeof getActiveMapPosterThemeId === 'function'
        ? getActiveMapPosterThemeId()
        : (window.MapPosterEngine ? window.MapPosterEngine.DEFAULT_MAP_POSTER_THEME : 'midnight_blue');
    const useOverall = mode === 'overall' || cardId === 'lifetime';
    const locs = useOverall
        ? allLocations
        : allLocations.filter((l) => l.startTime && selectedYear && new Date(l.startTime).getFullYear() === parseInt(selectedYear, 10));

    if (window.MapPosterEngine) {
        window.MapPosterEngine.renderWorldMapPoster(canvas, {
            themeId,
            worldGeoJSON: countryGeoJSONCache,
            visitedCountries: data.countriesList || [],
            locations: locs.length > 0 ? locs : allLocations,
            totalKm: data.totalKm,
            isPosterLayout: true,
            showRoutes: cardId !== 'places',
            showGraticule: false,
            kicker: meta.kicker,
            title: meta.posterTitle,
            subtitle: meta.posterSubtitle,
            coords: 'MYTRAVELRECAP.COM'
        });
    } else {
        const ctx = canvas.getContext('2d');
        if (ctx) drawSingleCardViewShare(ctx, canvas.width, canvas.height, cardId, data, null);
    }
}

async function renderSingleCardVersionBlob(cardId, versionId, mode, data, capturedVisual) {
    const storyCanvas = document.createElement('canvas');
    storyCanvas.width = SHARE_IMAGE_WIDTH;
    storyCanvas.height = SHARE_IMAGE_HEIGHT;
    const storyCtx = storyCanvas.getContext('2d', { willReadFrequently: true });
    if (!storyCtx) throw new Error('Share canvas unavailable.');

    const useMapBackground = Boolean(capturedVisual && capturedVisual.useMapBackground);
    if (versionId === 'poster_view') {
        await drawSingleCardPosterShare(storyCanvas, cardId, data, mode);
    } else if (versionId === 'live_card') {
        drawExactLiveWebsiteCardShare(
            storyCtx,
            SHARE_IMAGE_WIDTH,
            SHARE_IMAGE_HEIGHT,
            cardId,
            data,
            capturedVisual ? capturedVisual.capturedCanvas : null,
            useMapBackground
        );
    } else {
        drawSingleCardViewShare(
            storyCtx,
            SHARE_IMAGE_WIDTH,
            SHARE_IMAGE_HEIGHT,
            cardId,
            data,
            capturedVisual ? capturedVisual.capturedCanvas : null,
            useMapBackground
        );
    }

    const blob = await new Promise((resolve) => storyCanvas.toBlob(resolve, 'image/png'));
    if (!blob) throw new Error(`Could not render ${cardId} (${versionId}).`);
    const suffix = (mode === 'year' && selectedYear && cardId !== 'lifetime') ? selectedYear : 'all-time';
    return {
        blob,
        filename: `travel-recap-${suffix}-${cardId}-${versionId}.png`
    };
}

async function renderShareCardBlob(templateId, mode, data, capturedVisual) {
    const mappedCard = LEGACY_TEMPLATE_TO_STORY_CARD[templateId] || (STORY_SHARE_CARDS[templateId] ? templateId : 'summary');
    const versionId = templateId === 'map_poster' ? 'poster_view' : 'card_view';
    return renderSingleCardVersionBlob(mappedCard, versionId, mode, data, capturedVisual);
}

async function renderSingleTripShareBlob(trip, versionId) {
    if (!countryGeoJSONCache && typeof loadCountryGeoJSON === 'function') {
        try { await loadCountryGeoJSON(); } catch (_) { /* continue gracefully */ }
    }
    const theme = getSharePosterThemePalette().theme;
    const canvas = document.createElement('canvas');
    canvas.width = SHARE_IMAGE_WIDTH;
    canvas.height = SHARE_IMAGE_HEIGHT;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) throw new Error('Share canvas unavailable.');

    if (window.TripExplorer && typeof window.TripExplorer.drawTripShareCard === 'function') {
        window.TripExplorer.drawTripShareCard(ctx, SHARE_IMAGE_WIDTH, SHARE_IMAGE_HEIGHT, trip, theme, {
            geoJSON: countryGeoJSONCache,
            isPoster: versionId === 'poster_view',
            isReplay: versionId === 'trip_replay',
            progress: versionId === 'trip_replay' ? 0.68 : 1
        });
    }

    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
    if (!blob) throw new Error(`Could not render trip share card (${versionId}).`);
    const slug = String(trip.title || 'trip').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 36) || 'trip';
    return {
        blob,
        filename: `travel-recap-${trip.year || 'trip'}-${slug}-${versionId}.png`
    };
}

async function generateSharePreview(mode, options = {}) {
    const spec = STORY_SHARE_CARDS[sharePreviewState.activeCardId] || STORY_SHARE_CARDS.distance;
    const effectiveMode = spec.forceOverall ? 'overall' : (mode === 'overall' || !selectedYear ? 'overall' : 'year');
    sharePreviewState.mode = effectiveMode;
    const reqId = ++sharePreviewState.requestId;
    const softUpdate = Boolean(options.softUpdate) && Object.keys(sharePreviewState.cards || {}).length > 0;

    updateShareDialogHeading();
    renderShareTripSelector();

    const carouselEl = document.getElementById('share-carousel');
    if (softUpdate && carouselEl) {
        carouselEl.classList.add('is-updating');
    } else {
        setSharePreviewUiState('loading');
    }

    try {
        if (document.fonts && document.fonts.ready) {
            await document.fonts.ready.catch(() => {});
        }

        const selectedTrip = getSelectedShareTrip();

        // Dedicated Collectible Cards: Countries Visited, States per Country, and Digital Passport
        if (spec.isCollectionCard && window.RecapCollections) {
            const theme = getSharePosterThemePalette().theme;
            const rendered = await window.RecapCollections.renderCollectionShareBlob(
                spec.id,
                effectiveMode,
                sharePreviewState.selectedCountryKey,
                theme
            );
            if (reqId !== sharePreviewState.requestId) return;

            clearSharePreviewBlob();
            if (carouselEl) {
                carouselEl.innerHTML = '';
                carouselEl.classList.remove('is-updating');
                carouselEl.classList.remove('is-revealed');
                void carouselEl.offsetWidth;
                carouselEl.classList.add('is-revealed');
            }

            const url = URL.createObjectURL(rendered.blob);
            sharePreviewState.cards.collection_card = {
                blob: rendered.blob,
                url,
                filename: rendered.filename
            };

            if (carouselEl) {
                const slide = document.createElement('button');
                slide.type = 'button';
                slide.className = 'share-slide';
                slide.dataset.versionId = 'collection_card';
                slide.setAttribute('aria-label', `Select ${spec.label}`);

                const frame = document.createElement('div');
                frame.className = spec.id === 'digital_passport'
                    ? 'share-slide-frame is-instagram-post'
                    : 'share-slide-frame';

                const img = document.createElement('img');
                img.src = url;
                img.alt = `${spec.label} shareable card`;
                img.className = 'share-slide-img';
                frame.appendChild(img);

                slide.appendChild(frame);
                slide.addEventListener('click', () => syncSelectedShareVersion('collection_card', true));
                carouselEl.appendChild(slide);
            }

            setSharePreviewUiState('ready');
            syncSelectedShareVersion('collection_card', !softUpdate);
            return;
        }

        // Dedicated Single-Trip Share Preview: shows ONLY the user's selected trip (Live Animated Trip Replay + Static Card + Framed Poster)
        if (spec.id === 'trips' && selectedTrip && window.TripExplorer) {
            const renderedVersions = await Promise.all(
                TRIP_SHARE_VERSIONS.map(async (ver) => {
                    const res = await renderSingleTripShareBlob(selectedTrip, ver.id);
                    return { id: ver.id, label: ver.label, isAnimatedReplay: Boolean(ver.isAnimatedReplay), ...res };
                })
            );
            if (reqId !== sharePreviewState.requestId) return;

            clearSharePreviewBlob();
            if (carouselEl) {
                carouselEl.innerHTML = '';
                carouselEl.classList.remove('is-updating');
                carouselEl.classList.remove('is-revealed');
                void carouselEl.offsetWidth;
                carouselEl.classList.add('is-revealed');
            }

            let liveReplayCanvas = null;

            renderedVersions.forEach((item) => {
                const url = URL.createObjectURL(item.blob);
                sharePreviewState.cards[item.id] = {
                    blob: item.blob,
                    url,
                    filename: item.filename,
                    isAnimatedReplay: item.isAnimatedReplay,
                    tripId: selectedTrip.id
                };

                if (carouselEl) {
                    const slide = document.createElement('button');
                    slide.type = 'button';
                    slide.className = 'share-slide';
                    slide.dataset.versionId = item.id;
                    slide.setAttribute('aria-label', `Select ${item.label}`);

                    const frame = document.createElement('div');
                    frame.className = 'share-slide-frame';

                    if (item.isAnimatedReplay) {
                        const animCanvas = document.createElement('canvas');
                        animCanvas.width = 540;
                        animCanvas.height = 960;
                        animCanvas.className = 'share-replay-canvas';
                        animCanvas.setAttribute('aria-label', `${selectedTrip.title} animated trip replay`);
                        frame.appendChild(animCanvas);
                        liveReplayCanvas = animCanvas;
                    } else {
                        const img = document.createElement('img');
                        img.src = url;
                        img.alt = `${selectedTrip.title} — ${item.label}`;
                        img.className = 'share-slide-img';
                        frame.appendChild(img);
                    }

                    slide.appendChild(frame);
                    slide.addEventListener('click', () => {
                        syncSelectedShareVersion(item.id, true);
                    });
                    carouselEl.appendChild(slide);
                }
            });

            // Start live animated Trip Replay loop with moving transport emojis!
            if (liveReplayCanvas) {
                const replayCtx = liveReplayCanvas.getContext('2d');
                const theme = getSharePosterThemePalette().theme;
                const loopDurationMs = 4800;
                const holdMs = 900;
                const totalCycle = loopDurationMs + holdMs;
                const startTs = performance.now();

                const tickReplay = (now) => {
                    if (reqId !== sharePreviewState.requestId) return;
                    const elapsed = (now - startTs) % totalCycle;
                    const progress = Math.min(1, elapsed / loopDurationMs);
                    if (replayCtx) {
                        window.TripExplorer.drawTripShareCard(replayCtx, liveReplayCanvas.width, liveReplayCanvas.height, selectedTrip, theme, {
                            geoJSON: countryGeoJSONCache,
                            isReplay: true,
                            progress
                        });
                    }
                    sharePreviewState.replayRafId = requestAnimationFrame(tickReplay);
                };
                sharePreviewState.replayRafId = requestAnimationFrame(tickReplay);
            }

            setSharePreviewUiState('ready');
            syncSelectedShareVersion(sharePreviewState.selectedVersionId || 'trip_replay', !softUpdate);
            return;
        }

        const data = buildShareDataset(effectiveMode, true);
        if (!data) {
            throw new Error('No share details available yet.');
        }

        const capturedVisual = await captureOverviewVisual(effectiveMode, data);
        if (reqId !== sharePreviewState.requestId) return;

        // Render 3 swipeable versions (Website Card, Card View & Map Poster) for THIS particular card
        const renderedVersions = await Promise.all(
            SHARE_VERSIONS.map(async (ver) => {
                const res = await renderSingleCardVersionBlob(spec.id, ver.id, effectiveMode, data, capturedVisual);
                return { id: ver.id, label: ver.label, ...res };
            })
        );
        if (reqId !== sharePreviewState.requestId) return;

        clearSharePreviewBlob();
        if (carouselEl) {
            carouselEl.innerHTML = '';
            carouselEl.classList.remove('is-updating');
            carouselEl.classList.remove('is-revealed');
            void carouselEl.offsetWidth;
            carouselEl.classList.add('is-revealed');
        }

        renderedVersions.forEach((item) => {
            const url = URL.createObjectURL(item.blob);
            sharePreviewState.cards[item.id] = {
                blob: item.blob,
                url,
                filename: item.filename
            };

            if (carouselEl) {
                const slide = document.createElement('button');
                slide.type = 'button';
                slide.className = 'share-slide';
                slide.dataset.versionId = item.id;
                slide.setAttribute('aria-label', `Select ${item.label}`);

                const frame = document.createElement('div');
                frame.className = 'share-slide-frame';

                const img = document.createElement('img');
                img.src = url;
                img.alt = `${spec.label} — ${item.label}`;
                img.className = 'share-slide-img';
                frame.appendChild(img);

                slide.appendChild(frame);
                slide.addEventListener('click', () => {
                    syncSelectedShareVersion(item.id, true);
                });
                carouselEl.appendChild(slide);
            }
        });

        setSharePreviewUiState('ready');
        syncSelectedShareVersion(sharePreviewState.selectedVersionId || 'live_card', !softUpdate);
    } catch (error) {
        if (reqId !== sharePreviewState.requestId) return;
        if (carouselEl) carouselEl.classList.remove('is-updating');
        timelineUtils.Logger.error('Error generating share preview:', error);
        setSharePreviewUiState('error', 'Could not generate preview. Please try again.');
    }
}

async function resolveActiveShareExportBlob() {
    const activeCard = getSelectedShareCard();
    if (!activeCard || !activeCard.blob) return null;

    if (activeCard.isAnimatedReplay && window.TripExplorer && typeof window.TripExplorer.recordTripReplayVideo === 'function') {
        const trip = getSelectedShareTrip();
        if (trip) {
            try {
                showShareToast('Rendering trip replay…', 'info');
                const theme = getSharePosterThemePalette().theme;
                const res = await window.TripExplorer.recordTripReplayVideo(trip, theme);
                if (res && res.blob) {
                    const baseName = (activeCard.filename || 'trip-replay.png').replace(/\.png$/i, '');
                    return {
                        blob: res.blob,
                        filename: `${baseName}.${res.ext || 'webm'}`,
                        mime: res.mime || res.blob.type || 'video/webm',
                        isVideo: res.ext !== 'png'
                    };
                }
            } catch (err) {
                timelineUtils.Logger.warn('Video replay capture failed, falling back to PNG', err);
            }
        }
    }

    return {
        blob: activeCard.blob,
        filename: activeCard.filename || `travel-recap-${sharePreviewState.mode}.png`,
        mime: activeCard.blob.type || 'image/png',
        isVideo: false
    };
}

let nativeShareBlockedByEnvironment = false;

function canUseNativeFileShare(blob, filename) {
    if (nativeShareBlockedByEnvironment) return false;
    if (!blob || typeof navigator === 'undefined' || typeof navigator.share !== 'function' || typeof navigator.canShare !== 'function') {
        return false;
    }
    try {
        const policy = document.permissionsPolicy || document.featurePolicy;
        if (policy && typeof policy.allowsFeature === 'function') {
            if (!policy.allowsFeature('web-share')) return false;
        } else if (typeof window !== 'undefined' && window.self !== window.top) {
            // Embedded cross-origin iframes reject navigator.share() with NotAllowedError when web-share is not granted
            return false;
        }
    } catch (_) {
        if (typeof window !== 'undefined' && window.self !== window.top) return false;
    }
    try {
        const testFile = new File([blob], filename || 'travel-recap.png', {
            type: blob.type || 'image/png'
        });
        return Boolean(navigator.canShare({ files: [testFile] }));
    } catch (_) {
        return false;
    }
}

function getAppShareUrl() {
    try {
        if (typeof window !== 'undefined' && window.location && /^https?:$/i.test(window.location.protocol)) {
            return `${window.location.origin}/`;
        }
    } catch (_) { /* fall back below */ }
    return 'https://mytravelrecap.com/';
}

async function sharePreviewNative() {
    const activeCard = getSelectedShareCard();
    if (!activeCard || !activeCard.blob) return;

    const filename = activeCard.filename || 'travel-recap.png';

    // Fast path: the preview blob is already rendered, so open the share sheet
    // synchronously inside the click gesture. Mobile browsers drop the gesture
    // if anything is awaited first, which made Share do nothing on phones.
    if (!activeCard.isAnimatedReplay) {
        if (canUseNativeFileShare(activeCard.blob, filename)) {
            try {
                const file = new File([activeCard.blob], filename, {
                    type: activeCard.blob.type || 'image/png'
                });
                await navigator.share({
                    files: [file],
                    title: 'Travel Recap',
                    text: `My Travel Recap - ${getAppShareUrl()}`
                });
                showShareToast('Shared successfully.', 'success');
                return;
            } catch (error) {
                if (error && error.name === 'AbortError') return;
                timelineUtils.Logger.warn('Native file share failed, downloading instead:', error);
                triggerDownload(activeCard.blob, filename);
                showShareToast('Image saved for sharing.', 'success');
                return;
            }
        }
        if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
            try {
                await navigator.share({
                    title: 'Travel Recap',
                    text: 'My Travel Recap',
                    url: getAppShareUrl()
                });
                showShareToast('Shared successfully.', 'success');
                return;
            } catch (error) {
                if (error && error.name === 'AbortError') return;
                timelineUtils.Logger.warn('Native share failed, downloading instead:', error);
            }
        }
        triggerDownload(activeCard.blob, filename);
        showShareToast('Image saved for sharing.', 'success');
        return;
    }

    // Slow path: an animated trip replay must be recorded to video first, which
    // can exceed the gesture window on mobile; keep the download fallback.
    const exported = await resolveActiveShareExportBlob();
    if (!exported || !exported.blob) return;

    const file = new File([exported.blob], exported.filename, {
        type: exported.mime
    });

    try {
        if (canUseNativeFileShare(exported.blob, exported.filename)) {
            await navigator.share({
                files: [file],
                title: 'Travel Recap',
                text: `My Travel Recap - ${getAppShareUrl()}`
            });
            showShareToast('Shared successfully.', 'success');
            return;
        }
        triggerDownload(exported.blob, exported.filename);
        showShareToast(exported.isVideo ? 'Trip replay saved.' : 'Image saved for sharing.', 'success');
    } catch (error) {
        if (error && error.name === 'AbortError') return;
        const msg = String((error && error.message) || error || '').toLowerCase();
        const isPermissionOrGestureBlocked = Boolean(
            (error && (error.name === 'NotAllowedError' || error.name === 'SecurityError')) ||
            msg.includes('permission denied') ||
            msg.includes('not allowed')
        );
        if (isPermissionOrGestureBlocked) {
            setSharePreviewUiState('ready');
        }
        timelineUtils.Logger.warn('Native share unavailable, downloading instead:', error);
        triggerDownload(exported.blob, exported.filename);
        showShareToast(exported.isVideo ? 'Trip replay saved.' : 'Image downloaded.', 'info');
    }
}

async function downloadSharePreview() {
    const exported = await resolveActiveShareExportBlob();
    if (!exported || !exported.blob) return;
    triggerDownload(exported.blob, exported.filename);
    showShareToast(exported.isVideo ? 'Trip replay video downloaded.' : 'Share image downloaded.', 'success');
}

async function copySharePreview() {
    const activeCard = getSelectedShareCard();
    if (!activeCard || !activeCard.blob || typeof window.ClipboardItem !== 'function' || !navigator.clipboard) return;
    try {
        await navigator.clipboard.write([
            new ClipboardItem({ 'image/png': activeCard.blob })
        ]);
        showShareToast('Image copied to clipboard.', 'success');
    } catch (error) {
        timelineUtils.Logger.warn('Clipboard copy failed', error);
        showShareToast('Could not copy image. Use Download PNG instead.', 'info');
    }
}

function initShareControls() {
    const shareButton = document.getElementById('taskbar-share');
    const dialog = document.getElementById('share-dialog');
    const backdrop = document.getElementById('share-dialog-backdrop');
    const closeButton = document.getElementById('share-dialog-close');
    const retryButton = document.getElementById('share-preview-retry');
    const downloadButton = document.getElementById('share-action-download');
    const nativeShareButton = document.getElementById('share-action-native');
    const copyButton = document.getElementById('share-action-copy');
    const carouselEl = document.getElementById('share-carousel');
    const prevButton = document.getElementById('share-carousel-prev');
    const nextButton = document.getElementById('share-carousel-next');

    // Bottom bar share button shares ONLY the currently visible story card (or active map trip)
    if (shareButton) {
        shareButton.addEventListener('click', () => openShareDialog());
    }

    // Swipe dots tap-to-jump (no top indicator text)
    document.querySelectorAll('#share-swipe-dots .share-swipe-dot').forEach((dot) => {
        dot.style.cursor = 'pointer';
        dot.addEventListener('click', () => {
            const verId = dot.dataset.dotVersion;
            if (verId) syncSelectedShareVersion(verId, true);
        });
    });

    if (closeButton) {
        closeButton.addEventListener('click', closeShareDialog);
    }

    if (dialog) {
        dialog.addEventListener('click', (event) => {
            if (event.target === dialog || event.target === backdrop) {
                closeShareDialog();
            }
        });
    }

    document.addEventListener('keydown', (event) => {
        if (!dialog || dialog.classList.contains('hidden')) return;
        const versions = getActiveShareVersions();
        if (event.key === 'Escape') {
            closeShareDialog();
        } else if (event.key === 'ArrowRight') {
            const idx = versions.findIndex((v) => v.id === sharePreviewState.selectedVersionId);
            if (idx < versions.length - 1) {
                syncSelectedShareVersion(versions[idx + 1].id, true);
            }
        } else if (event.key === 'ArrowLeft') {
            const idx = versions.findIndex((v) => v.id === sharePreviewState.selectedVersionId);
            if (idx > 0) {
                syncSelectedShareVersion(versions[idx - 1].id, true);
            }
        }
    });

    if (prevButton) {
        prevButton.addEventListener('click', () => {
            const versions = getActiveShareVersions();
            const idx = versions.findIndex((v) => v.id === sharePreviewState.selectedVersionId);
            if (idx > 0) {
                syncSelectedShareVersion(versions[idx - 1].id, true);
            }
        });
    }

    if (nextButton) {
        nextButton.addEventListener('click', () => {
            const versions = getActiveShareVersions();
            const idx = versions.findIndex((v) => v.id === sharePreviewState.selectedVersionId);
            if (idx < versions.length - 1) {
                syncSelectedShareVersion(versions[idx + 1].id, true);
            }
        });
    }

    if (carouselEl) {
        let carouselScrollTimer = null;
        carouselEl.addEventListener('scroll', () => {
            if (carouselScrollTimer) clearTimeout(carouselScrollTimer);
            carouselScrollTimer = setTimeout(() => {
                const slides = Array.from(carouselEl.querySelectorAll('.share-slide'));
                if (!slides.length) return;
                const centerX = carouselEl.getBoundingClientRect().left + carouselEl.clientWidth / 2;
                let closestSlide = slides[0];
                let minDist = Infinity;
                slides.forEach((slide) => {
                    const rect = slide.getBoundingClientRect();
                    const slideCenter = rect.left + rect.width / 2;
                    const dist = Math.abs(slideCenter - centerX);
                    if (dist < minDist) {
                        minDist = dist;
                        closestSlide = slide;
                    }
                });
                const nextId = closestSlide && closestSlide.dataset.versionId;
                if (nextId && nextId !== sharePreviewState.selectedVersionId) {
                    syncSelectedShareVersion(nextId, false);
                }
            }, 80);
        }, { passive: true });
    }

    if (retryButton) {
        retryButton.addEventListener('click', () => generateSharePreview(sharePreviewState.mode, { softUpdate: false }));
    }

    if (downloadButton) {
        downloadButton.addEventListener('click', downloadSharePreview);
    }

    if (nativeShareButton) {
        nativeShareButton.addEventListener('click', sharePreviewNative);
    }

    if (copyButton) {
        copyButton.addEventListener('click', copySharePreview);
    }
}

function initTopControl() {
    const topButton = document.getElementById('taskbar-top');
    if (!topButton) return;

    topButton.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    });
}

function renderTravelSummary(stats) {
    const worldTripsEl = document.getElementById('world-percentage');
    const worldTripsLabel = document.getElementById('world-percentage-label');
    const description = document.getElementById('travel-description');

    const { value: tripsValue, display: tripsAroundWorld } = getTripsAroundEarth(stats);
    const distanceKm = stats.totalDistanceMeters / 1000;

    // Display as "X.X" trips (same stat as share card "Trips Around Earth")
    worldTripsEl.textContent = tripsAroundWorld;
    if (worldTripsLabel) {
        const tripWord = parseFloat(tripsAroundWorld) === 1 ? 'Trip' : 'Trips';
        worldTripsLabel.textContent = `${tripWord} Around Earth`;
    }

    const countryCount = stats.countries.size;
    const uniquePlacesCount = Object.keys(stats.visits || {}).length;

    if (countryCount > 0 || uniquePlacesCount > 0) {
        description.innerHTML = `
            You've explored <strong>${countryCount} countries</strong> and <strong>${uniquePlacesCount} unique places</strong> this period.<br>
            That's <strong>${tripsAroundWorld} trips</strong> around the Earth, over <strong>${Math.round(distanceKm).toLocaleString()} km</strong>.
        `;
    } else {
        description.innerHTML = `
            You've travelled about <strong>${Math.round(distanceKm).toLocaleString()} km</strong> this period,<br>
            which is <strong>${tripsAroundWorld} trips</strong> around the Earth.
        `;
    }
}

function renderTravelTrends(transportStats) {
    const grid = document.getElementById('travel-trends-grid');
    grid.innerHTML = '';

    const sortedTransport = Object.entries(transportStats)
        .filter(([type]) => type !== 'UNKNOWN')
        .sort(([, a], [, b]) => b.distanceMeters - a.distanceMeters)
        .slice(0, 6);

    sortedTransport.forEach(([type, data], index) => {
        const distanceKm = Math.round(data.distanceMeters / 1000);
        const durationHours = Math.round(data.durationMs / (1000 * 60 * 60));

        // Create animated transport scene card
        const card = createTransportSceneCard(type, distanceKm, durationHours);
        // Add staggered animation delay
        card.style.animationDelay = `${index * 100}ms`;
        grid.appendChild(card);
    });
}

function renderVisitTrends(visitStats) {
    const grid = document.getElementById('visit-trends-grid');
    grid.innerHTML = '';

    // Check if we have named visits
    const namedVisits = Object.values(visitStats).filter(p => p.name !== "Unknown Place");

    if (namedVisits.length === 0) {
        // Show specific message if no names
        grid.innerHTML = `
            <div class="col-span-2 text-center p-6 text-gray-500">
                <p>Visit types could not be determined from the loaded data.</p>
            </div>
         `;
        return;
    }

    const sortedVisits = namedVisits
        .sort((a, b) => b.count - a.count)
        .slice(0, 4);

    sortedVisits.forEach(place => {
        const card = document.createElement('div');
        card.className = 'bg-white/50 rounded-xl p-4 flex items-center justify-between hover:bg-white/80 transition-colors border border-white/40';

        card.innerHTML = `
            <div>
                <p class="font-semibold text-gray-900 truncate w-48" title="${place.name}">${place.name}</p>
            </div>
            <div class="flex flex-col items-end">
                <span class="text-xl font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md min-w-[30px] text-center">${place.count}</span>
            </div>
        `;
        grid.appendChild(card);
    });
}

function renderHighlights(visitStats, segments) {
    // Note: In the new typography-first layout, places-grid and cities-grid are hidden
    // divs for backward compatibility. We just clear them; no section visibility toggling.
    
    // 1. Places Highlights (Top visited) - now handled by typography sections
    const placesGrid = document.getElementById('places-grid');
    if (placesGrid) {
        placesGrid.innerHTML = '';
        // Only try to toggle section visibility if it exists
        const placesSection = placesGrid.closest('section');
        if (placesSection) {
            const topPlaces = Object.values(visitStats)
                .sort((a, b) => b.count - a.count)
                .slice(0, 4);
            const hasNames = topPlaces.some(p => p.name !== "Unknown Place");
            placesSection.style.display = hasNames ? 'block' : 'none';
        }
    }

    // 2. Cities Highlights (disabled – city data removed)
    const citiesGrid = document.getElementById('cities-grid');
    if (citiesGrid) {
        citiesGrid.innerHTML = '';
        const citiesSection = citiesGrid.closest('section');
        if (citiesSection) {
            citiesSection.style.display = 'none';
        }
    }
}

function renderAllTimeStats(stats) {
    const container = document.getElementById('all-time-stats');
    if (!container) return;
    container.innerHTML = '';

    const statsData = [
        { label: 'Total Distance', value: Math.round(stats.totalDistanceMeters / 1000).toLocaleString() + ' km' },
        { label: 'Total Visits', value: stats.totalVisits.toLocaleString() },
        { label: 'Countries', value: stats.countries.size.toLocaleString() }
    ];

    statsData.forEach(stat => {
        const div = document.createElement('div');
        div.innerHTML = `
            <p class="text-4xl md:text-5xl font-black text-white mb-2">${stat.value}</p>
            <p class="text-sm text-gray-400 uppercase tracking-widest">${stat.label}</p>
        `;
        container.appendChild(div);
    });

    const distanceEl = document.getElementById('all-time-distance');
    const visitsEl = document.getElementById('all-time-visits');
    const countriesEl = document.getElementById('all-time-countries');
    if (distanceEl) distanceEl.textContent = statsData[0].value;
    if (visitsEl) visitsEl.textContent = statsData[1].value;
    if (countriesEl) countriesEl.textContent = statsData[2].value;
}

// Helper: Clear all rendered Google Maps custom overlay markers and clusters
function clearMapMarkers() {
    if (mapInfoWindow) {
        mapInfoWindow.close();
    }
    if (markersOverlay) {
        markersOverlay.setMap(null);
        markersOverlay = null;
    }
}

// Helper: Build safe DOM content for Google Maps InfoWindow
function buildPopupContent(location) {
    const container = document.createElement('div');
    container.className = 'gmap-popup-card text-sm';

    const hasName = location.name && location.name.trim().length > 0;
    const title = hasName
        ? location.name
        : (location.country || location.placeId || 'Location');

    const titleEl = document.createElement('strong');
    titleEl.className = 'gmap-popup-title block font-semibold';
    titleEl.textContent = title;
    container.appendChild(titleEl);

    if (location.startTime) {
        const dateEl = document.createElement('span');
        dateEl.className = 'gmap-popup-date block text-xs mt-0.5';
        dateEl.textContent = new Date(location.startTime).toLocaleDateString();
        container.appendChild(dateEl);
    }

    const coordsEl = document.createElement('span');
    coordsEl.className = 'gmap-popup-coords block text-xs mt-0.5';
    coordsEl.textContent = `${location.lat.toFixed(4)}, ${location.lng.toFixed(4)}`;
    container.appendChild(coordsEl);

    return container;
}

// Helper: Web Mercator normalized world coordinates [0, 1] for pan-stable spatial clustering
function latLngToWorldNormalized(lat, lng) {
    const clampedLat = Math.max(-85.05112878, Math.min(85.05112878, lat));
    const sinLat = Math.sin((clampedLat * Math.PI) / 180);
    const x = (lng + 180) / 360;
    const y = 0.5 - Math.log((1 + sinLat) / (1 - sinLat)) / (4 * Math.PI);
    return { x, y };
}

// Custom Google Maps OverlayView rendering glowing markers & luminous cluster orbs
// Uses zero deprecated APIs and works seamlessly with local JSON dark/light map styles
function createTravelMarkersOverlay(locations) {
    const OverlayBase = (googleMapsLib && googleMapsLib.OverlayView) || (window.google && google.maps && google.maps.OverlayView);
    const LatLngCtor = (googleCoreLib && googleCoreLib.LatLng) || (window.google && google.maps && google.maps.LatLng);
    const LatLngBoundsCtor = (googleCoreLib && googleCoreLib.LatLngBounds) || (window.google && google.maps && google.maps.LatLngBounds);

    class TravelMarkersOverlay extends OverlayBase {
        constructor(points) {
            super();
            this.points = points.map((loc) => {
                const world = latLngToWorldNormalized(loc.lat, loc.lng);
                return {
                    loc,
                    latLng: new LatLngCtor(loc.lat, loc.lng),
                    wx: world.x,
                    wy: world.y
                };
            });
            this.layerEl = null;
            this.clusters = [];
            this.clusterNodes = [];
            this.lastClusterZoom = null;
            this.zoomListener = null;
        }

        onAdd() {
            this.layerEl = document.createElement('div');
            this.layerEl.className = 'gmap-markers-layer';
            const panes = this.getPanes();
            if (panes && panes.overlayMouseTarget) {
                panes.overlayMouseTarget.appendChild(this.layerEl);
            }
            const targetMap = this.getMap();
            if (targetMap) {
                this.zoomListener = targetMap.addListener('zoom_changed', () => {
                    this.lastClusterZoom = null;
                });
            }
        }

        buildClustersForZoom(zoom) {
            const z = Math.max(0, Math.floor(typeof zoom === 'number' ? zoom : 2));
            const shouldCluster = this.points.length > 35 && z < 15;
            const scale = 256 * Math.pow(2, z);
            const cellSize = 54;

            if (!shouldCluster) {
                return this.points.map((pt) => ({
                    isCluster: false,
                    count: 1,
                    latLng: pt.latLng,
                    points: [pt]
                }));
            }

            const grid = new Map();
            for (let i = 0; i < this.points.length; i++) {
                const pt = this.points[i];
                const px = pt.wx * scale;
                const py = pt.wy * scale;
                const gx = Math.floor(px / cellSize);
                const gy = Math.floor(py / cellSize);
                const key = `${gx}:${gy}`;
                let bucket = grid.get(key);
                if (!bucket) {
                    bucket = { sumLat: 0, sumLng: 0, points: [] };
                    grid.set(key, bucket);
                }
                bucket.sumLat += pt.loc.lat;
                bucket.sumLng += pt.loc.lng;
                bucket.points.push(pt);
            }

            const result = [];
            grid.forEach((bucket) => {
                const count = bucket.points.length;
                if (count === 1) {
                    result.push({
                        isCluster: false,
                        count: 1,
                        latLng: bucket.points[0].latLng,
                        points: bucket.points
                    });
                } else {
                    result.push({
                        isCluster: true,
                        count,
                        latLng: new LatLngCtor(bucket.sumLat / count, bucket.sumLng / count),
                        points: bucket.points
                    });
                }
            });
            return result;
        }

        rebuildClusterDom(zoom) {
            if (!this.layerEl) return;
            this.clusters = this.buildClustersForZoom(zoom);
            this.lastClusterZoom = zoom;
            this.layerEl.innerHTML = '';
            this.clusterNodes = [];

            const targetMap = this.getMap();
            const frag = document.createDocumentFragment();

            for (let i = 0; i < this.clusters.length; i++) {
                const item = this.clusters[i];
                const el = document.createElement('div');
                el.className = item.isCluster ? 'gmap-overlay-item gmap-overlay-cluster' : 'gmap-overlay-item gmap-overlay-point';

                if (item.isCluster) {
                    const size = item.count >= 100 ? 48 : (item.count >= 25 ? 42 : 36);
                    el.style.width = `${size}px`;
                    el.style.height = `${size}px`;
                    const badge = document.createElement('button');
                    badge.type = 'button';
                    badge.className = 'gmap-cluster-badge';
                    badge.setAttribute('aria-label', `${item.count} visited places — zoom in`);
                    badge.textContent = String(item.count);
                    el.appendChild(badge);

                    el.addEventListener('click', (e) => {
                        e.stopPropagation();
                        if (!targetMap) return;
                        if (mapInfoWindow) mapInfoWindow.close();
                        const bounds = new LatLngBoundsCtor();
                        for (let j = 0; j < item.points.length; j++) {
                            bounds.extend(item.points[j].latLng);
                        }
                        const ne = bounds.getNorthEast();
                        const sw = bounds.getSouthWest();
                        const spanLat = ne && sw ? Math.abs(ne.lat() - sw.lat()) : 0;
                        const spanLng = ne && sw ? Math.abs(ne.lng() - sw.lng()) : 0;
                        const curZoom = targetMap.getZoom() || 2;
                        if (spanLat < 0.0005 && spanLng < 0.0005) {
                            targetMap.panTo(item.latLng);
                            targetMap.setZoom(Math.min(curZoom + 3, 17));
                        } else {
                            targetMap.fitBounds(bounds, { top: 96, right: 56, bottom: 120, left: 56 });
                            if ((targetMap.getZoom() || 2) <= curZoom) {
                                targetMap.setZoom(Math.min(curZoom + 2, 16));
                            }
                        }
                    });
                } else {
                    const loc = item.points[0].loc;
                    el.innerHTML = '<div class="map-marker-dot"><div class="map-marker-inner"></div><div class="map-marker-pulse"></div></div>';
                    el.setAttribute('role', 'button');
                    el.setAttribute('tabindex', '0');
                    el.setAttribute('aria-label', loc.name || loc.country || 'Visited location');

                    const openPopup = (e) => {
                        e.stopPropagation();
                        if (!targetMap || !mapInfoWindow) return;
                        mapInfoWindow.setContent(buildPopupContent(loc));
                        mapInfoWindow.setPosition(item.latLng);
                        mapInfoWindow.open({ map: targetMap });
                    };
                    el.addEventListener('click', openPopup);
                    el.addEventListener('keydown', (e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            openPopup(e);
                        }
                    });
                }

                if (typeof OverlayBase.preventMapHitsFrom === 'function') {
                    OverlayBase.preventMapHitsFrom(el);
                }

                frag.appendChild(el);
                this.clusterNodes.push({ item, el });
            }

            this.layerEl.appendChild(frag);
        }

        draw() {
            const projection = this.getProjection();
            const targetMap = this.getMap();
            if (!projection || !targetMap || !this.layerEl) return;

            const zoom = Math.floor(targetMap.getZoom() || 2);
            if (this.lastClusterZoom !== zoom) {
                this.rebuildClusterDom(zoom);
            }

            const bounds = targetMap.getBounds();
            const pad = 0.08; // slight buffer outside visible viewport

            for (let i = 0; i < this.clusterNodes.length; i++) {
                const { item, el } = this.clusterNodes[i];
                if (bounds) {
                    const ne = bounds.getNorthEast();
                    const sw = bounds.getSouthWest();
                    const lat = item.latLng.lat();
                    const lng = item.latLng.lng();
                    const latMargin = Math.max(1, (ne.lat() - sw.lat()) * pad);
                    if (lat > ne.lat() + latMargin || lat < sw.lat() - latMargin) {
                        el.style.display = 'none';
                        continue;
                    }
                    // Handle antimeridian cleanly
                    const swLng = sw.lng();
                    const neLng = ne.lng();
                    const lngSpan = neLng >= swLng ? (neLng - swLng) : (360 - swLng + neLng);
                    if (lngSpan < 300) {
                        const lngMargin = Math.max(1, lngSpan * pad);
                        const inLng = neLng >= swLng
                            ? (lng >= swLng - lngMargin && lng <= neLng + lngMargin)
                            : (lng >= swLng - lngMargin || lng <= neLng + lngMargin);
                        if (!inLng) {
                            el.style.display = 'none';
                            continue;
                        }
                    }
                }

                const pos = projection.fromLatLngToDivPixel(item.latLng);
                if (!pos) {
                    el.style.display = 'none';
                    continue;
                }
                el.style.display = '';
                el.style.left = `${pos.x}px`;
                el.style.top = `${pos.y}px`;
            }
        }

        onRemove() {
            if (this.zoomListener && window.google && google.maps && google.maps.event) {
                google.maps.event.removeListener(this.zoomListener);
                this.zoomListener = null;
            }
            if (this.layerEl && this.layerEl.parentNode) {
                this.layerEl.parentNode.removeChild(this.layerEl);
            }
            this.layerEl = null;
            this.clusterNodes = [];
            this.clusters = [];
        }
    }

    return new TravelMarkersOverlay(locations);
}

// Helper: Render map markers on minimal custom-styled Google Maps with glowing dots & cluster orbs.
// Optional onDone() is called when markers are attached (used to hide loading overlay).
function renderMarkers(onDone) {
    if (!map || !googleMapsLib) {
        if (typeof onDone === 'function') onDone();
        return;
    }

    clearMapMarkers();

    if (allLocations.length === 0) {
        if (typeof onDone === 'function') onDone();
        return;
    }

    let filteredLocations = allLocations;

    // Apply year filter if selected
    if (selectedYear) {
        const yearInt = parseInt(selectedYear, 10);
        filteredLocations = allLocations.filter(loc => {
            if (!loc.startTime) return false;
            const visitYear = new Date(loc.startTime).getFullYear();
            return visitYear === yearInt;
        });
    }

    if (filteredLocations.length === 0) {
        timelineUtils.Logger.warn('No locations found for selected year');
        if (typeof onDone === 'function') onDone();
        return;
    }

    const capMessageEl = document.getElementById('map-markers-cap-message');
    if (capMessageEl) {
        capMessageEl.classList.add('hidden');
        capMessageEl.textContent = '';
    }

    const LatLngBoundsCtor = (googleCoreLib && googleCoreLib.LatLngBounds) || google.maps.LatLngBounds;
    const bounds = new LatLngBoundsCtor();
    for (let i = 0; i < filteredLocations.length; i++) {
        bounds.extend({ lat: filteredLocations[i].lat, lng: filteredLocations[i].lng });
    }

    const northEast = bounds.getNorthEast();
    const southWest = bounds.getSouthWest();
    const isSinglePoint =
        northEast && southWest &&
        Math.abs(northEast.lat() - southWest.lat()) < 0.0001 &&
        Math.abs(northEast.lng() - southWest.lng()) < 0.0001;

    if (window.google && google.maps && google.maps.event) {
        google.maps.event.trigger(map, 'resize');
    }

    if (isSinglePoint) {
        const pt = { lat: northEast.lat(), lng: northEast.lng() };
        map.setCenter(pt);
        map.setZoom(9);
        lastMapView = { center: pt, zoom: 9 };
    } else {
        lastMapView = null;
        map.fitBounds(bounds, { top: 96, right: 56, bottom: 118, left: 56 });
        google.maps.event.addListenerOnce(map, 'bounds_changed', () => {
            if (map && (map.getZoom() || 2) > 12) {
                map.setZoom(12);
            }
            const c = map ? map.getCenter() : null;
            if (c) {
                lastMapView = { center: { lat: c.lat(), lng: c.lng() }, zoom: map.getZoom() };
            }
        });
    }

    markersOverlay = createTravelMarkersOverlay(filteredLocations);
    markersOverlay.setMap(map);

    timelineUtils.Logger.info(
        `Rendered ${filteredLocations.length} custom-styled Google Maps markers`
    );

    if (typeof onDone === 'function') onDone();
}

function restoreMapView() {
    if (!map) return;
    if (window.google && google.maps && google.maps.event) {
        google.maps.event.trigger(map, 'resize');
    }
    if (lastMapView && lastMapView.center && typeof lastMapView.zoom === 'number') {
        map.setCenter(lastMapView.center);
        map.setZoom(lastMapView.zoom);
    }
}

// Switch Google Maps custom Dark Matter / Positron theme cleanly in place (Preserves center & zoom)
function switchMapStyle(style) {
    if (style === currentStyle) return;

    currentStyle = style;
    localStorage.setItem('mapStyle', style);

    if (map) {
        applyGoogleMapTheme(style);
    }

    updateStyleButtons();
    updateMapTheme();
}

// Apply dark theme class to map container
function updateMapTheme() {
    const mapDiv = document.getElementById('map');
    if (!mapDiv) return;

    if (currentStyle === 'dark') {
        mapDiv.classList.add('map-dark');
    } else {
        mapDiv.classList.remove('map-dark');
    }
}

// Update style button states (now handled by global theme system)
function updateStyleButtons() {
    // This is now handled by updateThemeButtons() in the global theme system
    // Kept for backwards compatibility
}

// Handle year filter change (called from swipeable top nav bar)
function onYearFilterChange(event) {
    if (event && event.target && event.target.value !== undefined) {
        selectedYear = event.target.value === '' ? null : event.target.value;
        localStorage.setItem('mapYear', event.target.value);
    }

    const shareDialog = document.getElementById('share-dialog');
    const isShareOpen = Boolean(shareDialog && !shareDialog.classList.contains('hidden'));

    if (!isShareOpen) {
        showLoadingScreen(selectedYear ? `Loading ${selectedYear}…` : 'Loading all years…');
    }

    setTimeout(() => {
        renderDashboard();
        if (isShareOpen) {
            generateSharePreview(selectedYear ? 'year' : 'overall', { softUpdate: true });
        } else {
            hideLoadingScreen();
        }
    }, 0);
}

// Toggle fullscreen
function toggleFullscreen() {
    const mapSection = document.querySelector('#map-container-wrapper').closest('section');
    const mapOverlay = document.getElementById('map-overlay');

    // Prefer overlay-based "fullscreen" so taskbar stays visible
    if (mapOverlay) {
        const isOpen = !mapOverlay.classList.contains('hidden');
        if (isOpen) {
            mapOverlay.classList.add('hidden');
            const allTimeText = document.getElementById('all-time-foreground-text');
            if (allTimeText) allTimeText.classList.remove('hidden');
            isMapOverlayOpen = false;
            setMobileModalOpen(false);
            window.dispatchEvent(new Event('map-overlay-closed'));
        } else {
            mapOverlay.classList.remove('hidden');
            const allTimeText = document.getElementById('all-time-foreground-text');
            if (allTimeText) allTimeText.classList.add('hidden');
            isMapOverlayOpen = true;
            setMobileModalOpen(true);
            setTimeout(() => {
                if (map) restoreMapView();
            }, 100);
        }
        return;
    }

    if (!document.fullscreenElement && !document.webkitFullscreenElement && !document.msFullscreenElement) {
        // Enter fullscreen
        if (mapSection.requestFullscreen) {
            mapSection.requestFullscreen();
        } else if (mapSection.webkitRequestFullscreen) {
            mapSection.webkitRequestFullscreen();
        } else if (mapSection.webkitRequestFullscreen) {
            mapSection.webkitRequestFullscreen(Element.ALLOW_KEYBOARD_INPUT);
        } else if (mapSection.msRequestFullscreen) {
            mapSection.msRequestFullscreen();
        }
    } else {
        // Exit fullscreen
        if (document.exitFullscreen) {
            document.exitFullscreen();
        } else if (document.webkitExitFullscreen) {
            document.webkitExitFullscreen();
        } else if (document.msExitFullscreen) {
            document.msExitFullscreen();
        }
    }
}

// Handle fullscreen change
function handleFullscreenChange() {
    const isFullscreen = !!(document.fullscreenElement || document.webkitFullscreenElement || document.msFullscreenElement);
    const fullscreenIcon = document.getElementById('fullscreen-icon');
    const fullscreenText = document.getElementById('fullscreen-text');
    const fullscreenBtn = document.getElementById('map-fullscreen');

    if (isFullscreen) {
        fullscreenIcon.textContent = 'fullscreen_exit';
        if (fullscreenText) fullscreenText.textContent = 'Exit';
        fullscreenBtn.setAttribute('title', 'Exit fullscreen');
        // Resize map after entering fullscreen
        setTimeout(() => {
            restoreMapView();
        }, 100);
    } else {
        fullscreenIcon.textContent = 'fullscreen';
        if (fullscreenText) fullscreenText.textContent = 'Fullscreen';
        fullscreenBtn.setAttribute('title', 'Toggle fullscreen');
        // Resize map after exiting fullscreen
        setTimeout(() => {
            restoreMapView();
        }, 100);
    }
}

// Setup fullscreen event listeners
function setupFullscreenListeners() {
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
    document.addEventListener('msfullscreenchange', handleFullscreenChange);
}

// Background globe instance
let bgGlobe = null;

// Initialize background globe for landing page (deferred so d3/globe load after idle)
function initBackgroundGlobe() {
    const cb = () => {
        ensureD3AndGlobeLoaded().then(() => {
            const bgGlobeContainer = document.getElementById('bg-globe-container');
            if (bgGlobeContainer && typeof Globe !== 'undefined') {
                bgGlobe = new Globe('bg-globe-container', []); // Empty visited countries for now
            }
        }).catch(function (err) {
            logError('Background globe failed to load', err);
        });
    };
    if (typeof requestIdleCallback !== 'undefined') {
        requestIdleCallback(cb, { timeout: 2000 });
    } else {
        setTimeout(cb, 300);
    }
}

// Hide background globe when main content is shown
function hideBackgroundGlobe() {
    const bgGlobeContainer = document.getElementById('bg-globe-container');
    if (bgGlobeContainer) {
        bgGlobeContainer.style.opacity = '0';
        // Remove after transition
        setTimeout(() => {
            bgGlobeContainer.style.display = 'none';
        }, 1000);
    }
}

// Initialize map when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        // Initialize global theme first
        initGlobalTheme();
        
        // Initialize map
        // Defer map initialization until user opens the map overlay.
        
        // Initialize background globe
        initBackgroundGlobe();

        // Load offline country boundaries for reverse geocoding
        loadCountryGeoJSON();

        // Check Google Maps Platform runtime availability for Places details opt-in
        fetchMapsConfig();
        
        // Global theme toggle event listeners
        const themeLightBtn = document.getElementById('theme-light');
        const themeDarkBtn = document.getElementById('theme-dark');
        if (themeLightBtn) themeLightBtn.addEventListener('click', () => switchGlobalTheme('light'));
        if (themeDarkBtn) themeDarkBtn.addEventListener('click', () => switchGlobalTheme('dark'));

        // Place details opt-in toggle (privacy: off by default, persisted in localStorage)
        const placeDetailsOptInBtn = document.getElementById('place-details-opt-in');
        if (placeDetailsOptInBtn) {
            placeDetailsOptInBtn.setAttribute('aria-checked', getPlaceDetailsOptIn() ? 'true' : 'false');
            const placeDetailsLabel = document.querySelector('label[for="place-details-opt-in"]');
            if (placeDetailsLabel) {
                placeDetailsLabel.addEventListener('click', (e) => { e.preventDefault(); placeDetailsOptInBtn.click(); });
            }
            placeDetailsOptInBtn.addEventListener('click', () => {
                const next = !getPlaceDetailsOptIn();
                if (next) placesApiHalted = false;
                setPlaceDetailsOptIn(next);
                placeDetailsOptInBtn.setAttribute('aria-checked', next ? 'true' : 'false');
                const dashboard = document.getElementById('dashboard-content');
                if (dashboard && !dashboard.classList.contains('hidden')) {
                    renderDashboard();
                }
            });
        }

        // Fullscreen event listener
        const fullscreenBtn = document.getElementById('map-fullscreen');
        if (fullscreenBtn) fullscreenBtn.addEventListener('click', toggleFullscreen);

        const mapCloseBtn = document.getElementById('map-overlay-close');
        if (mapCloseBtn) {
            mapCloseBtn.addEventListener('click', () => {
                const mapOverlay = document.getElementById('map-overlay');
                if (mapOverlay) mapOverlay.classList.add('hidden');
                const allTimeText = document.getElementById('all-time-foreground-text');
                if (allTimeText) allTimeText.classList.remove('hidden');
                isMapOverlayOpen = false;
                setMobileModalOpen(false);
                window.dispatchEvent(new Event('map-overlay-closed'));
            });
        }

        // File input listener
        const fileInput = document.getElementById('timeline-file-input');
        if (fileInput) {
            fileInput.addEventListener('change', handleFileUpload);
        }

        const demoButton = document.getElementById('demo-button');
        if (demoButton) {
            demoButton.addEventListener('click', loadDemoData);
        }

        const restartButton = document.getElementById('restart-button');
        if (restartButton) {
            restartButton.addEventListener('click', () => window.location.reload());
        }

        initShareControls();
        initTopControl();
        initMobileCardExperience();
        initMapPosterStudio();
    });
} else {
    // Initialize global theme first
    initGlobalTheme();
    
    // Initialize map
    // Defer map initialization until user opens the map overlay.
    
    // Initialize background globe
    initBackgroundGlobe();

    // Load offline country boundaries for reverse geocoding
    loadCountryGeoJSON();

    // Check Google Maps Platform runtime availability for Places details opt-in
    fetchMapsConfig();
    
    // Global theme toggle event listeners
    const themeLightBtn = document.getElementById('theme-light');
    const themeDarkBtn = document.getElementById('theme-dark');
    if (themeLightBtn) themeLightBtn.addEventListener('click', () => switchGlobalTheme('light'));
    if (themeDarkBtn) themeDarkBtn.addEventListener('click', () => switchGlobalTheme('dark'));

    const placeDetailsOptInBtn = document.getElementById('place-details-opt-in');
    if (placeDetailsOptInBtn) {
        placeDetailsOptInBtn.setAttribute('aria-checked', getPlaceDetailsOptIn() ? 'true' : 'false');
        const placeDetailsLabel = document.querySelector('label[for="place-details-opt-in"]');
        if (placeDetailsLabel) {
            placeDetailsLabel.addEventListener('click', (e) => { e.preventDefault(); placeDetailsOptInBtn.click(); });
        }
        placeDetailsOptInBtn.addEventListener('click', () => {
            const next = !getPlaceDetailsOptIn();
            if (next) placesApiHalted = false;
            setPlaceDetailsOptIn(next);
            placeDetailsOptInBtn.setAttribute('aria-checked', next ? 'true' : 'false');
            const dashboard = document.getElementById('dashboard-content');
            if (dashboard && !dashboard.classList.contains('hidden')) {
                renderDashboard();
            }
        });
    }

    // Fullscreen event listener
    const fullscreenBtn = document.getElementById('map-fullscreen');
    if (fullscreenBtn) fullscreenBtn.addEventListener('click', toggleFullscreen);

    // File input listener
    const fileInput = document.getElementById('timeline-file-input');
    if (fileInput) {
        fileInput.addEventListener('change', handleFileUpload);
    }

    const demoButton = document.getElementById('demo-button');
    if (demoButton) {
        demoButton.addEventListener('click', loadDemoData);
    }

    const restartButton = document.getElementById('restart-button');
    if (restartButton) {
        restartButton.addEventListener('click', () => window.location.reload());
    }

    // Map overlay close listener (immediate branch)
    const mapCloseBtn = document.getElementById('map-overlay-close');
    if (mapCloseBtn) {
        mapCloseBtn.addEventListener('click', () => {
            const mapOverlay = document.getElementById('map-overlay');
            if (mapOverlay) mapOverlay.classList.add('hidden');
            const allTimeText = document.getElementById('all-time-foreground-text');
            if (allTimeText) allTimeText.classList.remove('hidden');
            isMapOverlayOpen = false;
            setMobileModalOpen(false);
            window.dispatchEvent(new Event('map-overlay-closed'));
        });
    }

    initShareControls();
    initTopControl();
    initMobileCardExperience();
    initMapPosterStudio();
}

// Globe Scroll Animation
let isGlobeScrollInitialized = false;

function initGlobeScrollAnimation() {
    if (isGlobeScrollInitialized) return;

    const container = document.getElementById('globe-container');
    const summaryCard = document.getElementById('travel-summary-card');

    if (!container || !summaryCard) return;

    // Find the target image to dock onto
    const targetImg = summaryCard.querySelector('img[alt="Globe"]');
    if (!targetImg) return;

    // Apply smooth transition for the movement
    // We animate top/left/width/height/opacity
    container.style.transition = 'all 1s cubic-bezier(0.645, 0.045, 0.355, 1.000)';

    let isDocked = false;

    window.addEventListener('scroll', () => {
        const targetRect = targetImg.getBoundingClientRect();
        const viewportHeight = window.innerHeight;
        const viewportWidth = window.innerWidth;
        const scrollTop = window.pageYOffset || document.documentElement.scrollTop;

        // Calculate the absolute position of the target image in the document
        const targetAbsoluteTop = targetRect.top + scrollTop;
        const targetAbsoluteLeft = targetRect.left + (window.pageXOffset || document.body.scrollLeft);

        // Trigger when target is likely coming into view
        if (targetRect.top < viewportHeight * 0.85) {
            if (!isDocked) {
                isDocked = true;

                // Dock to the absolute position on page
                container.dataset.docked = 'true';
                container.style.position = 'absolute';
                container.style.top = `${targetAbsoluteTop}px`;
                container.style.left = `${targetAbsoluteLeft}px`;
                container.style.width = `${targetRect.width}px`;
                container.style.height = `${targetRect.height}px`;
                container.style.opacity = '1';
                container.style.zIndex = '50';

                targetImg.style.opacity = '0';
                targetImg.style.transition = 'opacity 0.3s';
            }
        } else {
            if (isDocked) {
                isDocked = false;

                // Reset to centered fixed background
                delete container.dataset.docked;
                container.style.position = 'fixed';
                container.style.top = `${Math.round((viewportHeight - 500) / 2)}px`;
                container.style.left = `${Math.round((viewportWidth - 500) / 2)}px`;
                container.style.width = '500px';
                container.style.height = '500px';
                container.style.opacity = '0.5';
                container.style.zIndex = '0';

                targetImg.style.opacity = '1';
            }
        }
    });

    isGlobeScrollInitialized = true;
}

/**
 * Initializes IntersectionObserver to trigger animations on scroll
 */
function initScrollAnimations() {
    const observerOptions = {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px' // Trigger earlier for smoother scroll storytelling
    };

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const element = entry.target;

                // Add the animation class
                element.classList.add('animate-scene-emerge');

                // Remove opacity-0 so it becomes visible (animation handles opacity too, but this is a safe fallback)
                element.classList.remove('opacity-0');

                // Stop observing this element
                observer.unobserve(element);
            }
        });
    }, observerOptions);

    // Observe all elements with the scroll-trigger class
    // We use a timeout to ensure DOM is fully updated
    setTimeout(() => {
        const triggers = document.querySelectorAll('.scroll-trigger');
        
        // Immediately show the first few sections that are likely in viewport
        triggers.forEach((trigger, index) => {
            // Only observe if not already animated
            if (!trigger.classList.contains('animate-scene-emerge')) {
                // Add staggered animation delay for story sections
                if (trigger.classList.contains('story-section')) {
                    trigger.style.transitionDelay = `${index * 50}ms`;
                }
                
                // Immediately trigger first 3 sections to ensure something is visible
                if (index < 3) {
                    trigger.classList.add('animate-scene-emerge');
                    trigger.classList.remove('opacity-0');
                } else {
                    observer.observe(trigger);
                }
            }
        });
    }, 100);
}

// ===== MOBILE SCROLL-SNAP CARD HELPERS =====
function setRecapHeaderTitle(title) {
    const headerTitle = document.getElementById('header-title');
    if (headerTitle) headerTitle.textContent = title;
    const mobileTitle = document.getElementById('mobile-recap-title');
    if (mobileTitle) mobileTitle.textContent = title;
}

function setMobileModalOpen(isOpen) {
    if (typeof document === 'undefined') return;
    document.documentElement.classList.toggle('mobile-modal-open', Boolean(isOpen));
}

function updateMobileSwipeIndicators() {
    const scrollTop = window.pageYOffset || document.documentElement.scrollTop || 0;
    const shouldHide = scrollTop > 40;
    document.querySelectorAll('.mobile-swipe-indicator').forEach((el) => {
        el.classList.toggle('is-hidden', shouldHide);
    });
}

const FLUID_THEME_PALETTES = {
    distance: ['#38bdf8', '#22d3ee', '#818cf8', '#f59e0b'],
    places: ['#2dd4bf', '#34d399', '#38bdf8', '#a7f3d0'],
    visits: ['#f59e0b', '#fb7185', '#fbbf24', '#38bdf8'],
    time: ['#a78bfa', '#f472b6', '#fb923c', '#38bdf8'],
    transport: ['#22d3ee', '#38bdf8', '#f59e0b', '#818cf8'],
    'top-places': ['#fbbf24', '#f59e0b', '#2dd4bf', '#fb7185'],
    records: ['#34d399', '#2dd4bf', '#fbbf24', '#38bdf8'],
    eco: ['#4ade80', '#2dd4bf', '#a3e635', '#38bdf8'],
    summary: ['#38bdf8', '#2dd4bf', '#f59e0b', '#a78bfa'],
    lifetime: ['#60a5fa', '#2dd4bf', '#fbbf24', '#f472b6']
};

let isWrappedBgObserverInitialized = false;
let isFluidMotionInitialized = false;
let fluidPosterEntries = [];
let fluidScrollVelocity = 0;
let fluidLastScrollY = 0;
let fluidPointerX = 0.5;
let fluidPointerY = 0.5;

function syncGlobeTravelPoints() {
    if (!globe || typeof globe.setTravelPoints !== 'function') return;
    const slice = typeof getMapPosterTimelineSlice === 'function' ? getMapPosterTimelineSlice() : { locations: [] };
    const locs = (slice.locations || []).filter((l) => Number.isFinite(l.lat) && Number.isFinite(l.lng));
    // Pick top visited coordinate as initial focus point if available
    let focusPoint = locs.length > 0 ? { lat: locs[0].lat, lng: locs[0].lng, name: locs[0].name || '' } : null;
    if (lastYearStats && lastYearStats.visits && lastYearStats.visits.topPlaces && lastYearStats.visits.topPlaces.length > 0) {
        const top = lastYearStats.visits.topPlaces[0];
        if (top && Number.isFinite(top.lat) && Number.isFinite(top.lng)) {
            focusPoint = { lat: top.lat, lng: top.lng, name: top.name || '' };
        } else if (top && typeof top.latLng === 'string' && timelineUtils && typeof timelineUtils.parseLatLngString === 'function') {
            const parsed = timelineUtils.parseLatLngString(top.latLng);
            if (parsed && Number.isFinite(parsed.lat) && Number.isFinite(parsed.lng)) {
                focusPoint = { lat: parsed.lat, lng: parsed.lng, name: top.name || '' };
            }
        }
    }
    globe.setTravelPoints(locs, focusPoint);
}

function updateScrollDrivenPosterTransforms() {
    if (typeof window === 'undefined' || !fluidPosterEntries.length) return;
    const vh = Math.max(1, window.innerHeight || 800);
    const currentScrollY = window.pageYOffset || document.documentElement.scrollTop || 0;
    const delta = currentScrollY - fluidLastScrollY;
    fluidLastScrollY = currentScrollY;
    fluidScrollVelocity = Math.max(-45, Math.min(45, (fluidScrollVelocity * 0.78) + (delta * 0.42)));

    let closestMode = null;
    let closestSectionId = '';
    let closestDist = Infinity;

    fluidPosterEntries.forEach((entry) => {
        const { card, img, kineticEls, mapMode } = entry;
        if (!card) return;
        const rect = card.getBoundingClientRect();
        if ((rect.width === 0 && rect.height === 0) || rect.bottom < -320 || rect.top > vh + 320) return;

        const cardCenter = rect.top + (rect.height * 0.5);
        const viewportCenter = vh * 0.5;
        const centerDist = Math.abs(cardCenter - viewportCenter);
        if (centerDist < closestDist && mapMode) {
            closestDist = centerDist;
            closestMode = mapMode;
            const parentSection = card.closest('section');
            closestSectionId = parentSection ? parentSection.id : '';
        }
        const rawProgress = (cardCenter - viewportCenter) / (vh * 0.78);
        const clamped = Math.max(-1.25, Math.min(1.25, rawProgress));
        const absProgress = Math.min(1, Math.abs(clamped));
        entry.scrollProgress = clamped;

        if (img) {
            const artY = Math.round(clamped * -38);
            const artScale = (1.07 + ((1 - absProgress) * 0.09)).toFixed(3);
            const artRot = (clamped * -1.4).toFixed(2);
            const isMobile = (window.innerWidth || 1024) < 768;
            const peakOpacity = isMobile ? 0.56 : 0.64;
            const artOpacity = Math.max(0.22, peakOpacity - (absProgress * 0.24)).toFixed(3);
            img.style.setProperty('--art-y', `${artY}px`);
            img.style.setProperty('--art-scale', artScale);
            img.style.setProperty('--art-rot', `${artRot}deg`);
            img.style.setProperty('--art-opacity', artOpacity);
        }

        if (kineticEls && kineticEls.length) {
            const statShiftY = Math.round(clamped * 16);
            const statScale = (0.96 + ((1 - absProgress) * 0.04)).toFixed(3);
            kineticEls.forEach((el) => {
                el.style.setProperty('--stat-shift-y', `${statShiftY}px`);
                el.style.setProperty('--stat-scale', statScale);
            });
        }
    });

    if (closestMode && globe && typeof globe.setOverlayMode === 'function') {
        globe.setOverlayMode(closestMode);
    }

    syncPopArtActiveScheme();

    if (window.RecapCollections && typeof window.RecapCollections.setActiveGlobeSection === 'function') {
        const withinShowcaseRange = closestDist < (vh * 0.65);
        if (withinShowcaseRange && closestSectionId === 'story-countries-card') {
            window.RecapCollections.setActiveGlobeSection('countries');
        } else if (withinShowcaseRange && closestSectionId === 'story-states-card') {
            window.RecapCollections.setActiveGlobeSection('states');
        } else {
            window.RecapCollections.setActiveGlobeSection(null);
        }
    }
}

const POP_ART_SECTION_SCHEMES = {
    'landing-hero-card':        { scheme: 'cover',     bg: '#D9267B', dot: 'rgba(255,255,255,0.16)' },
    'how-to-timeline-card':     { scheme: 'summary',   bg: '#6B1D7A', dot: 'rgba(220,254,24,0.15)' },
    'story-distance':           { scheme: 'distance',  bg: '#C93A08', dot: 'rgba(255,230,0,0.16)' },
    'story-places':             { scheme: 'regions',   bg: '#0A7A58', dot: 'rgba(232,252,58,0.14)' },
    'story-visits':             { scheme: 'anchor',    bg: '#0066B8', dot: 'rgba(255,233,38,0.14)' },
    'story-time':               { scheme: 'journey',   bg: '#1B33E0', dot: 'rgba(255,255,255,0.14)' },
    'story-transport':          { scheme: 'distance',  bg: '#C93A08', dot: 'rgba(255,230,0,0.16)' },
    'story-top-places':         { scheme: 'anchor',    bg: '#0066B8', dot: 'rgba(255,233,38,0.14)' },
    'story-records':            { scheme: 'journey',   bg: '#1B33E0', dot: 'rgba(255,255,255,0.14)' },
    'story-eco':                { scheme: 'eco',       bg: '#C82A18', dot: 'rgba(255,230,0,0.14)' },
    'travel-summary-card':      { scheme: 'archetype', bg: '#00756B', dot: 'rgba(232,252,58,0.14)' },
    'story-trips':              { scheme: 'world',     bg: '#28116D', dot: 'rgba(232,252,58,0.16)' },
    'all-time-foreground-text': { scheme: 'archetype', bg: '#00756B', dot: 'rgba(232,252,58,0.14)' },
    'story-countries-card':     { scheme: 'world',     bg: '#28116D', dot: 'rgba(232,252,58,0.16)' },
    'story-states-card':        { scheme: 'regions',   bg: '#0A7A58', dot: 'rgba(232,252,58,0.14)' },
    'story-passport-card':      { scheme: 'summary',   bg: '#6B1D7A', dot: 'rgba(220,254,24,0.15)' },
    'globe-map-reveal':         { scheme: 'world',     bg: '#28116D', dot: 'rgba(232,252,58,0.16)' },
    'story-share-posters':      { scheme: 'summary',   bg: '#6B1D7A', dot: 'rgba(220,254,24,0.15)' }
};

function syncPopArtActiveScheme() {
    if (typeof document === 'undefined' || !document.body) return;
    if (document.body.getAttribute('data-map-poster-theme') !== 'pop_art') {
        if (document.body.hasAttribute('data-pop-card-scheme')) {
            document.body.removeAttribute('data-pop-card-scheme');
            document.documentElement.style.removeProperty('--pop-active-bg');
            document.documentElement.style.removeProperty('--pop-active-dot');
        }
        return;
    }

    const vh = Math.max(1, window.innerHeight || 800);
    const viewportCenter = vh * 0.5;
    let bestId = 'landing-hero-card';
    let bestDist = Infinity;

    Object.keys(POP_ART_SECTION_SCHEMES).forEach((id) => {
        const el = document.getElementById(id);
        if (!el || el.classList.contains('hidden')) return;
        const rect = el.getBoundingClientRect();
        if (rect.width < 10 || rect.height < 10) return;
        const center = rect.top + rect.height * 0.5;
        const dist = Math.abs(center - viewportCenter);
        if (dist < bestDist) {
            bestDist = dist;
            bestId = id;
        }
    });

    const spec = POP_ART_SECTION_SCHEMES[bestId] || POP_ART_SECTION_SCHEMES['landing-hero-card'];
    if (document.body.getAttribute('data-pop-card-scheme') !== spec.scheme) {
        document.body.setAttribute('data-pop-card-scheme', spec.scheme);
    }
    const rootStyle = document.documentElement.style;
    if (rootStyle.getPropertyValue('--pop-active-bg') !== spec.bg) {
        rootStyle.setProperty('--pop-active-bg', spec.bg);
        rootStyle.setProperty('--pop-active-dot', spec.dot);
    }
}

function resizeFluidCanvases() {
    if (typeof window === 'undefined') return;
    const dpr = Math.min(1.75, window.devicePixelRatio || 1);
    fluidPosterEntries.forEach((entry) => {
        const { canvas, card } = entry;
        if (!canvas || !card) return;
        const rect = card.getBoundingClientRect();
        const w = Math.max(260, Math.round(rect.width || card.clientWidth || 360));
        const h = Math.max(320, Math.round(rect.height || card.clientHeight || 520));
        const targetW = Math.round(w * dpr);
        const targetH = Math.round(h * dpr);
        if (canvas.width !== targetW || canvas.height !== targetH) {
            canvas.width = targetW;
            canvas.height = targetH;
        }
        entry.width = w;
        entry.height = h;
        entry.dpr = dpr;
    });
}

function hexToRgba(hex, alpha = 1) {
    const a = Number.isFinite(alpha) ? Math.max(0, Math.min(1, alpha)) : 1;
    if (typeof hex !== 'string') return `rgba(56, 189, 248, ${a})`;
    const trimmed = hex.trim();
    if (trimmed.startsWith('rgba(') || trimmed.startsWith('rgb(')) {
        const parts = trimmed.match(/[\d.]+/g);
        if (parts && parts.length >= 3) {
            return `rgba(${parts[0]}, ${parts[1]}, ${parts[2]}, ${a})`;
        }
    }
    let clean = trimmed.replace(/^#/, '');
    if (clean.length === 3) {
        clean = clean.split('').map((ch) => ch + ch).join('');
    }
    if (!/^[0-9a-fA-F]{6}$/.test(clean)) {
        return `rgba(56, 189, 248, ${a})`;
    }
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${a})`;
}

function drawFluidPosterCanvas(entry, timeSec) {
    const { canvas, ctx, mapMode, seed } = entry;
    if (!canvas || !ctx) return;
    const w = entry.width || 360;
    const h = entry.height || 520;
    const dpr = entry.dpr || 1;

    const theme = window.MapPosterEngine
        ? window.MapPosterEngine.getMapPosterTheme(typeof getActiveMapPosterThemeId === 'function' ? getActiveMapPosterThemeId() : 'midnight_blue')
        : { isDark: true, bg: '#0A1628', water: '#061020', text: '#D4AF37', road_motorway: '#D4AF37', road_primary: '#C9A227', road_secondary: '#A8893A', road_tertiary: '#8B7355', road_residential: '#6B5B4F' };
    const toRgba = (window.MapPosterEngine && window.MapPosterEngine.toRgba) || hexToRgba;

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const cx = w * 0.5 + (fluidPointerX - 0.5) * 26;
    const cy = h * 0.5 + (fluidPointerY - 0.5) * 20 - ((entry.scrollProgress || 0) * 28);
    const minDim = Math.min(w, h);
    const ringBase = minDim * 0.28;

    // Clean atmospheric MapToPoster card textures (no background grid; all geographic points,
    // geodesic arcs, beacons, focus reticles, and orbital rings are projected directly onto
    // the 3D Globe in components/globe.js so they stay 100% locked across every screen size!)
    switch (mapMode) {
        case 'terminator': {
            // Sweeping solar day/night cartographic terminator wave across the poster plane
            const wavePhase = timeSec * 0.45;
            ctx.strokeStyle = toRgba(theme.road_motorway, 0.3);
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            for (let x = 0; x <= w; x += 14) {
                const y = cy + Math.sin((x / w) * Math.PI * 2 + wavePhase) * (h * 0.18);
                if (x === 0) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
            }
            ctx.stroke();

            ctx.strokeStyle = toRgba(theme.road_primary, 0.18);
            ctx.lineWidth = 1.1;
            ctx.beginPath();
            for (let x = 0; x <= w; x += 14) {
                const y = cy + Math.cos((x / w) * Math.PI * 2 - wavePhase * 0.7) * (h * 0.13);
                if (x === 0) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
            }
            ctx.stroke();
            break;
        }
        case 'corridors': {
            // MapToPoster road-hierarchy arterial lanes flowing horizontally
            const weights = [2.0, 1.5, 1.1, 0.8];
            const colors = [theme.road_motorway, theme.road_primary, theme.road_secondary, theme.road_tertiary];
            for (let lane = 0; lane < 4; lane++) {
                const yBase = h * (0.24 + lane * 0.17);
                ctx.strokeStyle = toRgba(colors[lane], 0.24 - lane * 0.035);
                ctx.lineWidth = weights[lane];
                ctx.setLineDash([28 - lane * 4, 18 + lane * 5]);
                ctx.lineDashOffset = -(timeSec * (44 - lane * 7));
                ctx.beginPath();
                ctx.moveTo(0, yBase);
                ctx.bezierCurveTo(w * 0.33, yBase - 32, w * 0.66, yBase + 32, w, yBase - 10);
                ctx.stroke();
            }
            ctx.setLineDash([]);
            break;
        }
        case 'meridian':
        case 'canopy': {
            // Flowing topographic elevation contours styled strictly in MapToPoster road tones
            for (let c = 0; c < 5; c++) {
                const offset = (c - 2) * 34;
                ctx.strokeStyle = toRgba(c === 2 ? theme.road_motorway : theme.road_secondary, 0.22 - Math.abs(c - 2) * 0.04);
                ctx.lineWidth = c === 2 ? 1.5 : 0.95;
                ctx.beginPath();
                for (let x = 0; x <= w; x += 16) {
                    const y = cy + offset + Math.sin(x * 0.008 + timeSec * 0.55 + c * 0.7) * 24 + Math.cos(x * 0.004 - timeSec * 0.35) * 14;
                    if (x === 0) ctx.moveTo(x, y);
                    else ctx.lineTo(x, y);
                }
                ctx.stroke();
            }
            break;
        }
        default:
            // Pure cartographic grid on card plane; geographic points & arcs live directly on the 3D globe
            break;
    }

    ctx.restore();
}

function initFluidMotionPosters() {
    if (typeof document === 'undefined' || typeof window === 'undefined') return;
    const cards = Array.from(document.querySelectorAll('.wrap-card'));
    if (!cards.length) return;

    fluidPosterEntries = cards.map((card, index) => {
        const canvas = card.querySelector('.poster-fluid-canvas, .card-map-canvas');
        const img = card.querySelector('.poster-artwork-img');
        const kineticEls = Array.from(card.querySelectorAll('.kinetic-stat-display'));
        const mapMode = (canvas && (canvas.dataset.mapMode || canvas.dataset.fluidTheme)) || 'atlas';
        const ctx = canvas && typeof canvas.getContext === 'function' ? canvas.getContext('2d') : null;

        return {
            card,
            canvas,
            ctx,
            img,
            kineticEls,
            mapMode,
            seed: index * 1.37 + 0.5,
            scrollProgress: 0,
            width: 360,
            height: 520,
            dpr: 1
        };
    });

    resizeFluidCanvases();
    updateScrollDrivenPosterTransforms();

    if (isFluidMotionInitialized) return;
    isFluidMotionInitialized = true;

    window.addEventListener('scroll', () => {
        updateScrollDrivenPosterTransforms();
    }, { passive: true });

    window.addEventListener('resize', () => {
        resizeFluidCanvases();
        updateScrollDrivenPosterTransforms();
    }, { passive: true });

    window.addEventListener('pointermove', (e) => {
        const vw = Math.max(1, window.innerWidth || 1024);
        const vh = Math.max(1, window.innerHeight || 800);
        fluidPointerX = Math.max(0, Math.min(1, e.clientX / vw));
        fluidPointerY = Math.max(0, Math.min(1, e.clientY / vh));
    }, { passive: true });

    const prefersReducedMotion = typeof window.matchMedia === 'function'
        && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function tickFluidLoop(nowMs) {
        const timeSec = (nowMs || 0) * 0.001;
        fluidScrollVelocity *= 0.92;
        fluidPosterEntries.forEach((entry) => {
            if (!entry.card || entry.card.dataset.wrapActive !== 'true') return;
            drawFluidPosterCanvas(entry, timeSec);
        });
        if (!prefersReducedMotion) {
            requestAnimationFrame(tickFluidLoop);
        }
    }

    requestAnimationFrame(tickFluidLoop);
}

function refreshFluidMotionPosters() {
    initFluidMotionPosters();
    resizeFluidCanvases();
    updateScrollDrivenPosterTransforms();
    if (typeof document === 'undefined' || typeof window === 'undefined') return;
    const vh = Math.max(1, window.innerHeight || 800);
    document.querySelectorAll('.wrap-card').forEach((card) => {
        const rect = card.getBoundingClientRect();
        const isInView = rect.height > 0 && rect.top < vh + 120 && rect.bottom > -120;
        if (isInView && card.dataset.textRevealed !== 'true') {
            card.dataset.textRevealed = 'true';
        }
        if (isInView) {
            card.querySelectorAll('.kinetic-stat-display').forEach((el) => {
                delete el.dataset.kineticAnimated;
                playKineticCountUp(el);
            });
        }
    });
}

function initWrappedCardBackgrounds() {
    if (typeof document === 'undefined') return;
    initFluidMotionPosters();

    if (isWrappedBgObserverInitialized) return;
    isWrappedBgObserverInitialized = true;

    const cards = document.querySelectorAll('.wrap-card');
    if (!cards.length) return;

    if (typeof IntersectionObserver !== 'function') {
        cards.forEach((card) => {
            card.dataset.wrapActive = 'true';
            card.dataset.textRevealed = 'true';
        });
        return;
    }

    const observer = new IntersectionObserver(
        (entries) => {
            entries.forEach((entry) => {
                const isVisible = entry.isIntersecting;
                entry.target.dataset.wrapActive = isVisible ? 'true' : 'false';
                if (isVisible && entry.target.dataset.textRevealed !== 'true') {
                    entry.target.dataset.textRevealed = 'true';
                    entry.target.querySelectorAll('.kinetic-stat-display').forEach((el) => {
                        playKineticCountUp(el);
                    });
                }
            });
            resizeFluidCanvases();
            updateScrollDrivenPosterTransforms();
        },
        {
            root: null,
            rootMargin: '220px 0px',
            threshold: 0.12
        }
    );

    cards.forEach((card) => {
        card.dataset.wrapActive = 'true';
        observer.observe(card);
    });
}

let isMobileCardExperienceInitialized = false;
function initMobileCardExperience() {
    initWrappedCardBackgrounds();
    if (isMobileCardExperienceInitialized) return;
    isMobileCardExperienceInitialized = true;

    // Allow tapping the first-card swipe indicator to smoothly advance to the next card
    document.querySelectorAll('.mobile-swipe-indicator').forEach((btn) => {
        btn.addEventListener('click', () => {
            const targetSelector = btn.getAttribute('data-swipe-target');
            if (!targetSelector) return;
            const target = document.querySelector(targetSelector);
            if (target && typeof target.scrollIntoView === 'function') {
                target.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
        });
    });

    let swipeTicking = false;
    window.addEventListener('scroll', () => {
        if (!swipeTicking) {
            requestAnimationFrame(() => {
                updateMobileSwipeIndicators();
                swipeTicking = false;
            });
            swipeTicking = true;
        }
    }, { passive: true });

    updateMobileSwipeIndicators();
}

let isGlobeMapRevealInitialized = false;
let triggerGlobeRevealUpdate = null;

/**
 * Initializes the centered globe reveal:
 * Globe remains centered in the viewport at all times and rotates at a fixed speed,
 * becoming foregrounded and clickable when the user reaches the reveal section.
 */
function initGlobeMapReveal() {
    const revealSection = document.getElementById('globe-map-reveal');
    const globeContainer = document.getElementById('globe-container');
    const hint = document.getElementById('globe-map-hint');
    const mapOverlay = document.getElementById('map-overlay');
    const allTimeText = document.getElementById('all-time-foreground-text');
    const mobileOpenMapBtn = document.getElementById('mobile-open-map-btn');

    if (!revealSection || !globeContainer) return;

    if (isGlobeMapRevealInitialized) {
        if (typeof triggerGlobeRevealUpdate === 'function') {
            triggerGlobeRevealUpdate();
        }
        return;
    }
    isGlobeMapRevealInitialized = true;

    let globeMapOpened = false;
    let clickHandlerAttached = false;

    function openInteractiveMapFromGlobe() {
        if (window.TripExplorer && typeof window.TripExplorer.clearMapTripMode === 'function') {
            window.TripExplorer.clearMapTripMode();
        }
        globeMapOpened = true;
        globeContainer.style.opacity = '0';
        if (hint) hint.style.opacity = '0';
        if (allTimeText) allTimeText.classList.add('hidden');
        if (mapOverlay) {
            isMapOverlayOpen = true;
            setMobileModalOpen(true);
            mapOverlay.classList.remove('hidden');
        }
        showLoadingScreen('Loading map…');
        ensureMapLibrariesLoaded().then(() => {
            requestAnimationFrame(() => {
                if (!isMapInitialized) {
                    initMap();
                }
                if (map) {
                    renderMarkers(() => {
                        hideLoadingScreen();
                    });
                } else {
                    hideLoadingScreen();
                }
            });
        }).catch(function (err) {
            logError('Map library failed to load', err);
            hideLoadingScreen();
            if (typeof showShareToast === 'function') {
                showShareToast('Map library failed to load.', 'error');
            }
        });
    }

    if (mobileOpenMapBtn) {
        mobileOpenMapBtn.addEventListener('click', openInteractiveMapFromGlobe);
    }

    // When overlay is closed (X or fullscreen toggle), reset globe-open state so globe becomes visible again
    // and clear any active trip route overlay cleanly
    window.addEventListener('map-overlay-closed', () => {
        if (window.TripExplorer && typeof window.TripExplorer.clearMapTripMode === 'function') {
            window.TripExplorer.clearMapTripMode();
        }
        globeMapOpened = false;
        clickHandlerAttached = false;
        setMobileModalOpen(false);
        updateRevealAnimation();
    });

    globeContainer.style.transition = 'none';

    function updateRevealAnimation() {
        const viewportHeight = window.innerHeight;
        const viewportWidth = window.innerWidth;
        const isMobile = viewportWidth < 768;

        // Always centered globe sizing & high mobile visibility through translucent cards
        const baseSize = isMobile
            ? Math.round(Math.min(viewportWidth * 0.82, viewportHeight * 0.44, 330))
            : Math.round(Math.min(viewportWidth * 0.56, viewportHeight * 0.68, 520));
        const revealedSize = isMobile
            ? Math.round(Math.min(viewportWidth * 0.84, viewportHeight * 0.46, 340))
            : Math.round(Math.min(viewportWidth * 0.66, viewportHeight * 0.76, 620));
        const baseOpacity = isMobile ? 0.65 : 0.52;

        const revealRect = revealSection.getBoundingClientRect();
        const revealSectionHeight = revealSection.offsetHeight || viewportHeight;
        const triggerPoint = viewportHeight * 0.75;
        const scrollRange = Math.max(1, revealSectionHeight * 0.55);

        let enterProgress = 0;
        if (revealRect.top < triggerPoint) {
            enterProgress = Math.min(1, Math.max(0, (triggerPoint - revealRect.top) / scrollRange));
        }

        let exitProgress = 1;
        if (revealRect.bottom < viewportHeight * 0.85) {
            exitProgress = Math.min(1, Math.max(0, (revealRect.bottom - (viewportHeight * 0.25)) / Math.max(1, viewportHeight * 0.6)));
        }

        const revealProgress = Math.min(enterProgress, exitProgress);

        if (globeMapOpened || isMapOverlayOpen) {
            globeContainer.style.opacity = '0';
            globeContainer.style.zIndex = '0';
            globeContainer.style.pointerEvents = 'none';
            if (hint) hint.style.opacity = '0';
            if (allTimeText) allTimeText.classList.remove('visible');
            return;
        }

        // Ensure fixed-speed rotation is active unless a zoomed states showcase is holding focus
        if (globe && globe.autoRotateEnabled === false && !globe.holdFocusRotation && typeof globe.startRotation === 'function') {
            globe.autoRotateEnabled = true;
            globe.startRotation();
        }

        // Elevate centered 3D globe clarity when the Countries or States showcase card is in focus
        let showcaseProgress = 0;
        const showcaseIds = ['story-countries-card', 'story-states-card'];
        for (let i = 0; i < showcaseIds.length; i += 1) {
            const secEl = document.getElementById(showcaseIds[i]);
            if (!secEl || secEl.classList.contains('hidden')) continue;
            const sRect = secEl.getBoundingClientRect();
            if (sRect.height <= 0) continue;
            const sCenter = sRect.top + (sRect.height * 0.5);
            const proximity = Math.max(0, 1 - (Math.abs(sCenter - (viewportHeight * 0.5)) / (viewportHeight * 0.62)));
            if (proximity > showcaseProgress) showcaseProgress = proximity;
        }

        const eased = easeOutCubic(revealProgress);
        const showcaseOpacity = baseOpacity + ((0.95 - baseOpacity) * easeOutCubic(showcaseProgress));
        const currentSize = Math.round(baseSize + ((revealedSize - baseSize) * eased));
        const currentLeft = Math.round((viewportWidth - currentSize) / 2);
        const currentTop = isMobile && revealProgress > 0.3
            ? Math.round(((viewportHeight - currentSize) / 2) - (16 * eased))
            : Math.round((viewportHeight - currentSize) / 2);
        const currentOpacity = Math.max(baseOpacity + ((1 - baseOpacity) * eased), showcaseOpacity);

        globeContainer.style.position = 'fixed';
        globeContainer.style.left = `${currentLeft}px`;
        globeContainer.style.top = `${currentTop}px`;
        globeContainer.style.right = 'auto';
        globeContainer.style.bottom = 'auto';
        globeContainer.style.margin = '0';
        globeContainer.style.width = `${currentSize}px`;
        globeContainer.style.height = `${currentSize}px`;
        globeContainer.style.opacity = `${currentOpacity}`;

        if (revealProgress < 0.5) {
            globeContainer.style.zIndex = '0';
            globeContainer.style.pointerEvents = 'none';
            if (hint) hint.style.opacity = '0';
            if (allTimeText) allTimeText.classList.remove('visible');
        } else {
            globeContainer.style.zIndex = '100';
            globeContainer.style.pointerEvents = 'auto';
            if (hint) hint.style.opacity = '1';
            if (allTimeText && !isMapOverlayOpen) allTimeText.classList.remove('hidden');

            if (!clickHandlerAttached) {
                clickHandlerAttached = true;
                globeContainer.addEventListener('click', openInteractiveMapFromGlobe, { once: true });
            }
        }
    }

    function easeOutCubic(t) {
        return 1 - Math.pow(1 - t, 3);
    }

    let ticking = false;
    function onScroll() {
        if (!ticking) {
            requestAnimationFrame(() => {
                updateRevealAnimation();
                ticking = false;
            });
            ticking = true;
        }
    }

    triggerGlobeRevealUpdate = updateRevealAnimation;
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });

    // Initial update
    updateRevealAnimation();
}

// =============================================================================
// MAPTOPOSTER LIVE WORLD ATLAS & CARTOGRAPHIC POSTER STUDIO
// Ported from github.com/imarinzone/MapToPoster-node / MapToPoster-go
// =============================================================================

const CURATED_POSTER_CITIES = [
    { name: 'Paris', country: 'France', lat: 48.8566, lng: 2.3522, visits: 0 },
    { name: 'Tokyo', country: 'Japan', lat: 35.6762, lng: 139.6503, visits: 0 },
    { name: 'New York', country: 'United States', lat: 40.7128, lng: -74.0060, visits: 0 },
    { name: 'London', country: 'United Kingdom', lat: 51.5074, lng: -0.1278, visits: 0 },
    { name: 'Rome', country: 'Italy', lat: 41.9028, lng: 12.4964, visits: 0 },
    { name: 'San Francisco', country: 'United States', lat: 37.7749, lng: -122.4194, visits: 0 },
    { name: 'Barcelona', country: 'Spain', lat: 41.3874, lng: 2.1686, visits: 0 },
    { name: 'Sydney', country: 'Australia', lat: -33.8688, lng: 151.2093, visits: 0 }
];

const mapPosterStudioState = {
    themeId: 'midnight_blue',
    mode: 'world', // 'world' | 'city'
    frameId: 'instagram_post',
    radius: 4500,
    selectedCityIndex: 0,
    cities: [],
    customTitle: '',
    customSubtitle: '',
    layers: {
        routes: true,
        water: true,
        parks: true,
        graticule: false
    },
    osmCache: new Map(),
    osmRequestId: 0,
    worldAtlasMeta: null,
    initialized: false
};

function getActiveMapPosterThemeId() {
    if (!window.MapPosterEngine) return mapPosterStudioState.themeId || 'midnight_blue';
    const themes = window.MapPosterEngine.MAP_POSTER_THEMES;
    if (themes[mapPosterStudioState.themeId]) return mapPosterStudioState.themeId;
    return window.MapPosterEngine.DEFAULT_MAP_POSTER_THEME;
}

function getMapPosterTimelineSlice() {
    const activeYear = selectedYear ? parseInt(selectedYear, 10) : null;
    const stats = (activeYear && lastYearStats) ? lastYearStats : (lastAllTimeStats || lastYearStats);
    const locations = activeYear
        ? allLocations.filter((loc) => loc.startTime && new Date(loc.startTime).getFullYear() === activeYear)
        : allLocations;
    const effectiveLocations = locations.length > 0 ? locations : allLocations;
    const visitedCountries = stats && stats.countries
        ? Array.from(stats.countries)
        : Array.from(new Set(effectiveLocations.map((l) => l.country).filter(Boolean)));
    const totalKm = stats ? Math.round((stats.totalDistanceMeters || 0) / 1000) : 0;

    return {
        yearLabel: activeYear ? String(activeYear) : 'All Years',
        visitedCountries,
        locations: effectiveLocations,
        totalKm
    };
}

function renderMapPosterThemeStrip(containerId, compact = false) {
    const container = document.getElementById(containerId);
    if (!container || !window.MapPosterEngine) return;

    const activeId = getActiveMapPosterThemeId();
    container.innerHTML = '';

    window.MapPosterEngine.MAP_POSTER_THEME_LIST.forEach((theme) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'map-poster-theme-btn';
        if (theme.id === activeId) btn.classList.add('is-active');
        btn.dataset.themeId = theme.id;
        btn.setAttribute('role', 'radio');
        btn.setAttribute('aria-checked', String(theme.id === activeId));
        btn.setAttribute('title', `${theme.name} — ${theme.description}`);

        const stack = document.createElement('span');
        stack.className = 'map-poster-swatch-stack';
        stack.setAttribute('aria-hidden', 'true');

        [theme.bg, theme.road_motorway, theme.water].forEach((hex) => {
            const dot = document.createElement('span');
            dot.className = 'map-poster-swatch-dot';
            dot.style.backgroundColor = hex;
            stack.appendChild(dot);
        });

        const label = document.createElement('span');
        label.textContent = theme.name;
        if (compact) {
            label.className = 'text-[11px]';
        }

        btn.appendChild(stack);
        btn.appendChild(label);

        btn.addEventListener('click', () => {
            setActiveMapPosterTheme(theme.id);
        });

        container.appendChild(btn);
    });
}

async function refreshOpenShareMapPosterCard() {
    const dialog = document.getElementById('share-dialog');
    if (!dialog || dialog.classList.contains('hidden')) return;
    if (!sharePreviewState || !sharePreviewState.cards) return;

    const data = buildShareDataset(sharePreviewState.mode, false);
    if (!data) return;

    try {
        const res = await renderShareCardBlob('map_poster', sharePreviewState.mode, data, null);
        const prev = sharePreviewState.cards.map_poster;
        if (prev && prev.url) {
            URL.revokeObjectURL(prev.url);
        }
        const nextUrl = URL.createObjectURL(res.blob);
        sharePreviewState.cards.map_poster = {
            blob: res.blob,
            url: nextUrl,
            filename: res.filename
        };

        const slideImg = document.querySelector('#share-carousel .share-slide[data-template-id="map_poster"] img');
        if (slideImg) {
            slideImg.src = nextUrl;
        }
        if (sharePreviewState.selectedTemplateId === 'map_poster') {
            sharePreviewState.blob = res.blob;
            sharePreviewState.url = nextUrl;
            sharePreviewState.filename = res.filename;
        }
    } catch (err) {
        logError('Failed to update themed share map poster', err);
    }
}

function renderBottomThemeStrip() {
    const container = document.getElementById('bottom-theme-strip');
    if (!container || !window.MapPosterEngine) return;

    const activeId = getActiveMapPosterThemeId();
    container.innerHTML = '';

    window.MapPosterEngine.MAP_POSTER_THEME_LIST.forEach((theme) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'bottom-theme-swatch-btn';
        if (theme.id === activeId) btn.classList.add('is-active');
        btn.dataset.themeId = theme.id;
        btn.setAttribute('role', 'radio');
        btn.setAttribute('aria-checked', String(theme.id === activeId));
        btn.setAttribute('aria-label', `${theme.name} theme`);
        btn.setAttribute('title', `${theme.name} — ${theme.description}`);

        const dot = document.createElement('span');
        dot.className = 'bottom-theme-swatch-dot';
        dot.style.background = `linear-gradient(135deg, ${theme.bg} 52%, ${theme.road_motorway || theme.text} 52%)`;
        btn.appendChild(dot);

        btn.addEventListener('click', () => {
            setActiveMapPosterTheme(theme.id);
        });

        container.appendChild(btn);
    });
}

function getAccessibleContrastColor(hexColor) {
    if (typeof hexColor !== 'string') return '#ffffff';
    let hex = hexColor.trim().replace(/^#/, '');
    if (hex.length === 3) hex = hex.split('').map((c) => c + c).join('');
    if (!/^[0-9a-fA-F]{6}$/.test(hex)) return '#ffffff';
    const r = parseInt(hex.slice(0, 2), 16) / 255;
    const g = parseInt(hex.slice(2, 4), 16) / 255;
    const b = parseInt(hex.slice(4, 6), 16) / 255;
    const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    return lum > 0.52 ? '#0a121e' : '#ffffff';
}

function applyMapPosterThemeCssVars(theme) {
    if (!theme || typeof document === 'undefined') return;
    const rootStyle = document.documentElement.style;
    const toRgba = (window.MapPosterEngine && window.MapPosterEngine.toRgba) || hexToRgba;
    const accent = theme.road_motorway || theme.text;
    const accentSecondary = theme.road_primary || theme.road_secondary || accent;
    const ink = theme.isDark ? '#F8FAFC' : theme.text;
    const inkMuted = theme.isDark ? 'rgba(248, 250, 252, 0.74)' : toRgba(theme.text, 0.76);
    const hairline = theme.isDark ? 'rgba(248, 250, 252, 0.18)' : toRgba(theme.text, 0.22);
    const shadowInk = theme.isDark ? 'rgba(2, 8, 18, 0.72)' : 'rgba(255, 255, 255, 0.45)';
    const surfaceGlass = theme.isDark ? toRgba(theme.bg, 0.8) : toRgba(theme.bg, 0.88);
    const surfaceElevated = theme.isDark ? toRgba(theme.text, 0.09) : toRgba(theme.text, 0.065);
    const surfaceElevatedHover = theme.isDark ? toRgba(theme.text, 0.16) : toRgba(theme.text, 0.12);
    const accentContrast = getAccessibleContrastColor(accent);

    rootStyle.setProperty('--poster-bg', theme.bg);
    rootStyle.setProperty('--poster-water', theme.water || theme.bg);
    rootStyle.setProperty('--poster-parks', theme.parks || theme.bg);
    rootStyle.setProperty('--poster-ink', ink);
    rootStyle.setProperty('--poster-ink-muted', inkMuted);
    rootStyle.setProperty('--poster-accent', accent);
    rootStyle.setProperty('--poster-accent-secondary', accentSecondary);
    rootStyle.setProperty('--poster-accent-contrast', accentContrast);
    rootStyle.setProperty('--poster-accent-soft', toRgba(accent, 0.18));
    rootStyle.setProperty('--poster-hairline', hairline);
    rootStyle.setProperty('--poster-shadow-ink', shadowInk);
    rootStyle.setProperty('--poster-surface-glass', surfaceGlass);
    rootStyle.setProperty('--poster-surface-elevated', surfaceElevated);
    rootStyle.setProperty('--poster-surface-elevated-hover', surfaceElevatedHover);
    rootStyle.setProperty('--kinetic-accent', accent);
    rootStyle.colorScheme = theme.isDark ? 'dark' : 'light';

    if (document.body) {
        document.body.classList.toggle('dark', Boolean(theme.isDark));
    }
}

let endPostersMode = 'year';
let endPostersObjectUrls = [];
let endPostersRequestId = 0;

function clearEndPostersObjectUrls() {
    endPostersObjectUrls.forEach((u) => URL.revokeObjectURL(u));
    endPostersObjectUrls = [];
}

async function renderEndShareablePostersCard() {
    const gallery = document.getElementById('end-posters-gallery');
    if (!gallery || !window.MapPosterEngine) return;
    if (!lastAllTimeStats && !lastYearStats) return;

    const reqId = ++endPostersRequestId;
    const mode = (endPostersMode === 'year' && selectedYear) ? 'year' : 'overall';
    const data = buildShareDataset(mode, false);
    if (!data) return;

    const yearBtn = document.getElementById('end-posters-mode-year');
    const overallBtn = document.getElementById('end-posters-mode-overall');
    if (yearBtn) {
        yearBtn.textContent = selectedYear ? `${selectedYear}` : 'Current Year';
        yearBtn.classList.toggle('is-active', mode === 'year');
        yearBtn.setAttribute('aria-selected', String(mode === 'year'));
    }
    if (overallBtn) {
        overallBtn.classList.toggle('is-active', mode === 'overall');
        overallBtn.setAttribute('aria-selected', String(mode === 'overall'));
    }

    if (document.fonts && document.fonts.ready) {
        await document.fonts.ready.catch(() => {});
    }

    // Order with Map Poster first so the MapToPoster showcase leads the deck
    const orderedTemplates = [
        ...SHARE_CARD_TEMPLATES.filter((t) => t.id === 'map_poster'),
        ...SHARE_CARD_TEMPLATES.filter((t) => t.id !== 'map_poster')
    ];

    const rendered = [];
    for (const tpl of orderedTemplates) {
        if (reqId !== endPostersRequestId) return;
        try {
            const res = await renderShareCardBlob(tpl.id, mode, data, null);
            rendered.push({ tpl, ...res });
        } catch (err) {
            logError(`End poster card render failed for ${tpl.id}`, err);
        }
    }
    if (reqId !== endPostersRequestId) return;

    clearEndPostersObjectUrls();
    gallery.innerHTML = '';

    rendered.forEach(({ tpl, blob, filename }) => {
        const url = URL.createObjectURL(blob);
        endPostersObjectUrls.push(url);

        const item = document.createElement('div');
        item.className = 'end-poster-item';

        const frame = document.createElement('div');
        frame.className = 'end-poster-frame';
        frame.setAttribute('role', 'button');
        frame.setAttribute('tabindex', '0');
        frame.setAttribute('aria-label', `Open ${tpl.label} poster in share dialog`);
        const img = document.createElement('img');
        img.src = url;
        img.alt = `${tpl.label} shareable travel poster`;
        img.loading = 'lazy';
        frame.appendChild(img);
        frame.addEventListener('click', () => openShareDialog(tpl.id, mode));
        frame.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                openShareDialog(tpl.id, mode);
            }
        });

        const meta = document.createElement('div');
        meta.className = 'end-poster-meta';
        const title = document.createElement('span');
        title.className = 'end-poster-title';
        title.textContent = tpl.label;
        meta.appendChild(title);

        const actions = document.createElement('div');
        actions.className = 'end-poster-actions';

        const dlBtn = document.createElement('button');
        dlBtn.type = 'button';
        dlBtn.className = 'end-poster-action-btn is-primary';
        dlBtn.innerHTML = '<span class="material-icons-round text-sm" aria-hidden="true">download</span><span>Save PNG</span>';
        dlBtn.addEventListener('click', () => {
            triggerDownload(blob, filename);
            if (typeof showShareToast === 'function') {
                showShareToast(`Saved ${tpl.label} poster PNG.`, 'success');
            }
        });

        const shareBtn = document.createElement('button');
        shareBtn.type = 'button';
        shareBtn.className = 'end-poster-action-btn';
        shareBtn.innerHTML = '<span class="material-icons-round text-sm" aria-hidden="true">ios_share</span><span>Share</span>';
        shareBtn.addEventListener('click', () => openShareDialog(tpl.id, mode));

        actions.appendChild(dlBtn);
        actions.appendChild(shareBtn);

        item.appendChild(frame);
        item.appendChild(meta);
        item.appendChild(actions);
        gallery.appendChild(item);
    });
}

function setActiveMapPosterTheme(themeId, options = {}) {
    if (!window.MapPosterEngine) return;
    const theme = window.MapPosterEngine.getMapPosterTheme(themeId);
    mapPosterStudioState.themeId = theme.id;

    if (!options.skipSave) {
        try {
            localStorage.setItem('mapPosterTheme', theme.id);
        } catch (_) { /* ignore storage quota */ }
    }

    // Apply MapToPoster palette across the entire page (dark & light cartographic themes!)
    applyMapPosterThemeCssVars(theme);

    // Sync 3D Globe immediately via body attribute watched by components/globe.js
    if (document.body) {
        document.body.setAttribute('data-map-poster-theme', theme.id);
    }
    if (typeof syncPopArtActiveScheme === 'function') {
        syncPopArtActiveScheme();
    }

    // Sync full-screen Google Map styles if initialized
    if (typeof applyGoogleMapTheme === 'function') {
        applyGoogleMapTheme(currentStyle);
    }

    // Sync active state across ALL theme strips (bottom nav dock, studio, end posters)
    document.querySelectorAll('.map-poster-theme-btn, .bottom-theme-swatch-btn').forEach((btn) => {
        const isActive = btn.dataset.themeId === theme.id;
        btn.classList.toggle('is-active', isActive);
        btn.setAttribute('aria-checked', String(isActive));
        if (isActive && btn.classList.contains('bottom-theme-swatch-btn') && typeof btn.scrollIntoView === 'function') {
            btn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
        }
    });

    const labelEl = document.getElementById('map-poster-theme-label');
    if (labelEl) labelEl.textContent = theme.name;

    const descEl = document.getElementById('map-poster-active-theme-desc');
    if (descEl) {
        descEl.textContent = `${theme.name} — ${theme.description}. Applies live to every card, your 3D Globe, and downloadable posters.`;
    }

    if (!options.skipRender) {
        renderWorldAtlasMap();
        renderStudioPosterPreview();
        renderEndShareablePostersCard();
        if (window.TripExplorer) {
            window.TripExplorer.refreshTheme();
        }
        if (window.RecapCollections && typeof window.RecapCollections.refreshTheme === 'function') {
            window.RecapCollections.refreshTheme();
        }
        // If share overlay is open, smoothly cross-fade both versions in the new theme
        const dialog = document.getElementById('share-dialog');
        if (dialog && !dialog.classList.contains('hidden')) {
            generateSharePreview(sharePreviewState.mode, { softUpdate: true });
        }
    }
}

window.getMainGlobe = function getMainGlobe() {
    return globe || bgGlobe || null;
};

window.focusMainGlobeOn = function focusMainGlobeOn(lng, lat, label = '') {
    if (!Number.isFinite(lng) || !Number.isFinite(lat)) return;
    if (globe && typeof globe.focusOn === 'function') {
        globe.focusOn(lng, lat, label);
    } else if (bgGlobe && typeof bgGlobe.focusOn === 'function') {
        bgGlobe.focusOn(lng, lat, label);
    }
};

async function renderWorldAtlasMap() {
    const canvas = document.getElementById('world-atlas-canvas');
    if (!canvas || !window.MapPosterEngine) return;

    if (!countryGeoJSONCache && typeof loadCountryGeoJSON === 'function') {
        try {
            await loadCountryGeoJSON();
        } catch (_) { /* continue gracefully */ }
    }

    const rect = canvas.getBoundingClientRect();
    const cssWidth = Math.max(320, Math.round(rect.width || 960));
    const cssHeight = Math.max(180, Math.round(rect.height || (cssWidth / 2)));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.round(cssWidth * dpr);
    canvas.height = Math.round(cssHeight * dpr);

    const slice = getMapPosterTimelineSlice();
    const themeId = getActiveMapPosterThemeId();

    const meta = window.MapPosterEngine.renderWorldMapPoster(canvas, {
        themeId,
        worldGeoJSON: countryGeoJSONCache,
        visitedCountries: slice.visitedCountries,
        locations: slice.locations,
        totalKm: slice.totalKm,
        isPosterLayout: false,
        showRoutes: mapPosterStudioState.layers.routes,
        showGraticule: mapPosterStudioState.layers.graticule
    });

    mapPosterStudioState.worldAtlasMeta = meta ? { ...meta, dpr } : null;

    const summaryEl = document.getElementById('world-atlas-stats-summary');
    if (summaryEl) {
        const pinCount = meta && Array.isArray(meta.pins) ? meta.pins.length : 0;
        summaryEl.textContent = `${slice.yearLabel} · ${slice.visitedCountries.length} Countries · ${pinCount} Coordinates`;
    }
}

function populatePosterCityOptions() {
    const selectEl = document.getElementById('poster-city-select');
    const slice = getMapPosterTimelineSlice();
    const sourceLocs = slice.locations.length > 0 ? slice.locations : allLocations;

    const bucketMap = new Map();
    sourceLocs.forEach((loc) => {
        if (!Number.isFinite(loc.lat) || !Number.isFinite(loc.lng)) return;
        const cleanName = loc.name && loc.name !== 'Unknown Place' ? String(loc.name).trim() : '';
        const cleanCountry = loc.country ? String(loc.country).trim() : '';
        if (!cleanName && !cleanCountry) return;

        // Group nearby coordinates (~15 km) so city list stays clean
        const key = `${Math.round(loc.lat * 7)}_${Math.round(loc.lng * 7)}`;
        const existing = bucketMap.get(key);
        if (!existing) {
            bucketMap.set(key, {
                name: cleanName || cleanCountry,
                country: cleanCountry || '',
                lat: loc.lat,
                lng: loc.lng,
                visits: 1
            });
        } else {
            existing.visits += 1;
            if ((!existing.name || existing.name === existing.country) && cleanName) {
                existing.name = cleanName;
            }
        }
    });

    const visitedCities = Array.from(bucketMap.values())
        .sort((a, b) => b.visits - a.visits)
        .slice(0, 18);

    const merged = [...visitedCities];
    CURATED_POSTER_CITIES.forEach((fallbackCity) => {
        const alreadyNear = merged.some(
            (c) => Math.hypot(c.lat - fallbackCity.lat, c.lng - fallbackCity.lng) < 0.6
        );
        if (!alreadyNear) {
            merged.push({ ...fallbackCity });
        }
    });

    mapPosterStudioState.cities = merged;
    if (mapPosterStudioState.selectedCityIndex >= merged.length) {
        mapPosterStudioState.selectedCityIndex = 0;
    }

    if (selectEl) {
        selectEl.innerHTML = '';
        merged.forEach((city, idx) => {
            const opt = document.createElement('option');
            opt.value = String(idx);
            const locSuffix = city.country && city.country !== city.name ? `, ${city.country}` : '';
            const visitTag = city.visits > 0 ? ` (${city.visits} ${city.visits === 1 ? 'visit' : 'visits'})` : ' (Featured)';
            opt.textContent = `${city.name}${locSuffix}${visitTag}`;
            selectEl.appendChild(opt);
        });
        selectEl.value = String(mapPosterStudioState.selectedCityIndex);
    }
}

async function fetchCityOsmData(lat, lon, dist) {
    const key = `${lat.toFixed(3)},${lon.toFixed(3)},${Math.round(dist)}`;
    if (mapPosterStudioState.osmCache.has(key)) {
        return mapPosterStudioState.osmCache.get(key);
    }

    const loadingEl = document.getElementById('map-poster-osm-loading');
    const reqId = ++mapPosterStudioState.osmRequestId;
    if (loadingEl) loadingEl.classList.remove('hidden');

    try {
        const url = `/api/osm/map?lat=${encodeURIComponent(lat.toFixed(5))}&lon=${encodeURIComponent(lon.toFixed(5))}&dist=${encodeURIComponent(Math.round(dist))}`;
        const resp = await fetch(url);
        if (!resp.ok) {
            throw new Error(`HTTP ${resp.status}`);
        }
        const data = await resp.json();
        if (data && Array.isArray(data.roads)) {
            mapPosterStudioState.osmCache.set(key, data);
        }
        return data;
    } catch (err) {
        logError('OSM street data fetch failed, using regional fallback', err);
        return null;
    } finally {
        if (loadingEl && reqId === mapPosterStudioState.osmRequestId) {
            loadingEl.classList.add('hidden');
        }
    }
}

function getPosterTypographyConfig() {
    const slice = getMapPosterTimelineSlice();
    const theme = window.MapPosterEngine.getMapPosterTheme(getActiveMapPosterThemeId());
    const isCity = mapPosterStudioState.mode === 'city';
    const activeCity = mapPosterStudioState.cities[mapPosterStudioState.selectedCityIndex] || CURATED_POSTER_CITIES[0];

    const defaultTitle = isCity
        ? activeCity.name
        : (selectedYear ? `${selectedYear} ATLAS` : 'WORLD ATLAS');
    const defaultSubtitle = isCity
        ? (activeCity.country || 'STREET MAP')
        : `${slice.visitedCountries.length} Countries · ${slice.totalKm.toLocaleString()} km`;

    return {
        slice,
        theme,
        activeCity,
        title: (mapPosterStudioState.customTitle || '').trim() || defaultTitle,
        subtitle: (mapPosterStudioState.customSubtitle || '').trim() || defaultSubtitle,
        defaultTitle,
        defaultSubtitle
    };
}

function syncPosterInputPlaceholders() {
    if (!window.MapPosterEngine) return;
    const cfg = getPosterTypographyConfig();
    const titleInput = document.getElementById('poster-title-input');
    const subInput = document.getElementById('poster-subtitle-input');
    if (titleInput) titleInput.placeholder = cfg.defaultTitle.toUpperCase();
    if (subInput) subInput.placeholder = cfg.defaultSubtitle;
}

async function renderPosterToCanvas(canvas, exportFullRes = false) {
    if (!canvas || !window.MapPosterEngine) return;

    const frame = window.MapPosterEngine.MAP_POSTER_FRAMES[mapPosterStudioState.frameId]
        || window.MapPosterEngine.MAP_POSTER_FRAMES.instagram_post;
    const scaleFactor = exportFullRes ? 1 : 0.65;
    canvas.width = Math.round(frame.width * scaleFactor);
    canvas.height = Math.round(frame.height * scaleFactor);

    if (!countryGeoJSONCache && typeof loadCountryGeoJSON === 'function') {
        try {
            await loadCountryGeoJSON();
        } catch (_) { /* continue gracefully */ }
    }

    const cfg = getPosterTypographyConfig();
    const themeId = cfg.theme.id;

    if (mapPosterStudioState.mode === 'city') {
        const city = cfg.activeCity;
        const osmData = await fetchCityOsmData(city.lat, city.lng, mapPosterStudioState.radius);
        window.MapPosterEngine.renderCityMapPoster(canvas, {
            themeId,
            lat: city.lat,
            lon: city.lng,
            dist: mapPosterStudioState.radius,
            city: cfg.title,
            country: cfg.subtitle,
            kicker: cfg.slice.yearLabel || 'TRAVEL RECAP',
            osmData,
            worldGeoJSON: countryGeoJSONCache,
            layers: {
                roads: mapPosterStudioState.layers.routes,
                water: mapPosterStudioState.layers.water,
                parks: mapPosterStudioState.layers.parks,
                railways: mapPosterStudioState.layers.graticule
            }
        });
    } else {
        window.MapPosterEngine.renderWorldMapPoster(canvas, {
            themeId,
            worldGeoJSON: countryGeoJSONCache,
            visitedCountries: cfg.slice.visitedCountries,
            locations: cfg.slice.locations,
            totalKm: cfg.slice.totalKm,
            isPosterLayout: true,
            showRoutes: mapPosterStudioState.layers.routes,
            showGraticule: mapPosterStudioState.layers.graticule,
            kicker: cfg.slice.yearLabel,
            title: cfg.title,
            subtitle: cfg.subtitle,
            coords: 'MYTRAVELRECAP.COM'
        });
    }
}

async function renderStudioPosterPreview() {
    const canvas = document.getElementById('map-poster-preview-canvas');
    if (!canvas || !window.MapPosterEngine) return;
    syncPosterInputPlaceholders();
    await renderPosterToCanvas(canvas, false);
}

async function downloadStudioPosterPng() {
    if (!window.MapPosterEngine) return;
    const downloadBtn = document.getElementById('poster-download-btn');
    if (downloadBtn) downloadBtn.disabled = true;

    try {
        if (document.fonts && document.fonts.ready) {
            await document.fonts.ready.catch(() => {});
        }
        const exportCanvas = document.createElement('canvas');
        await renderPosterToCanvas(exportCanvas, true);
        const blob = await new Promise((resolve) => exportCanvas.toBlob(resolve, 'image/png'));
        if (!blob) throw new Error('Poster export failed');

        const cfg = getPosterTypographyConfig();
        const safeSlug = cfg.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'atlas';
        const filename = `maptoposter-${safeSlug}-${cfg.theme.id}-${mapPosterStudioState.frameId}.png`;
        triggerDownload(blob, filename);
        if (typeof showShareToast === 'function') {
            showShareToast(`Downloaded ${cfg.theme.name} poster PNG.`, 'success');
        }
    } catch (err) {
        logError('Failed to export MapToPoster PNG', err);
        if (typeof showShareToast === 'function') {
            showShareToast('Could not export poster PNG. Please try again.', 'error');
        }
    } finally {
        if (downloadBtn) downloadBtn.disabled = false;
    }
}

function refreshMapPosterStudio() {
    if (!window.MapPosterEngine) return;
    if (!mapPosterStudioState.initialized) {
        initMapPosterStudio();
    }
    populatePosterCityOptions();
    syncPosterInputPlaceholders();
    renderWorldAtlasMap();
    renderStudioPosterPreview();
    renderEndShareablePostersCard();
}

function initMapPosterStudio() {
    if (mapPosterStudioState.initialized || !window.MapPosterEngine) return;
    mapPosterStudioState.initialized = true;

    // Restore persisted MapToPoster theme
    try {
        const savedTheme = localStorage.getItem('mapPosterTheme');
        if (savedTheme && window.MapPosterEngine.MAP_POSTER_THEMES[savedTheme]) {
            mapPosterStudioState.themeId = savedTheme;
        }
    } catch (_) { /* ignore */ }

    renderBottomThemeStrip();
    renderMapPosterThemeStrip('map-poster-theme-strip', false);
    renderMapPosterThemeStrip('end-posters-theme-strip', true);
    setActiveMapPosterTheme(mapPosterStudioState.themeId, { skipSave: true, skipRender: true });

    function openTripOnWorldMap(trip) {
        if (!trip || !window.TripExplorer) return;
        const mapOverlay = document.getElementById('map-overlay');
        if (!mapOverlay) return;

        isMapOverlayOpen = true;
        setMobileModalOpen(true);
        mapOverlay.classList.remove('hidden');

        // Hide all-pins markers while inspecting a single trip route so the route & emojis are crystal clear
        if (markersOverlay) {
            markersOverlay.setMap(null);
            markersOverlay = null;
        }

        ensureMapLibrariesLoaded().then(() => {
            requestAnimationFrame(() => {
                if (!isMapInitialized) {
                    initMap();
                }
                if (map) {
                    applyGoogleMapTheme(currentStyle);
                    window.TripExplorer.showTripOnMapOverlay(trip, map);
                } else {
                    window.TripExplorer.showTripOnMapOverlay(trip, null);
                }
            });
        }).catch(() => {
            // Seamlessly render the cartographic trip map inside the same #map-overlay if Google Maps API key is unavailable
            window.TripExplorer.showTripOnMapOverlay(trip, null);
        });
    }

    if (window.TripExplorer) {
        window.TripExplorer.init({
            geoJSON: countryGeoJSONCache || null,
            getTheme: () => window.MapPosterEngine.getMapPosterTheme(getActiveMapPosterThemeId()),
            onOpenTripOnMap: openTripOnWorldMap,
            onShareTrip: (trip) => {
                if (trip) {
                    openShareDialog('trips', null, 'trip_replay', trip.id);
                }
            },
            onShowAllPins: () => {
                ensureMapLibrariesLoaded().then(() => {
                    if (!isMapInitialized) initMap();
                    if (map) {
                        applyGoogleMapTheme(currentStyle);
                        renderMarkers();
                    }
                }).catch(() => {});
            }
        });
    }

    // Wire end Shareable Posters card timeframe tabs
    const endYearBtn = document.getElementById('end-posters-mode-year');
    const endOverallBtn = document.getElementById('end-posters-mode-overall');
    if (endYearBtn) {
        endYearBtn.addEventListener('click', () => {
            endPostersMode = 'year';
            renderEndShareablePostersCard();
        });
    }
    if (endOverallBtn) {
        endOverallBtn.addEventListener('click', () => {
            endPostersMode = 'overall';
            renderEndShareablePostersCard();
        });
    }

    // Mode tabs: World Map vs City Street Map
    const modeWorldBtn = document.getElementById('poster-mode-world');
    const modeCityBtn = document.getElementById('poster-mode-city');
    const cityControlsEl = document.getElementById('poster-city-controls');

    function setPosterMode(nextMode) {
        mapPosterStudioState.mode = nextMode === 'city' ? 'city' : 'world';
        const isCity = mapPosterStudioState.mode === 'city';
        if (modeWorldBtn) {
            modeWorldBtn.classList.toggle('is-active', !isCity);
            modeWorldBtn.setAttribute('aria-selected', String(!isCity));
        }
        if (modeCityBtn) {
            modeCityBtn.classList.toggle('is-active', isCity);
            modeCityBtn.setAttribute('aria-selected', String(isCity));
        }
        if (cityControlsEl) {
            cityControlsEl.classList.toggle('hidden', !isCity);
        }
        renderStudioPosterPreview();
    }

    if (modeWorldBtn) modeWorldBtn.addEventListener('click', () => setPosterMode('world'));
    if (modeCityBtn) modeCityBtn.addEventListener('click', () => setPosterMode('city'));

    // City selector
    const citySelect = document.getElementById('poster-city-select');
    if (citySelect) {
        citySelect.addEventListener('change', () => {
            mapPosterStudioState.selectedCityIndex = parseInt(citySelect.value, 10) || 0;
            renderStudioPosterPreview();
        });
    }

    // Radius slider
    const radiusRange = document.getElementById('poster-radius-range');
    const radiusVal = document.getElementById('poster-radius-value');
    let radiusTimer = null;
    if (radiusRange) {
        radiusRange.addEventListener('input', () => {
            const val = parseInt(radiusRange.value, 10) || 4500;
            mapPosterStudioState.radius = val;
            if (radiusVal) radiusVal.textContent = `${(val / 1000).toFixed(1)} km`;
            clearTimeout(radiusTimer);
            radiusTimer = setTimeout(() => {
                if (mapPosterStudioState.mode === 'city') {
                    renderStudioPosterPreview();
                }
            }, 220);
        });
    }

    // Title & Subtitle inputs
    const titleInput = document.getElementById('poster-title-input');
    const subInput = document.getElementById('poster-subtitle-input');
    let textTimer = null;
    const scheduleTextPreview = () => {
        clearTimeout(textTimer);
        textTimer = setTimeout(() => renderStudioPosterPreview(), 120);
    };
    if (titleInput) {
        titleInput.addEventListener('input', () => {
            mapPosterStudioState.customTitle = titleInput.value;
            scheduleTextPreview();
        });
    }
    if (subInput) {
        subInput.addEventListener('input', () => {
            mapPosterStudioState.customSubtitle = subInput.value;
            scheduleTextPreview();
        });
    }

    // Frame aspect ratio buttons
    document.querySelectorAll('#poster-frame-buttons .poster-frame-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
            const frameId = btn.dataset.frameId;
            if (!frameId || !window.MapPosterEngine.MAP_POSTER_FRAMES[frameId]) return;
            mapPosterStudioState.frameId = frameId;
            document.querySelectorAll('#poster-frame-buttons .poster-frame-btn').forEach((other) => {
                other.classList.toggle('is-active', other.dataset.frameId === frameId);
            });
            renderStudioPosterPreview();
        });
    });

    // Layer toggle buttons
    document.querySelectorAll('.poster-layer-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
            const layerKey = btn.dataset.layer;
            if (!layerKey || !(layerKey in mapPosterStudioState.layers)) return;
            const nextVal = !mapPosterStudioState.layers[layerKey];
            mapPosterStudioState.layers[layerKey] = nextVal;
            btn.classList.toggle('is-active', nextVal);
            btn.setAttribute('aria-pressed', String(nextVal));
            renderWorldAtlasMap();
            renderStudioPosterPreview();
        });
    });

    // Download PNG button
    const downloadBtn = document.getElementById('poster-download-btn');
    if (downloadBtn) {
        downloadBtn.addEventListener('click', downloadStudioPosterPng);
    }

    // Open full-screen themed map button
    const openFullMapBtn = document.getElementById('poster-open-map-btn');
    if (openFullMapBtn) {
        openFullMapBtn.addEventListener('click', () => {
            const mobileMapBtn = document.getElementById('mobile-open-map-btn');
            if (mobileMapBtn) {
                mobileMapBtn.click();
                return;
            }
            const mapOverlay = document.getElementById('map-overlay');
            if (mapOverlay) {
                isMapOverlayOpen = true;
                mapOverlay.classList.remove('hidden');
                ensureMapLibrariesLoaded().then(() => {
                    if (!isMapInitialized) initMap();
                    if (map) {
                        applyGoogleMapTheme(currentStyle);
                        renderMarkers();
                    }
                }).catch(() => {});
            }
        });
    }

    // Interactive coordinate hover tooltip on the live World Map canvas
    const worldCanvas = document.getElementById('world-atlas-canvas');
    const tooltipEl = document.getElementById('world-atlas-tooltip');
    if (worldCanvas && tooltipEl) {
        worldCanvas.addEventListener('pointermove', (e) => {
            const meta = mapPosterStudioState.worldAtlasMeta;
            if (!meta || !Array.isArray(meta.pins) || meta.pins.length === 0) {
                tooltipEl.classList.add('hidden');
                return;
            }
            const rect = worldCanvas.getBoundingClientRect();
            const scaleX = worldCanvas.width / Math.max(1, rect.width);
            const scaleY = worldCanvas.height / Math.max(1, rect.height);
            const cx = (e.clientX - rect.left) * scaleX;
            const cy = (e.clientY - rect.top) * scaleY;
            const hitRadius = 18 * (meta.dpr || 1);

            let closest = null;
            let bestDist = hitRadius;
            for (const pin of meta.pins) {
                const [px, py] = meta.projectFn(pin.lng, pin.lat);
                const d = Math.hypot(cx - px, cy - py);
                if (d < bestDist) {
                    bestDist = d;
                    closest = pin;
                }
            }

            if (closest) {
                const label = (closest.name && closest.name !== 'Unknown Place')
                    ? closest.name
                    : (closest.country || 'Visited Coordinate');
                const sub = closest.country && closest.country !== label ? ` · ${closest.country}` : '';
                const coords = window.MapPosterEngine.formatPosterCoordinates(closest.lat, closest.lng);
                tooltipEl.textContent = `${label}${sub} (${coords})`;
                const leftPct = Math.min(82, Math.max(8, ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100));
                const topPx = Math.max(10, (e.clientY - rect.top) - 42);
                tooltipEl.style.left = `${leftPct}%`;
                tooltipEl.style.top = `${topPx}px`;
                tooltipEl.style.transform = 'translateX(-50%)';
                tooltipEl.classList.remove('hidden');
            } else {
                tooltipEl.classList.add('hidden');
            }
        });
        worldCanvas.addEventListener('pointerleave', () => {
            tooltipEl.classList.add('hidden');
        });
    }

    // Re-render live world map cleanly on viewport resize
    let atlasResizeTimer = null;
    window.addEventListener('resize', () => {
        clearTimeout(atlasResizeTimer);
        atlasResizeTimer = setTimeout(() => {
            const dashboard = document.getElementById('dashboard-content');
            if (dashboard && !dashboard.classList.contains('hidden')) {
                renderWorldAtlasMap();
            }
        }, 160);
    }, { passive: true });
}
