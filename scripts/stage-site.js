#!/usr/bin/env node
/**
 * Stages the public static site into _site/ for static hosting (Cloudflare Pages, GitHub Pages, ...).
 * Copies only the files the browser needs; server-side and build files are excluded.
 * Run after `npm run build` so the built tailwind.css and config.js are included.
 */

const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const out = path.join(root, '_site');

const files = [
    'index.html',
    'leaderboard.html',
    'wrapped.html',
    'config.js',
    'firebase-applet-config.json',
    'script.js',
    'timeline-utils.js',
    'timeline-worker.js',
    'geodata-cache.js',
    'tailwind.css',
    'favicon.svg',
    'favicon.ico',
    'robots.txt',
    'sitemap.xml',
    'BingSiteAuth.xml',
    'LICENSE',
    '_headers'
];

const dirs = ['components', 'data', 'assets', 'public'];

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });

for (const file of files) {
    const src = path.join(root, file);
    if (fs.existsSync(src)) {
        fs.copyFileSync(src, path.join(out, file));
    }
}

for (const dir of dirs) {
    const src = path.join(root, dir);
    if (fs.existsSync(src)) {
        fs.cpSync(src, path.join(out, dir), { recursive: true });
    }
}

console.log(`Staged static site in ${path.relative(process.cwd(), out) || '_site'}`);
