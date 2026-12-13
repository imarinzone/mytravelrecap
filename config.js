// App config – edit values here (loaded before script.js)
window.__APP_CONFIG__ = {
    MARKER_CLUSTER_THRESHOLD: 500,
    HEATMAP_THRESHOLD: 500,
    /** Min visit probability (0–1) to include when parsing timeline; visits below are excluded. Default 0 = include all. */
    PROBABILITY_THRESHOLD: 0.8,
    MARKER_BATCH_SIZE: 200,
    SHARE_IMAGE_WIDTH: 1080,
    SHARE_IMAGE_HEIGHT: 1920,
    DATA_DEMO_URL: 'assets/demo-timeline.json',
    GEOJSON_COUNTRIES_URL: 'data/countries.geojson',
    /** Google Maps Platform API key (Maps JS API + Places API New). Leave empty in source control; injected at build time on Vercel via env GOOGLE_MAPS_API_KEY (or VITE_GOOGLE_MAPS_API_KEY / GOOGLE_PLACES_API_KEY). */
    GOOGLE_MAPS_API_KEY: '',
    /** Legacy alias kept for backward compatibility. */
    GOOGLE_PLACES_API_KEY: ''
};
