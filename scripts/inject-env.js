#!/usr/bin/env node
/**
 * Injects environment variables into config.js at build time for static deployments (e.g. Vercel).
 * Set GOOGLE_MAPS_API_KEY (or VITE_GOOGLE_MAPS_API_KEY / GOOGLE_PLACES_API_KEY) in Vercel Project Settings -> Environment Variables.
 */

const fs = require('fs');
const path = require('path');

const isStaticBuildEnv = Boolean(
    process.env.VERCEL ||
    process.env.NETLIFY ||
    process.env.CF_PAGES ||
    process.env.GITHUB_ACTIONS ||
    process.env.CI ||
    process.env.INJECT_CONFIG_ENV === 'true'
);

const key = (
    process.env.GOOGLE_MAPS_API_KEY ||
    process.env.VITE_GOOGLE_MAPS_API_KEY ||
    process.env.GOOGLE_PLACES_API_KEY ||
    ''
).trim();
const configPath = path.join(__dirname, '..', 'config.js');

// Only overwrite config.js during static deployment builds (e.g. Vercel) when a key is provided.
// Locally and in AI Studio dev/preview (which serves /api/maps/config), keep config.js clean without secrets.
if (!isStaticBuildEnv || !key) {
    console.log('Skipping config.js key injection; leaving config.js unchanged');
    process.exit(0);
}

const content = `// App config – generated at build time (loaded before script.js)
window.__APP_CONFIG__ = {
    MARKER_CLUSTER_THRESHOLD: 500,
    HEATMAP_THRESHOLD: 500,
    /** Min visit probability (0–1) to include when parsing timeline; visits below are excluded. Default 0 = include all. */
    PROBABILITY_THRESHOLD: 0.8,
    MARKER_BATCH_SIZE: 200,
    SHARE_IMAGE_WIDTH: 1080,
    SHARE_IMAGE_HEIGHT: 1920,
    DATA_DEMO_URL: 'data/demo.json',
    GEOJSON_COUNTRIES_URL: 'data/countries.geojson',
    /** Google Maps Platform API key injected at build time from environment variables. */
    GOOGLE_MAPS_API_KEY: ${JSON.stringify(key)},
    /** Legacy alias kept for backward compatibility. */
    GOOGLE_PLACES_API_KEY: ${JSON.stringify(key)}
};
`;

fs.writeFileSync(configPath, content, 'utf8');
console.log('config.js written with Google Maps Platform API key from environment');
