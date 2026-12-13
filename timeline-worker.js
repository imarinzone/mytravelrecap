/**
 * Web Worker: read & parse large (50MB–150MB+) Google Timeline JSON off the main thread,
 * extract visits/locations/stats/trips + route polylines, and strip bulky raw GPS arrays before postMessage.
 */
const WORKER_ASSET_VERSION = '20261213d';
importScripts(
    'https://cdn.jsdelivr.net/npm/rbush@3.0.1/rbush.min.js',
    `timeline-utils.js?v=${WORKER_ASSET_VERSION}`
);

function getTimelineUtils() {
    let utils = (typeof self !== 'undefined' && self.timelineUtils) || (typeof timelineUtils !== 'undefined' ? timelineUtils : null);
    if (!utils || typeof utils.extractTrips !== 'function') {
        try {
            importScripts(`timeline-utils.js?v=${WORKER_ASSET_VERSION}&cb=${Date.now()}`);
            utils = (typeof self !== 'undefined' && self.timelineUtils) || (typeof timelineUtils !== 'undefined' ? timelineUtils : null);
        } catch (reloadErr) {
            // Fall through and let caller handle gracefully
        }
    }
    return utils;
}

self.onmessage = async function (e) {
    const { file, jsonText: rawJsonText, countryGeoJSON, probabilityThreshold } = e.data || {};
    try {
        const utils = getTimelineUtils();
        if (!utils || typeof utils.processTimelineData !== 'function') {
            throw new Error('Timeline utilities failed to load in worker.');
        }

        if (countryGeoJSON && typeof utils.setCountryGeoJSON === 'function') {
            utils.setCountryGeoJSON(countryGeoJSON);
        }

        let jsonText = rawJsonText;
        if (!jsonText && file && typeof file.text === 'function') {
            const sizeMb = file.size ? (file.size / (1024 * 1024)).toFixed(1) : null;
            self.postMessage({
                type: 'progress',
                message: sizeMb ? `Reading ${sizeMb} MB timeline file…` : 'Reading timeline file…'
            });
            jsonText = await file.text();
        } else if (!jsonText && file && typeof FileReaderSync !== 'undefined') {
            const reader = new FileReaderSync();
            jsonText = reader.readAsText(file);
        }

        if (!jsonText) {
            throw new Error('No timeline JSON content received.');
        }

        self.postMessage({ type: 'progress', message: 'Parsing timeline JSON…' });
        const json = JSON.parse(jsonText);
        // Release raw 50MB+ string immediately for GC
        jsonText = null;

        const segments = utils.getSegmentsFromData(json);
        if (!segments.length) {
            const hint = Array.isArray(json)
                ? ' (root array was empty)'
                : ` (expected semanticSegments, timelineObjects, or root array; got keys: ${Object.keys(json).slice(0, 5).join(', ')})`;
            throw new Error('Invalid JSON structure. No timeline segments found' + hint);
        }

        self.postMessage({ type: 'progress', message: `Analyzing ${segments.length.toLocaleString()} timeline segments…` });
        const options = probabilityThreshold != null ? { probabilityThreshold } : {};
        const processed = utils.processTimelineData(json, options);

        self.postMessage({ type: 'progress', message: 'Detecting trips & building route lines…' });
        const trips = typeof utils.extractTrips === 'function'
            ? utils.extractTrips(processed.allSegments)
            : null;
        const initialStats = utils.calculateStats(processed.allSegments);
        const initialAdvancedStats = utils.calculateAdvancedStats(processed.allSegments);

        // Strip bulky raw timelinePath arrays before sending across Worker boundary
        const lightSegments = typeof utils.stripHeavyPathsFromSegments === 'function'
            ? utils.stripHeavyPathsFromSegments(processed.allSegments)
            : processed.allSegments;

        const payload = {
            type: 'result',
            allSegments: lightSegments,
            allLocations: processed.allLocations,
            years: processed.years,
            trips,
            initialStats: {
                totalDistanceMeters: initialStats.totalDistanceMeters,
                totalVisits: initialStats.totalVisits,
                countries: Array.from(initialStats.countries),
                transport: initialStats.transport,
                visits: initialStats.visits,
                visitTypes: initialStats.visitTypes
            },
            initialAdvancedStats
        };
        self.postMessage(payload);
    } catch (err) {
        const msg = err && err.message ? err.message : String(err);
        if (typeof console !== 'undefined' && console.error) {
            console.error('[timeline-worker] Parse/process error:', msg, err);
        }
        self.postMessage({ type: 'error', error: msg });
    }
};
