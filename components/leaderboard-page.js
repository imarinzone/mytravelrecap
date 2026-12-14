/**
 * Controller for /leaderboard — visually identical to the main My Travel Recap page:
 *  - Spinning 3D Globe in the background synced with all 17 MapToPoster themes
 *  - Same Top Floating Nav Bar (for each leaderboard stat) and Bottom Theme + Nav Bar
 *  - Verified Digital Passport display + PNG download for every opted-in leaderboard traveler
 */
(function () {
    'use strict';

    let currentSort = 'distance';
    let currentYear = null;
    let availableYears = [];
    let currentCountry = null;
    let availableCountries = [];
    let currentSearch = '';
    let selectedUserId = null;
    let spotlightEntry = null;
    let searchTimer = null;
    let loadSeq = 0;
    let activeThemeId = 'midnight_blue';
    let bgGlobe = null;
    let currentUserEntry = null;
    let latestEntries = [];
    let modalEntry = null;
    let modalObjectUrl = null;
    let modalBlob = null;

    const VALID_SORTS = new Set(['distance', 'countries', 'states', 'trips', 'co2']);

    function parseYearParam(raw) {
        if (raw === undefined || raw === null) return null;
        const str = String(raw).trim();
        if (!/^\d{4}$/.test(str)) return null;
        const num = Number.parseInt(str, 10);
        if (!Number.isInteger(num) || num < 1995 || num > 2100) return null;
        return num;
    }

    function parseCountryParam(raw) {
        if (raw === undefined || raw === null) return null;
        const str = String(raw).trim().toUpperCase();
        return /^[A-Z]{2}$/.test(str) ? str : null;
    }

    const SORT_LABELS = {
        distance: 'Ranked by Total Distance',
        countries: 'Ranked by Countries Explored',
        states: 'Ranked by States & Regions',
        trips: 'Ranked by Trips Detected',
        co2: 'Ranked by CO₂ Saved'
    };

    const CONTINENT_BY_ISO2 = {
        // Africa
        DZ: 'AF', AO: 'AF', BJ: 'AF', BW: 'AF', BF: 'AF', BI: 'AF', CV: 'AF', CM: 'AF', CF: 'AF', TD: 'AF', KM: 'AF',
        CG: 'AF', CD: 'AF', CI: 'AF', DJ: 'AF', EG: 'AF', GQ: 'AF', ER: 'AF', SZ: 'AF', ET: 'AF', GA: 'AF', GM: 'AF',
        GH: 'AF', GN: 'AF', GW: 'AF', KE: 'AF', LS: 'AF', LR: 'AF', LY: 'AF', MG: 'AF', MW: 'AF', ML: 'AF', MR: 'AF',
        MU: 'AF', MA: 'AF', MZ: 'AF', NA: 'AF', NE: 'AF', NG: 'AF', RW: 'AF', ST: 'AF', SN: 'AF', SC: 'AF', SL: 'AF',
        SO: 'AF', ZA: 'AF', SS: 'AF', SD: 'AF', TZ: 'AF', TG: 'AF', TN: 'AF', UG: 'AF', ZM: 'AF', ZW: 'AF',
        // Asia
        AF: 'AS', AM: 'AS', AZ: 'AS', BH: 'AS', BD: 'AS', BT: 'AS', BN: 'AS', KH: 'AS', CN: 'AS', CY: 'AS', GE: 'AS',
        HK: 'AS', IN: 'AS', ID: 'AS', IR: 'AS', IQ: 'AS', IL: 'AS', JP: 'AS', JO: 'AS', KZ: 'AS', KW: 'AS', KG: 'AS',
        LA: 'AS', LB: 'AS', MO: 'AS', MY: 'AS', MV: 'AS', MN: 'AS', MM: 'AS', NP: 'AS', KP: 'AS', OM: 'AS', PK: 'AS',
        PS: 'AS', PH: 'AS', QA: 'AS', SA: 'AS', SG: 'AS', KR: 'AS', LK: 'AS', SY: 'AS', TW: 'AS', TJ: 'AS', TH: 'AS',
        TL: 'AS', TR: 'AS', TM: 'AS', AE: 'AS', UZ: 'AS', VN: 'AS', YE: 'AS',
        // Europe
        AL: 'EU', AD: 'EU', AT: 'EU', BY: 'EU', BE: 'EU', BA: 'EU', BG: 'EU', HR: 'EU', CZ: 'EU', DK: 'EU', EE: 'EU',
        FI: 'EU', FR: 'EU', DE: 'EU', GR: 'EU', HU: 'EU', IS: 'EU', IE: 'EU', IT: 'EU', XK: 'EU', LV: 'EU', LI: 'EU',
        LT: 'EU', LU: 'EU', MT: 'EU', MD: 'EU', MC: 'EU', ME: 'EU', NL: 'EU', MK: 'EU', NO: 'EU', PL: 'EU', PT: 'EU',
        RO: 'EU', RU: 'EU', SM: 'EU', RS: 'EU', SK: 'EU', SI: 'EU', ES: 'EU', SE: 'EU', CH: 'EU', UA: 'EU', GB: 'EU',
        VA: 'EU',
        // North America
        AG: 'NA', BS: 'NA', BB: 'NA', BZ: 'NA', CA: 'NA', CR: 'NA', CU: 'NA', DM: 'NA', DO: 'NA', SV: 'NA', GD: 'NA',
        GT: 'NA', HT: 'NA', HN: 'NA', JM: 'NA', MX: 'NA', NI: 'NA', PA: 'NA', KN: 'NA', LC: 'NA', VC: 'NA', TT: 'NA',
        US: 'NA', PR: 'NA',
        // South America
        AR: 'SA', BO: 'SA', BR: 'SA', CL: 'SA', CO: 'SA', EC: 'SA', GY: 'SA', PY: 'SA', PE: 'SA', SR: 'SA', UY: 'SA',
        VE: 'SA',
        // Oceania
        AU: 'OC', FJ: 'OC', KI: 'OC', MH: 'OC', FM: 'OC', NR: 'OC', NZ: 'OC', PW: 'OC', PG: 'OC', WS: 'OC', SB: 'OC',
        TO: 'OC', TV: 'OC', VU: 'OC'
    };

    function countContinents(codes) {
        const list = Array.isArray(codes) ? codes : [];
        const set = new Set();
        for (let i = 0; i < list.length; i++) {
            const c = CONTINENT_BY_ISO2[String(list[i] || '').toUpperCase()];
            if (c) set.add(c);
        }
        return set.size;
    }

    function getCountryLabelByCode(code) {
        const upper = String(code || '').toUpperCase();
        if (!upper) return '';
        if (window.CountryFlags && typeof window.CountryFlags.getCountryMetaByCode === 'function') {
            const meta = window.CountryFlags.getCountryMetaByCode(upper);
            if (meta && meta.name) return meta.name;
        }
        return upper;
    }

    function getCountryTotalStatesByCode(code) {
        const upper = String(code || '').toUpperCase();
        if (!upper) return null;
        if (window.CountryFlags && typeof window.CountryFlags.getCountryMetaByCode === 'function') {
            const meta = window.CountryFlags.getCountryMetaByCode(upper);
            if (meta && Number.isFinite(Number(meta.totalStates)) && Number(meta.totalStates) > 0) {
                return Math.round(Number(meta.totalStates));
            }
        }
        return null;
    }

    function hexToRgba(hex, alpha = 1) {
        if (window.MapPosterEngine && typeof window.MapPosterEngine.toRgba === 'function') {
            return window.MapPosterEngine.toRgba(hex, alpha);
        }
        let clean = String(hex || '#0A1628').replace(/^#/, '');
        if (clean.length === 3) clean = clean.split('').map((c) => c + c).join('');
        if (!/^[0-9a-fA-F]{6}$/.test(clean)) return `rgba(10, 22, 40, ${alpha})`;
        return `rgba(${parseInt(clean.slice(0, 2), 16)}, ${parseInt(clean.slice(2, 4), 16)}, ${parseInt(clean.slice(4, 6), 16)}, ${alpha})`;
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
        const accent = theme.road_motorway || theme.text;
        const accentSecondary = theme.road_primary || theme.road_secondary || accent;
        const ink = theme.isDark ? '#F8FAFC' : theme.text;
        const inkMuted = theme.isDark ? 'rgba(248, 250, 252, 0.74)' : hexToRgba(theme.text, 0.76);
        const hairline = theme.isDark ? 'rgba(248, 250, 252, 0.18)' : hexToRgba(theme.text, 0.22);
        const shadowInk = theme.isDark ? 'rgba(2, 8, 18, 0.72)' : 'rgba(255, 255, 255, 0.45)';
        const surfaceGlass = theme.isDark ? hexToRgba(theme.bg, 0.8) : hexToRgba(theme.bg, 0.88);
        const surfaceElevated = theme.isDark ? hexToRgba(theme.text, 0.09) : hexToRgba(theme.text, 0.065);
        const surfaceElevatedHover = theme.isDark ? hexToRgba(theme.text, 0.16) : hexToRgba(theme.text, 0.12);
        const accentContrast = getAccessibleContrastColor(accent);

        rootStyle.setProperty('--poster-bg', theme.bg);
        rootStyle.setProperty('--poster-water', theme.water || theme.bg);
        rootStyle.setProperty('--poster-parks', theme.parks || theme.bg);
        rootStyle.setProperty('--poster-ink', ink);
        rootStyle.setProperty('--poster-ink-muted', inkMuted);
        rootStyle.setProperty('--poster-accent', accent);
        rootStyle.setProperty('--poster-accent-secondary', accentSecondary);
        rootStyle.setProperty('--poster-accent-contrast', accentContrast);
        rootStyle.setProperty('--poster-accent-soft', hexToRgba(accent, 0.18));
        rootStyle.setProperty('--poster-hairline', hairline);
        rootStyle.setProperty('--poster-shadow-ink', shadowInk);
        rootStyle.setProperty('--poster-surface-glass', surfaceGlass);
        rootStyle.setProperty('--poster-surface-elevated', surfaceElevated);
        rootStyle.setProperty('--poster-surface-elevated-hover', surfaceElevatedHover);
        rootStyle.setProperty('--kinetic-accent', accent);
        rootStyle.colorScheme = theme.isDark ? 'dark' : 'light';

        if (document.body) {
            document.body.classList.toggle('dark', Boolean(theme.isDark));
            document.body.setAttribute('data-map-poster-theme', theme.id);
        }
    }

    function setActiveTheme(themeId, skipSave = false) {
        if (!window.MapPosterEngine) return;
        const theme = window.MapPosterEngine.getMapPosterTheme(themeId);
        activeThemeId = theme.id;
        if (!skipSave) {
            try {
                localStorage.setItem('mapPosterTheme', theme.id);
            } catch (_) { /* ignore */ }
        }
        applyMapPosterThemeCssVars(theme);

        document.querySelectorAll('.bottom-theme-swatch-btn').forEach((btn) => {
            const isActive = btn.dataset.themeId === theme.id;
            btn.classList.toggle('is-active', isActive);
            btn.setAttribute('aria-checked', String(isActive));
            if (isActive && typeof btn.scrollIntoView === 'function') {
                btn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
            }
        });

        refreshRenderedPassbooks();
    }

    function renderBottomThemeStrip() {
        const container = document.getElementById('bottom-theme-strip');
        if (!container || !window.MapPosterEngine) return;

        try {
            const saved = localStorage.getItem('mapPosterTheme');
            if (saved && window.MapPosterEngine.MAP_POSTER_THEMES[saved]) {
                activeThemeId = saved;
            }
        } catch (_) { /* keep default */ }

        container.innerHTML = '';
        window.MapPosterEngine.MAP_POSTER_THEME_LIST.forEach((theme) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'bottom-theme-swatch-btn';
            if (theme.id === activeThemeId) btn.classList.add('is-active');
            btn.dataset.themeId = theme.id;
            btn.setAttribute('role', 'radio');
            btn.setAttribute('aria-checked', String(theme.id === activeThemeId));
            btn.setAttribute('aria-label', `${theme.name} theme`);
            btn.setAttribute('title', `${theme.name} — ${theme.description}`);

            const dot = document.createElement('span');
            dot.className = 'bottom-theme-swatch-dot';
            dot.style.background = `linear-gradient(135deg, ${theme.bg} 52%, ${theme.road_motorway || theme.text} 52%)`;
            btn.appendChild(dot);

            btn.addEventListener('click', () => setActiveTheme(theme.id, false));
            container.appendChild(btn);
        });

        setActiveTheme(activeThemeId, true);
    }

    function loadScript(src) {
        return new Promise((resolve, reject) => {
            const s = document.createElement('script');
            s.src = src;
            s.async = true;
            s.onload = () => resolve();
            s.onerror = () => reject(new Error(`Failed to load ${src}`));
            document.head.appendChild(s);
        });
    }

    async function initSpinningBackgroundGlobe() {
        const container = document.getElementById('bg-globe-container');
        if (!container) return;
        try {
            if (typeof window.d3 === 'undefined') {
                try {
                    await loadScript('https://d3js.org/d3.v7.min.js');
                } catch (_) {
                    await loadScript('https://cdn.jsdelivr.net/npm/d3@7/dist/d3.min.js');
                }
            }
            if (typeof window.Globe === 'undefined') {
                await loadScript('components/globe.js?v=20261213d');
            }
            if (typeof window.Globe !== 'undefined') {
                bgGlobe = new window.Globe('bg-globe-container', []);
                bgGlobe.setOverlayMode('countries');
                syncGlobeCountriesFromLeaderboard();
            }
        } catch (err) {
            console.warn('Background globe unavailable on leaderboard:', err);
        }
    }

    function countryCodesToNames(codes) {
        const list = Array.isArray(codes) ? codes : [];
        return list.map((code) => {
            if (window.CountryFlags && typeof window.CountryFlags.getCountryMetaByCode === 'function') {
                const meta = window.CountryFlags.getCountryMetaByCode(code);
                if (meta && meta.name) return meta.name;
            }
            return code;
        }).filter(Boolean);
    }

    function syncGlobeCountriesFromLeaderboard(focusEntry = null) {
        if (!bgGlobe || typeof bgGlobe.setVisitedCountries !== 'function') return;
        const activeCountry = getActiveStatesCountry();
        if (activeCountry) {
            bgGlobe.setVisitedCountries(countryCodesToNames([activeCountry]));
            return;
        }
        const target = focusEntry || spotlightEntry || currentUserEntry || latestEntries[0] || null;
        if (target && Array.isArray(target.countryCodes) && target.countryCodes.length) {
            bgGlobe.setVisitedCountries(countryCodesToNames(target.countryCodes));
        } else {
            const union = new Set();
            latestEntries.slice(0, 15).forEach((e) => {
                (e.countryCodes || []).forEach((c) => union.add(c));
            });
            bgGlobe.setVisitedCountries(countryCodesToNames(Array.from(union)));
        }
    }

    function formatDistance(km, decimals = 0) {
        const n = Number(km) || 0;
        if (decimals > 0) {
            return `${n.toLocaleString(undefined, { maximumFractionDigits: decimals })} km`;
        }
        return `${Math.round(n).toLocaleString()} km`;
    }

    function formatOptionalDistance(km, decimals = 0) {
        const n = Number(km) || 0;
        return n > 0 ? formatDistance(n, decimals) : '—';
    }

    function formatOptionalInt(val, suffix = '') {
        const n = Math.round(Number(val) || 0);
        return n > 0 ? `${n.toLocaleString()}${suffix}` : '—';
    }

    function getActiveStatesCountry() {
        return currentSort === 'states' ? currentCountry : null;
    }

    function getCountryStatesCount(entry, countryCode) {
        if (!entry || !countryCode) return 0;
        const upper = String(countryCode).toUpperCase();
        if (entry.filteredCountry === upper && Number.isFinite(Number(entry.filteredCountryStatesCount))) {
            return Math.max(0, Math.round(Number(entry.filteredCountryStatesCount)));
        }
        if (entry.statesByCountry && typeof entry.statesByCountry === 'object') {
            return Math.max(0, Math.round(Number(entry.statesByCountry[upper]) || 0));
        }
        return 0;
    }

    function formatStatesByCountryBreakdown(entry, maxCount = 3) {
        const map = entry && entry.statesByCountry && typeof entry.statesByCountry === 'object'
            ? entry.statesByCountry
            : null;
        if (!map) return '—';
        const pairs = Object.entries(map)
            .map(([code, count]) => [String(code).toUpperCase(), Math.max(0, Math.round(Number(count) || 0))])
            .filter(([code, count]) => /^[A-Z]{2}$/.test(code) && count > 0)
            .sort((a, b) => (b[1] - a[1]) || a[0].localeCompare(b[0]));
        if (!pairs.length) return '—';
        const shown = pairs.slice(0, maxCount).map(([code, count]) => `${code} ${count}`);
        if (pairs.length > maxCount) {
            shown.push(`+${pairs.length - maxCount}`);
        }
        return shown.join(' · ');
    }

    function formatPrimaryMetric(entry, sortKey) {
        switch (sortKey) {
            case 'countries':
                return `${entry.countriesCount} ${entry.countriesCount === 1 ? 'country' : 'countries'}`;
            case 'states': {
                const activeCountry = getActiveStatesCountry();
                const count = activeCountry ? getCountryStatesCount(entry, activeCountry) : entry.statesCount;
                return `${count} ${count === 1 ? 'state' : 'states'}`;
            }
            case 'trips':
                return `${entry.totalTrips.toLocaleString()} trips`;
            case 'co2':
                return `${Math.round(entry.co2SavedKg).toLocaleString()} kg CO₂`;
            case 'distance':
            default:
                return formatDistance(entry.totalDistanceKm);
        }
    }

    function computeDerivedMetrics(entry) {
        const totalDist = Number(entry.totalDistanceKm) || 0;
        const earthLaps = totalDist > 0 ? (totalDist / 40075) : 0;
        const worldPct = entry.countriesCount > 0 ? Math.min(100, (entry.countriesCount / 195) * 100) : 0;
        const continents = countContinents(entry.countryCodes);
        const repeatRatio = entry.uniquePlaces > 0 ? (entry.totalVisits / entry.uniquePlaces) : 0;
        const visitsPerActiveDay = entry.activeDays > 0 ? (entry.totalVisits / entry.activeDays) : 0;
        const avgTripDays = entry.totalTrips > 0 && entry.tripDays > 0 ? (entry.tripDays / entry.totalTrips) : 0;
        const activeKm = (Number(entry.walkingKm) || 0) + (Number(entry.cyclingKm) || 0);
        const estimatedActiveKm = activeKm > 0 ? activeKm : (entry.co2SavedKg > 0 ? Math.round((entry.co2SavedKg * 1000) / 150) : 0);
        const treesEq = entry.co2SavedKg > 0 ? Math.max(1, Math.round(entry.co2SavedKg / 21)) : 0;
        const topStatesCountryName = entry.topStatesCountryCode ? getCountryLabelByCode(entry.topStatesCountryCode) : '';
        return {
            earthLaps,
            worldPct,
            continents,
            repeatRatio,
            visitsPerActiveDay,
            avgTripDays,
            activeKm,
            estimatedActiveKm,
            treesEq,
            topStatesCountryName
        };
    }

    function getCategoryPodiumDetails(entry, sortKey) {
        const d = computeDerivedMetrics(entry);
        const parts = [];
        switch (sortKey) {
            case 'countries': {
                if (d.worldPct > 0) parts.push(`${d.worldPct.toFixed(1)}% of world`);
                if (d.continents > 0) parts.push(`${d.continents} ${d.continents === 1 ? 'continent' : 'continents'}`);
                parts.push(`${entry.statesCount} ${entry.statesCount === 1 ? 'state' : 'states'}`);
                return parts.join(' · ');
            }
            case 'states': {
                const activeCountry = getActiveStatesCountry();
                if (activeCountry) {
                    const countryName = getCountryLabelByCode(activeCountry);
                    const count = getCountryStatesCount(entry, activeCountry);
                    const totalInCountry = getCountryTotalStatesByCode(activeCountry);
                    if (totalInCountry) {
                        const pct = Math.min(100, (count / totalInCountry) * 100);
                        parts.push(`${count} of ${totalInCountry} in ${countryName}`);
                        parts.push(`${pct.toFixed(0)}% explored`);
                    } else {
                        parts.push(`Explored in ${countryName}`);
                    }
                    return parts.join(' · ');
                }
                const breakdown = formatStatesByCountryBreakdown(entry, 3);
                if (breakdown !== '—') {
                    parts.push(breakdown);
                } else if (entry.topCountryStates > 0 && d.topStatesCountryName) {
                    parts.push(`Top: ${d.topStatesCountryName} (${entry.topCountryStates})`);
                }
                parts.push(`${entry.countriesCount} ${entry.countriesCount === 1 ? 'country' : 'countries'}`);
                return parts.join(' · ');
            }
            case 'trips': {
                if (entry.tripDays > 0) parts.push(`${entry.tripDays.toLocaleString()} trip days`);
                if (entry.longestTripDays > 0) {
                    const kmPart = entry.longestTripKm > 0 ? ` (${formatDistance(entry.longestTripKm)})` : '';
                    parts.push(`Longest ${entry.longestTripDays}d${kmPart}`);
                }
                if (entry.tripsDistanceKm > 0) parts.push(`${formatDistance(entry.tripsDistanceKm)} on trips`);
                if (!parts.length) {
                    parts.push(`${entry.countriesCount} countries`);
                    parts.push(`${formatDistance(entry.totalDistanceKm)} total`);
                }
                return parts.join(' · ');
            }
            case 'co2': {
                if (entry.walkingKm > 0) parts.push(`${formatDistance(entry.walkingKm)} walked`);
                if (entry.cyclingKm > 0) parts.push(`${formatDistance(entry.cyclingKm)} cycled`);
                if (!parts.length && d.estimatedActiveKm > 0) parts.push(`~${formatDistance(d.estimatedActiveKm)} human-powered`);
                if (entry.longestWalkKm > 0) parts.push(`Longest walk ${formatDistance(entry.longestWalkKm, 1)}`);
                if (d.treesEq > 0) parts.push(`≈${d.treesEq.toLocaleString()} trees/yr`);
                return parts.join(' · ') || 'Zero-emission travel';
            }
            case 'distance':
            default: {
                if (d.earthLaps >= 0.1) parts.push(`${d.earthLaps.toFixed(1)}× Earth`);
                if (entry.flyingKm > 0) parts.push(`${formatDistance(entry.flyingKm)} flown`);
                if (entry.drivingKm > 0) parts.push(`${formatDistance(entry.drivingKm)} driven`);
                if (entry.longestDriveKm > 0) parts.push(`Best drive ${formatDistance(entry.longestDriveKm, 1)}`);
                if (parts.length <= 1) {
                    parts.push(`${entry.countriesCount} countries`);
                    parts.push(`${entry.totalTrips.toLocaleString()} trips`);
                }
                return parts.slice(0, 3).join(' · ');
            }
        }
    }

    function getCategoryRowSubtitle(entry, sortKey) {
        const d = computeDerivedMetrics(entry);
        const periodSuffix = (entry.year || currentYear) ? String(entry.year || currentYear) : `${entry.yearsSpan}y`;
        switch (sortKey) {
            case 'countries':
                return `ID #${entry.id}${d.continents > 0 ? ` · ${d.continents} ${d.continents === 1 ? 'continent' : 'continents'}` : ''} · ${periodSuffix}`;
            case 'states': {
                const activeCountry = getActiveStatesCountry();
                if (activeCountry) {
                    const countryName = getCountryLabelByCode(activeCountry);
                    const totalInCountry = getCountryTotalStatesByCode(activeCountry);
                    const count = getCountryStatesCount(entry, activeCountry);
                    const pctStr = totalInCountry ? ` (${Math.min(100, Math.round((count / totalInCountry) * 100))}%)` : '';
                    return `ID #${entry.id} · ${countryName}${pctStr} · ${periodSuffix}`;
                }
                return entry.topCountryStates > 0 && entry.topStatesCountryCode
                    ? `ID #${entry.id} · Top ${entry.topStatesCountryCode} (${entry.topCountryStates}) · ${periodSuffix}`
                    : `ID #${entry.id} · ${entry.countriesCount} countries · ${periodSuffix}`;
            }
            case 'trips':
                return entry.tripDays > 0
                    ? `ID #${entry.id} · ${entry.tripDays.toLocaleString()} trip days · ${periodSuffix}`
                    : `ID #${entry.id} · ${entry.countriesCount} countries · ${periodSuffix}`;
            case 'co2':
                return d.activeKm > 0
                    ? `ID #${entry.id} · ${formatDistance(d.activeKm)} active · ${periodSuffix}`
                    : `ID #${entry.id}${d.treesEq > 0 ? ` · ≈${d.treesEq.toLocaleString()} trees/yr` : ''} · ${periodSuffix}`;
            case 'distance':
            default:
                return entry.flightsCount > 0
                    ? `ID #${entry.id} · ${d.earthLaps.toFixed(1)}× Earth · ${entry.flightsCount} flights`
                    : `ID #${entry.id} · ${d.earthLaps.toFixed(1)}× Earth · ${periodSuffix}`;
        }
    }

    function getCategoryTableColumns(sortKey) {
        switch (sortKey) {
            case 'countries':
                return [
                    { key: 'flags', label: 'Flags', align: 'left', responsive: 'hidden sm:table-cell', render: (e) => createFlagsStrip(e.countryCodes, 6) },
                    { key: 'countries', label: 'Countries', align: 'right', accent: true, render: (e) => String(e.countriesCount) },
                    { key: 'worldPct', label: 'World %', align: 'right', responsive: 'hidden md:table-cell', render: (e) => `${computeDerivedMetrics(e).worldPct.toFixed(1)}%` },
                    { key: 'continents', label: 'Continents', align: 'right', responsive: 'hidden lg:table-cell', render: (e) => { const c = countContinents(e.countryCodes); return c > 0 ? `${c} / 6` : '—'; } },
                    { key: 'states', label: 'States', align: 'right', responsive: 'hidden sm:table-cell', render: (e) => String(e.statesCount) },
                    { key: 'distance', label: 'Distance', align: 'right', responsive: 'hidden xl:table-cell', render: (e) => formatDistance(e.totalDistanceKm) }
                ];
            case 'states': {
                const activeCountry = getActiveStatesCountry();
                if (activeCountry) {
                    const cLabel = getCountryLabelByCode(activeCountry);
                    const shortLabel = cLabel.length > 14 ? activeCountry : cLabel;
                    const totalInCountry = getCountryTotalStatesByCode(activeCountry);
                    const cols = [
                        { key: 'countryBadge', label: 'Country', align: 'left', responsive: 'hidden sm:table-cell', render: () => createSingleCountryBadge(activeCountry) },
                        { key: 'countryStates', label: `${shortLabel} States`, align: 'right', accent: true, render: (e) => String(getCountryStatesCount(e, activeCountry)) }
                    ];
                    if (totalInCountry) {
                        cols.push(
                            { key: 'ofTotal', label: 'Of Total', align: 'right', responsive: 'hidden sm:table-cell', render: (e) => `${getCountryStatesCount(e, activeCountry)} / ${totalInCountry}` },
                            { key: 'coverage', label: 'Coverage', align: 'right', responsive: 'hidden md:table-cell', render: (e) => `${Math.min(100, (getCountryStatesCount(e, activeCountry) / totalInCountry) * 100).toFixed(1)}%` },
                            {
                                key: 'remaining',
                                label: 'Remaining',
                                align: 'right',
                                responsive: 'hidden lg:table-cell',
                                render: (e) => {
                                    const rem = Math.max(0, totalInCountry - getCountryStatesCount(e, activeCountry));
                                    return rem === 0 ? 'Complete!' : `${rem} left`;
                                }
                            }
                        );
                    } else {
                        cols.push({
                            key: 'period',
                            label: 'Period',
                            align: 'right',
                            responsive: 'hidden md:table-cell',
                            render: (e) => (e.year || currentYear) ? String(e.year || currentYear) : `${e.yearsSpan}y`
                        });
                    }
                    return cols;
                }
                return [
                    { key: 'flags', label: 'Flags', align: 'left', responsive: 'hidden sm:table-cell', render: (e) => createFlagsStrip(e.countryCodes, 5) },
                    { key: 'states', label: 'States', align: 'right', accent: true, render: (e) => String(e.statesCount) },
                    { key: 'topCountry', label: 'Top Country', align: 'right', responsive: 'hidden md:table-cell', render: (e) => (e.topCountryStates > 0 && e.topStatesCountryCode) ? `${getCountryLabelByCode(e.topStatesCountryCode)} (${e.topCountryStates})` : '—' },
                    { key: 'perCountry', label: 'By Country', align: 'right', responsive: 'hidden lg:table-cell', render: (e) => formatStatesByCountryBreakdown(e, 3) },
                    { key: 'countries', label: 'Countries', align: 'right', responsive: 'hidden sm:table-cell', render: (e) => String(e.countriesCount) },
                    { key: 'distance', label: 'Distance', align: 'right', responsive: 'hidden xl:table-cell', render: (e) => formatDistance(e.totalDistanceKm) }
                ];
            }
            case 'trips':
                return [
                    { key: 'trips', label: 'Trips', align: 'right', accent: true, render: (e) => e.totalTrips.toLocaleString() },
                    { key: 'tripDays', label: 'Trip Days', align: 'right', responsive: 'hidden sm:table-cell', render: (e) => formatOptionalInt(e.tripDays, ' d') },
                    { key: 'longestTripDays', label: 'Longest Trip', align: 'right', render: (e) => e.longestTripDays > 0 ? `${e.longestTripDays}d${e.longestTripKm > 0 ? ` · ${formatDistance(e.longestTripKm)}` : ''}` : '—' },
                    { key: 'tripsDistance', label: 'Trip Distance', align: 'right', responsive: 'hidden md:table-cell', render: (e) => formatOptionalDistance(e.tripsDistanceKm) },
                    { key: 'avgTrip', label: 'Avg Days', align: 'right', responsive: 'hidden lg:table-cell', render: (e) => (e.totalTrips > 0 && e.tripDays > 0) ? `${(e.tripDays / e.totalTrips).toFixed(1)}d` : '—' },
                    { key: 'countries', label: 'Countries', align: 'right', responsive: 'hidden xl:table-cell', render: (e) => String(e.countriesCount) }
                ];
            case 'co2':
                return [
                    { key: 'co2', label: 'CO₂ Saved', align: 'right', accent: true, render: (e) => `${Math.round(e.co2SavedKg).toLocaleString()} kg` },
                    { key: 'walkingKm', label: 'Walk & Run', align: 'right', render: (e) => formatOptionalDistance(e.walkingKm) },
                    { key: 'cyclingKm', label: 'Cycling', align: 'right', responsive: 'hidden sm:table-cell', render: (e) => formatOptionalDistance(e.cyclingKm) },
                    { key: 'longestWalk', label: 'Longest Walk', align: 'right', responsive: 'hidden md:table-cell', render: (e) => formatOptionalDistance(e.longestWalkKm, 1) },
                    { key: 'treesEq', label: 'Trees Eq./yr', align: 'right', responsive: 'hidden lg:table-cell', render: (e) => { const t = computeDerivedMetrics(e).treesEq; return t > 0 ? `≈${t.toLocaleString()}` : '—'; } },
                    { key: 'transitKm', label: 'Transit', align: 'right', responsive: 'hidden xl:table-cell', render: (e) => formatOptionalDistance(e.transitKm) }
                ];
            case 'distance':
            default:
                return [
                    { key: 'distance', label: 'Distance', align: 'right', accent: true, render: (e) => formatDistance(e.totalDistanceKm) },
                    { key: 'flying', label: 'Flying', align: 'right', responsive: 'hidden sm:table-cell', render: (e) => e.flyingKm > 0 ? `${formatDistance(e.flyingKm)}${e.flightsCount > 0 ? ` (${e.flightsCount})` : ''}` : '—' },
                    { key: 'driving', label: 'Driving', align: 'right', responsive: 'hidden md:table-cell', render: (e) => formatOptionalDistance(e.drivingKm) },
                    { key: 'transit', label: 'Transit', align: 'right', responsive: 'hidden lg:table-cell', render: (e) => formatOptionalDistance(e.transitKm) },
                    { key: 'longestDrive', label: 'Longest Drive', align: 'right', responsive: 'hidden xl:table-cell', render: (e) => formatOptionalDistance(e.longestDriveKm, 1) },
                    { key: 'countries', label: 'Countries', align: 'right', responsive: 'hidden sm:table-cell', render: (e) => String(e.countriesCount) }
                ];
        }
    }

    function createFlagNode(code, w = 24, h = 16, radius = 3) {
        if (window.CountryFlags && typeof window.CountryFlags.createFlagCanvasElement === 'function') {
            const canvas = window.CountryFlags.createFlagCanvasElement(code, w, h, radius);
            const meta = window.CountryFlags.getCountryMetaByCode(code);
            canvas.title = meta ? meta.name : code;
            return canvas;
        }
        const span = document.createElement('span');
        span.className = 'font-atlas-mono text-xs poster-ink-muted';
        span.textContent = code;
        return span;
    }

    function createSingleCountryBadge(code) {
        const wrap = document.createElement('div');
        wrap.className = 'inline-flex items-center gap-2';
        wrap.appendChild(createFlagNode(code, 22, 15, 3));
        const label = document.createElement('span');
        label.className = 'text-xs font-semibold poster-ink whitespace-nowrap';
        label.textContent = getCountryLabelByCode(code);
        wrap.appendChild(label);
        return wrap;
    }

    function createFlagsStrip(codes, maxCount = 6) {
        const wrap = document.createElement('div');
        wrap.className = 'inline-flex items-center gap-1.5 flex-wrap';
        const list = Array.isArray(codes) ? codes : [];
        list.slice(0, maxCount).forEach((code) => {
            wrap.appendChild(createFlagNode(code, 22, 15, 3));
        });
        if (list.length > maxCount) {
            const more = document.createElement('span');
            more.className = 'font-atlas-mono text-[11px] poster-ink-muted';
            more.textContent = `+${list.length - maxCount}`;
            wrap.appendChild(more);
        }
        return wrap;
    }

    function getActivePassportTheme() {
        const themeObj = window.MapPosterEngine
            ? window.MapPosterEngine.getMapPosterTheme(activeThemeId)
            : { isDark: true };
        return {
            ...themeObj,
            accent: themeObj.road_motorway || themeObj.text,
            isLight: !themeObj.isDark
        };
    }

    function buildPassportDatasetForEntry(entry) {
        const activePeriod = entry.year || currentYear || null;
        const codes = Array.isArray(entry.countryCodes) ? entry.countryCodes : [];
        const countries = codes.map((code) => {
            const upper = String(code || '').toUpperCase();
            const meta = window.CountryFlags ? window.CountryFlags.getCountryMetaByCode(upper) : null;
            return {
                code: upper,
                name: (meta && meta.name) || upper,
                visits: 0,
                stateCount: getCountryStatesCount(entry, upper),
                ...(activePeriod ? { lastYear: activePeriod } : {})
            };
        });
        return {
            leaderboardId: entry.id || null,
            year: activePeriod,
            countries,
            totalCountries: entry.countriesCount || countries.length,
            totalStates: entry.statesCount || 0,
            totalDistanceKm: entry.totalDistanceKm || 0,
            totalVisits: entry.totalVisits || 0,
            totalTrips: entry.totalTrips || 0,
            periodLabel: `Rank #${entry.rank || 1} · ${activePeriod ? activePeriod : 'All-Time'}`,
            holderName: entry.displayName || 'Traveler'
        };
    }

    function buildEntryStatsUrl(entry) {
        const url = new URL('/leaderboard', window.location.origin);
        if (entry && Number.isInteger(Number(entry.id)) && Number(entry.id) > 0) {
            url.searchParams.set('userId', String(entry.id));
        }
        const activeYear = (entry && entry.year) || currentYear;
        if (activeYear) {
            url.searchParams.set('year', String(activeYear));
        }
        return url.toString();
    }

    function revokeModalObjectUrl() {
        if (modalObjectUrl) {
            try { URL.revokeObjectURL(modalObjectUrl); } catch (_) { /* ignore */ }
            modalObjectUrl = null;
        }
        modalBlob = null;
    }

    async function renderModalPassbookImage(entry) {
        const imgEl = document.getElementById('lb-passport-modal-img');
        if (!imgEl || !entry || !window.CollectionShareCards) {
            return;
        }
        const dataset = buildPassportDatasetForEntry(entry);
        const renderAsync = typeof window.CollectionShareCards.renderDigitalPassportCanvasAsync === 'function'
            ? window.CollectionShareCards.renderDigitalPassportCanvasAsync
            : (ds, th, w, h) => Promise.resolve(window.CollectionShareCards.renderDigitalPassportCanvas(ds, th, w, h));
        const canvas = await renderAsync(dataset, getActivePassportTheme(), 1080, 1350);
        if (!canvas || !modalEntry || modalEntry.id !== entry.id) return;
        canvas.toBlob((blob) => {
            if (!blob || !modalEntry || modalEntry.id !== entry.id) return;
            revokeModalObjectUrl();
            modalBlob = blob;
            modalObjectUrl = URL.createObjectURL(blob);
            imgEl.src = modalObjectUrl;
            imgEl.alt = `${entry.displayName || 'Traveler'} Digital Travel Passbook`;
        }, 'image/png');
    }

    function refreshRenderedPassbooks() {
        if (modalEntry) {
            renderModalPassbookImage(modalEntry);
        }
    }

    function openPassportModal(entry) {
        if (!entry) return;
        modalEntry = entry;
        const modal = document.getElementById('lb-passport-modal');
        if (modal) modal.classList.remove('hidden');
        renderModalPassbookImage(entry);
        syncGlobeCountriesFromLeaderboard(entry);
    }

    function closePassportModal() {
        const modal = document.getElementById('lb-passport-modal');
        if (modal) modal.classList.add('hidden');
        const imgEl = document.getElementById('lb-passport-modal-img');
        if (imgEl) imgEl.removeAttribute('src');
        modalEntry = null;
        revokeModalObjectUrl();
    }

    async function downloadPassportPng(entry) {
        if (!entry) return;
        const slug = String(entry.displayName || 'traveler').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'traveler';
        const yearSuffix = (entry.year || currentYear) ? `-${entry.year || currentYear}` : '';
        const filename = `mytravelrecap-passport-${slug}${entry.id ? `-id${entry.id}` : ''}${yearSuffix}.png`;

        if (modalEntry && modalEntry.id === entry.id && modalBlob) {
            const url = URL.createObjectURL(modalBlob);
            const a = document.createElement('a');
            a.href = url;
            a.download = filename;
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
            return;
        }

        if (!window.CollectionShareCards) return;
        const renderAsync = typeof window.CollectionShareCards.renderDigitalPassportCanvasAsync === 'function'
            ? window.CollectionShareCards.renderDigitalPassportCanvasAsync
            : (ds, th, w, h) => Promise.resolve(window.CollectionShareCards.renderDigitalPassportCanvas(ds, th, w, h));
        const canvas = await renderAsync(
            buildPassportDatasetForEntry(entry),
            getActivePassportTheme(),
            1080,
            1350
        );
        if (!canvas) return;
        canvas.toBlob((blob) => {
            if (!blob) return;
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = filename;
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
        }, 'image/png');
    }

    async function copyStatsLink(entry, labelEl) {
        if (!entry) return;
        const url = buildEntryStatsUrl(entry);
        try {
            if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
                await navigator.clipboard.writeText(url);
            }
            if (labelEl) {
                const prev = labelEl.textContent;
                labelEl.textContent = 'Link Copied!';
                setTimeout(() => {
                    labelEl.textContent = prev;
                }, 1800);
            }
        } catch (_) {
            // Non-blocking fallback
        }
    }

    function updateUrlParams() {
        try {
            const url = new URL(window.location.href);
            if (selectedUserId) {
                url.searchParams.set('userId', String(selectedUserId));
            } else {
                url.searchParams.delete('userId');
                url.searchParams.delete('id');
            }
            if (currentSearch) {
                url.searchParams.set('search', currentSearch);
            } else {
                url.searchParams.delete('search');
            }
            if (currentSort && currentSort !== 'distance') {
                url.searchParams.set('sortBy', currentSort);
            } else {
                url.searchParams.delete('sortBy');
            }
            if (currentYear) {
                url.searchParams.set('year', String(currentYear));
            } else {
                url.searchParams.delete('year');
            }
            if (currentSort === 'states' && currentCountry) {
                url.searchParams.set('country', currentCountry);
            } else {
                url.searchParams.delete('country');
            }
            window.history.replaceState({}, '', url.pathname + url.search);
        } catch (_) {
            // Non-blocking
        }
    }

    function setActiveYear(nextYear) {
        const normalized = nextYear === null || nextYear === 'all' ? null : parseYearParam(nextYear);
        if (normalized === currentYear) return;
        currentYear = normalized;
        renderYearTabs(availableYears);
        updateUrlParams();
        loadLeaderboard();
    }

    function setActiveCountry(nextCountry) {
        const normalized = nextCountry === null || nextCountry === 'all' ? null : parseCountryParam(nextCountry);
        if (normalized === currentCountry) return;
        currentCountry = normalized;
        renderCountryTabs(availableCountries);
        updateUrlParams();
        loadLeaderboard();
    }

    function renderCountryTabs(serverCountries) {
        const wrap = document.getElementById('lb-country-filter-wrap');
        const container = document.getElementById('lb-country-tabs');
        if (!wrap || !container) return;

        if (Array.isArray(serverCountries)) {
            availableCountries = serverCountries
                .map((c) => parseCountryParam(c))
                .filter((c) => c !== null);
        }

        if (currentSort !== 'states') {
            wrap.classList.add('hidden');
            return;
        }

        wrap.classList.remove('hidden');

        const orderedCodes = [];
        const seen = new Set();
        availableCountries.forEach((code) => {
            if (!seen.has(code)) {
                seen.add(code);
                orderedCodes.push(code);
            }
        });
        if (currentCountry && !seen.has(currentCountry)) {
            seen.add(currentCountry);
            orderedCodes.push(currentCountry);
        }

        container.innerHTML = '';

        const makeTab = (code) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.setAttribute('role', 'tab');
            const isActive = code === currentCountry;
            btn.className = `timeline-year-btn inline-flex items-center gap-1.5${isActive ? ' active' : ''}`;
            btn.setAttribute('data-country', code === null ? 'all' : code);
            btn.setAttribute('aria-selected', String(isActive));
            if (code === null) {
                btn.textContent = 'All Countries';
            } else {
                btn.appendChild(createFlagNode(code, 16, 11, 2));
                const lbl = document.createElement('span');
                lbl.textContent = getCountryLabelByCode(code);
                btn.appendChild(lbl);
            }
            btn.addEventListener('click', () => {
                setActiveCountry(code);
                if (typeof btn.scrollIntoView === 'function') {
                    btn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
                }
            });
            return btn;
        };

        container.appendChild(makeTab(null));
        orderedCodes.forEach((code) => {
            container.appendChild(makeTab(code));
        });

        if (orderedCodes.length === 0) {
            const hint = document.createElement('span');
            hint.className = 'text-xs poster-ink-muted px-2.5 whitespace-nowrap';
            hint.textContent = 'Re-sync timeline stats to filter by country';
            container.appendChild(hint);
        }
    }

    function renderYearTabs(serverYears) {
        const container = document.getElementById('lb-year-tabs');
        if (!container) return;

        if (Array.isArray(serverYears)) {
            availableYears = serverYears
                .map((y) => parseYearParam(y))
                .filter((y) => y !== null);
        }

        const yearSet = new Set(availableYears);
        if (yearSet.size === 0) {
            const thisYear = new Date().getFullYear();
            for (let i = 0; i < 4; i++) {
                yearSet.add(thisYear - i);
            }
        }
        if (currentYear !== null) {
            yearSet.add(currentYear);
        }

        const sortedYears = Array.from(yearSet).sort((a, b) => b - a);
        container.innerHTML = '';

        const makeTab = (label, yearVal) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.setAttribute('role', 'tab');
            const isActive = yearVal === currentYear;
            btn.className = `timeline-year-btn${isActive ? ' active' : ''}`;
            btn.setAttribute('data-year', yearVal === null ? 'all' : String(yearVal));
            btn.setAttribute('aria-selected', String(isActive));
            btn.textContent = label;
            btn.addEventListener('click', () => {
                setActiveYear(yearVal);
                if (typeof btn.scrollIntoView === 'function') {
                    btn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
                }
            });
            return btn;
        };

        container.appendChild(makeTab('All-Time', null));
        sortedYears.forEach((yr) => {
            container.appendChild(makeTab(String(yr), yr));
        });
    }

    function focusTravelerById(entryId) {
        const parsed = Number(entryId);
        if (!Number.isInteger(parsed) || parsed <= 0) return;
        selectedUserId = parsed;
        updateUrlParams();
        loadLeaderboard();
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function clearSelectedUser() {
        selectedUserId = null;
        spotlightEntry = null;
        updateUrlParams();
        renderSpotlight(null, false);
        loadLeaderboard();
    }

    function renderSpotlight(entry, wasRequested) {
        spotlightEntry = entry || null;
        const section = document.getElementById('lb-spotlight-section');
        const content = document.getElementById('lb-spotlight-content');
        const notFound = document.getElementById('lb-spotlight-not-found');
        const notFoundText = document.getElementById('lb-spotlight-not-found-text');
        if (!section) return;

        if (!wasRequested && !entry) {
            section.classList.add('hidden');
            return;
        }

        section.classList.remove('hidden');

        const notFoundAllTimeBtn = document.getElementById('lb-spotlight-alltime-btn');

        if (!entry) {
            if (content) content.classList.add('hidden');
            if (notFound) notFound.classList.remove('hidden');
            if (notFoundAllTimeBtn) {
                notFoundAllTimeBtn.classList.toggle('hidden', currentYear === null);
            }
            if (notFoundText) {
                if (selectedUserId && currentYear) {
                    notFoundText.textContent = `No ${currentYear} record found for traveler ID #${selectedUserId}. Switch to All-Time to view their overall record.`;
                } else if (selectedUserId) {
                    notFoundText.textContent = `No traveler record found for ID #${selectedUserId}. They may have removed their leaderboard entry.`;
                } else {
                    notFoundText.textContent = 'No traveler record found.';
                }
            }
            return;
        }

        if (content) content.classList.remove('hidden');
        if (notFound) notFound.classList.add('hidden');

        const kickerEl = document.getElementById('lb-spotlight-kicker');
        const nameEl = document.getElementById('lb-spotlight-name');
        const rankLineEl = document.getElementById('lb-spotlight-rank-line');
        const statsGrid = document.getElementById('lb-spotlight-stats-grid');
        const flagsEl = document.getElementById('lb-spotlight-flags');

        if (kickerEl) {
            const periodTag = entry.year || currentYear ? ` · ${entry.year || currentYear}` : ' · ALL-TIME';
            kickerEl.textContent = `TRAVELER RECORD · ID #${entry.id}${periodTag}${entry.isCurrentUser ? ' · YOU' : ''}`;
        }
        if (nameEl) {
            nameEl.textContent = entry.displayName || 'Traveler';
        }
        if (rankLineEl) {
            const periodMeta = (entry.year || currentYear)
                ? `${entry.year || currentYear} recap`
                : `${entry.yearsSpan} ${entry.yearsSpan === 1 ? 'year' : 'years'} tracked`;
            const activeCountry = getActiveStatesCountry();
            const sortTitle = activeCountry
                ? `States in ${getCountryLabelByCode(activeCountry)}`
                : (SORT_LABELS[currentSort] || 'Distance');
            rankLineEl.textContent = `Rank #${entry.rank} (${sortTitle}) · ${periodMeta}`;
        }

        if (statsGrid) {
            statsGrid.innerHTML = '';
            const d = computeDerivedMetrics(entry);
            const activeCountry = getActiveStatesCountry();
            let sortedItems;
            if (activeCountry) {
                const countryName = getCountryLabelByCode(activeCountry);
                const count = getCountryStatesCount(entry, activeCountry);
                const totalInCountry = getCountryTotalStatesByCode(activeCountry);
                const periodLabel = (entry.year || currentYear) ? String(entry.year || currentYear) : 'All-Time';
                sortedItems = [
                    { key: 'countryStates', label: `States in ${countryName}`, value: `${count} ${count === 1 ? 'state' : 'states'}`, accent: true },
                    ...(totalInCountry ? [
                        { key: 'ofTotal', label: `Total in ${countryName}`, value: `${count} / ${totalInCountry}`, accent: false },
                        { key: 'coverage', label: `${countryName} Coverage`, value: `${Math.min(100, (count / totalInCountry) * 100).toFixed(1)}%`, accent: false },
                        {
                            key: 'remaining',
                            label: 'Remaining',
                            value: Math.max(0, totalInCountry - count) === 0
                                ? 'All explored!'
                                : `${Math.max(0, totalInCountry - count)} left`,
                            accent: false
                        }
                    ] : []),
                    { key: 'countryRank', label: `Rank in ${countryName}`, value: `#${entry.rank}`, accent: false },
                    { key: 'period', label: 'Record Period', value: periodLabel, accent: false }
                ];
            } else {
                const statesBreakdown = formatStatesByCountryBreakdown(entry, 4);
                const allItems = [
                    { key: 'distance', label: 'Total Distance', value: formatDistance(entry.totalDistanceKm), accent: currentSort === 'distance', category: 'distance' },
                    { key: 'distance_fly', label: entry.flightsCount > 0 ? `Flying (${entry.flightsCount} flights)` : 'Flying Distance', value: formatOptionalDistance(entry.flyingKm), accent: false, category: 'distance' },
                    { key: 'distance_drive', label: 'Driving Distance', value: formatOptionalDistance(entry.drivingKm), accent: false, category: 'distance' },
                    { key: 'distance_transit', label: 'Rail & Transit', value: formatOptionalDistance(entry.transitKm), accent: false, category: 'distance' },
                    { key: 'longestDrive', label: 'Longest Drive', value: formatOptionalDistance(entry.longestDriveKm, 1), accent: false, category: 'distance' },
                    { key: 'countries', label: 'Countries Visited', value: `${entry.countriesCount}${d.worldPct > 0 ? ` (${d.worldPct.toFixed(1)}%)` : ''}`, accent: currentSort === 'countries', category: 'countries' },
                    { key: 'states', label: 'States & Regions', value: entry.topCountryStates > 0 && entry.topStatesCountryCode ? `${entry.statesCount} (${entry.topStatesCountryCode}: ${entry.topCountryStates})` : String(entry.statesCount), accent: currentSort === 'states', category: 'states' },
                    { key: 'statesByCountry', label: 'States by Country', value: statesBreakdown, accent: false, category: 'states' },
                    { key: 'trips', label: 'Trips Detected', value: entry.totalTrips.toLocaleString(), accent: currentSort === 'trips', category: 'trips' },
                    { key: 'tripDays', label: 'Days on Trips', value: formatOptionalInt(entry.tripDays, ' days'), accent: false, category: 'trips' },
                    { key: 'longestTrip', label: 'Longest Trip', value: entry.longestTripDays > 0 ? `${entry.longestTripDays}d${entry.longestTripKm > 0 ? ` · ${formatDistance(entry.longestTripKm)}` : ''}` : '—', accent: false, category: 'trips' },
                    { key: 'co2', label: 'CO₂ Saved', value: `${Math.round(entry.co2SavedKg).toLocaleString()} kg${d.treesEq > 0 ? ` (≈${d.treesEq} trees)` : ''}`, accent: currentSort === 'co2', category: 'co2' },
                    { key: 'activeMove', label: 'Walk, Run & Cycle', value: d.activeKm > 0 ? formatDistance(d.activeKm) : '—', accent: false, category: 'co2' },
                    { key: 'longestWalk', label: 'Longest Walk', value: formatOptionalDistance(entry.longestWalkKm, 1), accent: false, category: 'co2' },
                    { key: 'uniquePlaces', label: 'Unique Places', value: entry.uniquePlaces > 0 ? entry.uniquePlaces.toLocaleString() : '—', accent: false, category: 'general' },
                    { key: 'activeDays', label: 'Active Days', value: formatOptionalInt(entry.activeDays, ' days'), accent: false, category: 'general' }
                ];
                // Prioritize active category metrics at the top of the spotlight grid
                sortedItems = allItems
                    .filter((item) => item.accent || item.category === currentSort || item.value !== '—')
                    .sort((a, b) => {
                        const aScore = a.accent ? 0 : (a.category === currentSort ? 1 : 2);
                        const bScore = b.accent ? 0 : (b.category === currentSort ? 1 : 2);
                        return aScore - bScore;
                    });
            }

            sortedItems.forEach((item) => {
                const cell = document.createElement('div');
                const valEl = document.createElement('div');
                valEl.className = `font-atlas-mono tabular-nums text-base sm:text-lg font-extrabold${item.accent ? ' poster-accent' : ' poster-ink'}`;
                valEl.textContent = item.value;
                const lblEl = document.createElement('div');
                lblEl.className = 'text-xs poster-ink-muted mt-0.5';
                lblEl.textContent = item.label;
                cell.appendChild(valEl);
                cell.appendChild(lblEl);
                statsGrid.appendChild(cell);
            });
        }

        if (flagsEl) {
            flagsEl.innerHTML = '';
            const activeCountry = getActiveStatesCountry();
            if (activeCountry) {
                flagsEl.appendChild(createSingleCountryBadge(activeCountry));
            } else {
                flagsEl.appendChild(createFlagsStrip(entry.countryCodes, 18));
            }
        }

        syncGlobeCountriesFromLeaderboard(entry);
    }

    function renderPodium(entries) {
        const section = document.getElementById('lb-podium-section');
        if (!section) return;
        section.innerHTML = '';

        if (!entries.length || currentSearch) {
            section.classList.add('hidden');
            return;
        }

        const top3 = entries.slice(0, 3);
        section.classList.remove('hidden');

        top3.forEach((entry, idx) => {
            const card = document.createElement('article');
            card.className = 'passport-spread-shell rounded-2xl p-5 flex flex-col justify-between gap-4 transition-transform hover:-translate-y-0.5';

            const topRow = document.createElement('div');
            topRow.className = 'flex items-baseline justify-between gap-3';

            const rankEl = document.createElement('span');
            rankEl.className = idx === 0
                ? 'font-atlas-mono tabular-nums text-sm font-extrabold poster-accent'
                : 'font-atlas-mono tabular-nums text-sm font-semibold poster-ink-muted';
            rankEl.textContent = `#${entry.rank}`;

            const spanEl = document.createElement('span');
            spanEl.className = 'font-atlas-mono tabular-nums text-xs poster-ink-muted';
            spanEl.textContent = (entry.year || currentYear)
                ? String(entry.year || currentYear)
                : `${entry.yearsSpan} ${entry.yearsSpan === 1 ? 'yr' : 'yrs'} span`;

            topRow.appendChild(rankEl);
            topRow.appendChild(spanEl);

            const body = document.createElement('div');
            const nameBtn = document.createElement('button');
            nameBtn.type = 'button';
            nameBtn.className = 'font-poster text-lg font-extrabold poster-ink truncate max-w-full text-left hover:underline cursor-pointer';
            nameBtn.textContent = entry.displayName + (entry.isCurrentUser ? ' (You)' : '');
            nameBtn.title = `Open ${entry.displayName}'s full stats (ID #${entry.id})`;
            nameBtn.addEventListener('click', () => focusTravelerById(entry.id));

            const metricEl = document.createElement('div');
            metricEl.className = 'font-atlas-mono tabular-nums text-2xl sm:text-3xl font-extrabold poster-accent mt-1';
            metricEl.textContent = formatPrimaryMetric(entry, currentSort);

            const subMeta = document.createElement('p');
            subMeta.className = 'font-atlas-mono tabular-nums text-xs poster-ink-muted mt-1.5 leading-relaxed';
            subMeta.textContent = getCategoryPodiumDetails(entry, currentSort);

            body.appendChild(nameBtn);
            body.appendChild(metricEl);
            body.appendChild(subMeta);

            const bottomRow = document.createElement('div');
            bottomRow.className = 'flex items-center justify-between gap-2 pt-2 border-t border-current/10';
            const activeCountry = getActiveStatesCountry();
            if (activeCountry) {
                bottomRow.appendChild(createSingleCountryBadge(activeCountry));
            } else if (currentSort === 'countries' || currentSort === 'states') {
                bottomRow.appendChild(createFlagsStrip(entry.countryCodes, 5));
            } else {
                const idBadge = document.createElement('span');
                idBadge.className = 'font-atlas-mono tabular-nums text-[11px] poster-ink-muted';
                idBadge.textContent = `ID #${entry.id}`;
                bottomRow.appendChild(idBadge);
            }

            const passportBtn = document.createElement('button');
            passportBtn.type = 'button';
            passportBtn.className = 'earth-action-btn inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border whitespace-nowrap shrink-0 cursor-pointer';
            passportBtn.innerHTML = '<span class="material-icons-round text-xs" aria-hidden="true">badge</span><span>Passport</span>';
            passportBtn.addEventListener('click', () => openPassportModal(entry));
            bottomRow.appendChild(passportBtn);

            card.addEventListener('mouseenter', () => syncGlobeCountriesFromLeaderboard(entry));

            card.appendChild(topRow);
            card.appendChild(body);
            card.appendChild(bottomRow);
            section.appendChild(card);
        });
    }

    function renderTableHead(columns) {
        const thead = document.getElementById('lb-table-head');
        if (!thead) return;
        thead.innerHTML = '';
        const tr = document.createElement('tr');
        tr.className = 'border-b border-current/15 text-xs font-semibold poster-ink-muted';

        const thRank = document.createElement('th');
        thRank.className = 'py-3.5 pl-5 pr-3 w-16';
        thRank.textContent = 'Rank';
        tr.appendChild(thRank);

        const thTraveler = document.createElement('th');
        thTraveler.className = 'py-3.5 px-3';
        thTraveler.textContent = 'Traveler';
        tr.appendChild(thTraveler);

        columns.forEach((col) => {
            const th = document.createElement('th');
            const alignCls = col.align === 'left' ? 'text-left' : 'text-right';
            const respCls = col.responsive ? ` ${col.responsive}` : '';
            const accentCls = col.accent ? ' poster-accent' : '';
            th.className = `py-3.5 px-3 ${alignCls} whitespace-nowrap${respCls}${accentCls}`;
            th.textContent = col.label;
            tr.appendChild(th);
        });

        const thPassport = document.createElement('th');
        thPassport.className = 'py-3.5 pl-2 pr-5 text-right';
        thPassport.textContent = 'Passport';
        tr.appendChild(thPassport);

        thead.appendChild(tr);
    }

    function renderTable(entries) {
        const tbody = document.getElementById('lb-table-body');
        const tableWrap = document.getElementById('lb-table-wrap');
        const emptyEl = document.getElementById('lb-empty');
        const emptyTitle = document.getElementById('lb-empty-title');
        const emptyCopy = document.getElementById('lb-empty-copy');
        const emptyAllTimeBtn = document.getElementById('lb-empty-alltime-btn');
        if (!tbody || !tableWrap || !emptyEl) return;

        const columns = getCategoryTableColumns(currentSort);
        renderTableHead(columns);
        tbody.innerHTML = '';

        if (!entries.length) {
            tableWrap.classList.add('hidden');
            emptyEl.classList.remove('hidden');
            const activeCountry = getActiveStatesCountry();
            const activeCountryName = activeCountry ? getCountryLabelByCode(activeCountry) : '';
            if (emptyAllTimeBtn) {
                emptyAllTimeBtn.classList.toggle('hidden', currentYear === null && !activeCountry);
                const btnSpan = emptyAllTimeBtn.querySelector('span');
                if (btnSpan) {
                    btnSpan.textContent = activeCountry ? 'Show All Countries' : 'View All-Time Board';
                }
            }
            if (emptyTitle) {
                if (activeCountry) {
                    emptyTitle.textContent = currentYear
                        ? `No ${activeCountryName} state entries in ${currentYear}`
                        : `No ${activeCountryName} state entries yet`;
                } else {
                    emptyTitle.textContent = currentYear
                        ? `No ${currentYear} leaderboard entries yet`
                        : 'No leaderboard entries yet';
                }
            }
            if (emptyCopy) {
                if (currentSearch) {
                    emptyCopy.textContent = currentYear
                        ? `No travelers in ${currentYear} matched "${currentSearch}". Try another name or switch to All-Time.`
                        : `No travelers matched "${currentSearch}". Try another name or clear your search.`;
                } else if (activeCountry) {
                    emptyCopy.textContent = `No travelers have synced state counts for ${activeCountryName}${currentYear ? ` in ${currentYear}` : ''} yet. Try All Countries or update your timeline stats to appear here.`;
                } else if (currentYear) {
                    emptyCopy.textContent = `Be the first traveler on the ${currentYear} leaderboard. Upload your Google Timeline file and save your stats to rank for ${currentYear} and All-Time.`;
                } else {
                    emptyCopy.textContent = 'Be the first traveler on the board. Upload your Google Timeline file and opt in on the final recap screen to save your highest stats & Digital Passport.';
                }
            }
            return;
        }

        emptyEl.classList.add('hidden');
        tableWrap.classList.remove('hidden');

        entries.forEach((entry) => {
            const isSpotlighted = Boolean(selectedUserId && entry.id === selectedUserId);
            const tr = document.createElement('tr');
            tr.className = `lb-row${entry.isCurrentUser || isSpotlighted ? ' lb-row-me' : ''}`;
            tr.addEventListener('mouseenter', () => syncGlobeCountriesFromLeaderboard(entry));

            const tdRank = document.createElement('td');
            tdRank.className = 'py-3.5 pl-5 pr-3 font-atlas-mono tabular-nums font-bold whitespace-nowrap';
            if (entry.rank <= 3) tdRank.classList.add('poster-accent');
            tdRank.textContent = `#${entry.rank}`;

            const tdName = document.createElement('td');
            tdName.className = 'py-3.5 px-3 max-w-[230px]';
            const nameBtn = document.createElement('button');
            nameBtn.type = 'button';
            nameBtn.className = 'font-poster font-bold poster-ink truncate max-w-full text-left hover:underline cursor-pointer block';
            nameBtn.textContent = entry.displayName + (entry.isCurrentUser ? ' (You)' : '');
            nameBtn.title = `View ${entry.displayName}'s full stats (ID #${entry.id})`;
            nameBtn.addEventListener('click', () => focusTravelerById(entry.id));
            const subWrap = document.createElement('div');
            subWrap.className = 'font-atlas-mono tabular-nums text-[11px] poster-ink-muted mt-0.5 truncate';
            subWrap.textContent = getCategoryRowSubtitle(entry, currentSort);
            tdName.appendChild(nameBtn);
            tdName.appendChild(subWrap);

            tr.appendChild(tdRank);
            tr.appendChild(tdName);

            columns.forEach((col) => {
                const td = document.createElement('td');
                const alignCls = col.align === 'left' ? '' : ' text-right font-atlas-mono tabular-nums whitespace-nowrap';
                const respCls = col.responsive ? ` ${col.responsive}` : '';
                const accentCls = col.accent ? ' font-bold poster-accent' : '';
                td.className = `py-3.5 px-3${alignCls}${respCls}${accentCls}`;
                const rendered = col.render(entry);
                if (rendered instanceof Node) {
                    td.appendChild(rendered);
                } else {
                    td.textContent = String(rendered ?? '—');
                }
                tr.appendChild(td);
            });

            const tdPassport = document.createElement('td');
            tdPassport.className = 'py-3.5 pl-2 pr-5 text-right whitespace-nowrap';
            const passBtn = document.createElement('button');
            passBtn.type = 'button';
            passBtn.className = 'earth-action-btn inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer';
            passBtn.title = `View ${entry.displayName}'s Digital Passport`;
            passBtn.innerHTML = '<span class="material-icons-round text-sm" aria-hidden="true">badge</span><span class="hidden sm:inline">Passport</span>';
            passBtn.addEventListener('click', () => openPassportModal(entry));
            tdPassport.appendChild(passBtn);

            tr.appendChild(tdPassport);
            tbody.appendChild(tr);
        });
    }

    function renderMyRankBanner(entry) {
        currentUserEntry = entry || null;
        const banner = document.getElementById('lb-my-rank-banner');
        const rankNum = document.getElementById('lb-my-rank-number');
        const kickerEl = document.getElementById('lb-my-rank-kicker');
        const nameEl = document.getElementById('lb-my-rank-name');
        const summaryEl = document.getElementById('lb-my-rank-summary');
        const shareBtn = document.getElementById('taskbar-share');

        if (shareBtn) {
            shareBtn.classList.toggle('hidden', !(spotlightEntry || currentUserEntry || latestEntries.length));
        }

        if (!banner) return;
        // Hide duplicate banner if the spotlight card is already showcasing this exact user
        if (!entry || (spotlightEntry && spotlightEntry.id === entry.id)) {
            banner.classList.add('hidden');
            return;
        }
        banner.classList.remove('hidden');
        const activePeriod = entry.year || currentYear;
        const activeCountry = getActiveStatesCountry();
        const countryTag = activeCountry ? ` · ${getCountryLabelByCode(activeCountry).toUpperCase()}` : '';
        if (rankNum) rankNum.textContent = `#${entry.rank}`;
        if (kickerEl) {
            kickerEl.textContent = `YOUR PERSONAL DIGITAL PASSPORT · ID #${entry.id}${countryTag}${activePeriod ? ` · ${activePeriod}` : ' · ALL-TIME'}`;
        }
        if (nameEl) {
            const scopeTitle = activeCountry
                ? `${getCountryLabelByCode(activeCountry)}${activePeriod ? ` ${activePeriod}` : ''}`
                : (activePeriod ? `${activePeriod} Best` : 'Personal Best');
            nameEl.textContent = `${entry.displayName} · ${scopeTitle}`;
        }
        if (summaryEl) {
            const detailLine = getCategoryPodiumDetails(entry, currentSort);
            summaryEl.textContent = `${formatPrimaryMetric(entry, currentSort)}${detailLine ? ` · ${detailLine}` : ''}`;
        }
    }

    async function loadLeaderboard() {
        const seq = ++loadSeq;
        const loadingEl = document.getElementById('lb-loading');
        const tableWrap = document.getElementById('lb-table-wrap');
        const emptyEl = document.getElementById('lb-empty');
        const errorBanner = document.getElementById('lb-error-banner');
        const errorMsg = document.getElementById('lb-error-message');
        const totalEl = document.getElementById('lb-total-travelers');
        const kickerEl = document.getElementById('lb-active-stat-kicker');
        const subtitleEl = document.getElementById('lb-period-subtitle');

        const activeCountry = getActiveStatesCountry();
        if (kickerEl) {
            const sortTitle = activeCountry
                ? `Ranked by States in ${getCountryLabelByCode(activeCountry)}`
                : (SORT_LABELS[currentSort] || 'Ranked by Total Distance');
            kickerEl.textContent = `${sortTitle} · ${currentYear ? currentYear : 'All-Time'}`;
        }
        if (subtitleEl) {
            if (activeCountry) {
                const cName = getCountryLabelByCode(activeCountry);
                subtitleEl.textContent = currentYear
                    ? `Travelers ranked by states & regions explored in ${cName} during ${currentYear}.`
                    : `Travelers ranked by states & regions explored in ${cName} across all time.`;
            } else {
                subtitleEl.textContent = currentYear
                    ? `Highest ${currentYear} travel records & verified Digital Passports from opted-in travelers.`
                    : 'All-time highest records & verified Digital Passports from opted-in travelers.';
            }
        }
        if (loadingEl) loadingEl.classList.remove('hidden');
        if (tableWrap) tableWrap.classList.add('hidden');
        if (emptyEl) emptyEl.classList.add('hidden');
        if (errorBanner) errorBanner.classList.add('hidden');

        try {
            const params = new URLSearchParams({ sortBy: currentSort, limit: '100' });
            if (currentSearch) params.set('search', currentSearch);
            if (selectedUserId) params.set('userId', String(selectedUserId));
            if (currentYear !== null) params.set('year', String(currentYear));
            if (activeCountry) params.set('country', activeCountry);
            const url = `/api/leaderboard?${params.toString()}`;
            const fetcher = window.TravelAuth && typeof window.TravelAuth.optionalAuthFetch === 'function'
                ? window.TravelAuth.optionalAuthFetch
                : fetch;
            const res = await fetcher(url, { cache: 'no-store' });
            const data = await res.json().catch(() => ({}));
            if (seq !== loadSeq) return;

            if (!res.ok) {
                throw new Error(data.error || 'Could not load leaderboard.');
            }

            renderYearTabs(Array.isArray(data.availableYears) ? data.availableYears : availableYears);
            renderCountryTabs(Array.isArray(data.availableCountries) ? data.availableCountries : []);
            if (totalEl) totalEl.textContent = Number(data.totalTravelers || 0).toLocaleString();
            const entries = Array.isArray(data.entries) ? data.entries : [];
            latestEntries = entries;
            const matchedSpotlight = data.selectedUserEntry
                || (selectedUserId ? entries.find((e) => Number(e.id) === selectedUserId) || null : null);
            renderSpotlight(matchedSpotlight, Boolean(selectedUserId));
            renderMyRankBanner(data.currentUserEntry || null);
            renderPodium(entries);
            renderTable(entries);
            syncGlobeCountriesFromLeaderboard();
        } catch (err) {
            if (seq !== loadSeq) return;
            if (errorBanner) errorBanner.classList.remove('hidden');
            if (errorMsg) errorMsg.textContent = err && err.message ? err.message : 'Could not load leaderboard.';
            latestEntries = [];
            renderPodium([]);
            renderTable([]);
        } finally {
            if (seq === loadSeq && loadingEl) {
                loadingEl.classList.add('hidden');
            }
        }
    }

    function wireAuthButton() {
        const btn = document.getElementById('lb-auth-btn');
        const icon = document.getElementById('lb-auth-icon');
        if (!btn) return;

        const updateAuthUI = (user) => {
            if (icon) icon.textContent = user ? 'logout' : 'login';
            btn.title = user ? `Signed in as ${user.displayName || user.email} — Click to sign out` : 'Sign in with Google';
            btn.setAttribute('aria-label', btn.title);
        };

        const bindAuth = () => {
            if (!window.TravelAuth) return false;
            window.TravelAuth.onAuthChange((user) => {
                updateAuthUI(user);
                loadLeaderboard();
            });
            btn.addEventListener('click', async () => {
                try {
                    const user = window.TravelAuth.getUser();
                    if (user) {
                        await window.TravelAuth.logOut();
                    } else {
                        await window.TravelAuth.signInWithGoogle();
                    }
                } catch (err) {
                    const errorBanner = document.getElementById('lb-error-banner');
                    const errorMsg = document.getElementById('lb-error-message');
                    if (errorBanner && errorMsg) {
                        errorMsg.textContent = err && err.code === 'auth/popup-closed-by-user'
                            ? 'Sign-in was canceled.'
                            : (err && err.message ? err.message : 'Sign-in failed. Please try again.');
                        errorBanner.classList.remove('hidden');
                    }
                }
            });
            return true;
        };

        if (!bindAuth()) {
            window.addEventListener('load', () => bindAuth(), { once: true });
        }
    }

    function readInitialUrlParams() {
        try {
            const params = new URLSearchParams(window.location.search || '');
            const rawId = (params.get('userId') || params.get('id') || '').trim();
            if (/^\d{1,9}$/.test(rawId)) {
                const parsed = Number.parseInt(rawId, 10);
                if (Number.isInteger(parsed) && parsed > 0 && parsed <= 2147483647) {
                    selectedUserId = parsed;
                }
            }
            const rawSearch = (params.get('search') || '').trim().slice(0, 60);
            if (rawSearch) {
                currentSearch = rawSearch;
                const input = document.getElementById('lb-search-input');
                if (input) input.value = rawSearch;
            }
            const rawYear = parseYearParam(params.get('year'));
            if (rawYear !== null) {
                currentYear = rawYear;
            }
            const rawSort = (params.get('sortBy') || '').trim().toLowerCase();
            if (VALID_SORTS.has(rawSort)) {
                currentSort = rawSort;
                document.querySelectorAll('#lb-sort-tabs [data-sort]').forEach((tab) => {
                    const active = tab.getAttribute('data-sort') === currentSort;
                    tab.classList.toggle('active', active);
                    tab.setAttribute('aria-selected', String(active));
                    if (active && typeof tab.scrollIntoView === 'function') {
                        tab.scrollIntoView({ behavior: 'auto', inline: 'center', block: 'nearest' });
                    }
                });
            }
            const rawCountry = parseCountryParam(params.get('country'));
            if (rawCountry && currentSort === 'states') {
                currentCountry = rawCountry;
            }
        } catch (_) {
            // Keep defaults
        }
    }

    function wireControls() {
        const tabs = document.querySelectorAll('#lb-sort-tabs [data-sort]');
        tabs.forEach((tab) => {
            tab.addEventListener('click', () => {
                const nextSort = tab.getAttribute('data-sort') || 'distance';
                if (nextSort === currentSort) return;
                currentSort = nextSort;
                if (currentSort !== 'states') {
                    currentCountry = null;
                }
                tabs.forEach((t) => {
                    const active = t === tab;
                    t.classList.toggle('active', active);
                    t.setAttribute('aria-selected', String(active));
                });
                if (typeof tab.scrollIntoView === 'function') {
                    tab.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
                }
                renderCountryTabs(availableCountries);
                updateUrlParams();
                loadLeaderboard();
            });
        });

        const topBtn = document.getElementById('taskbar-top');
        if (topBtn) {
            topBtn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
        }

        const shareBtn = document.getElementById('taskbar-share');
        if (shareBtn) {
            shareBtn.addEventListener('click', () => {
                const target = spotlightEntry || currentUserEntry || latestEntries[0];
                if (target) openPassportModal(target);
            });
        }

        const myThumbBtn = document.getElementById('lb-my-passport-thumb-btn');
        if (myThumbBtn) {
            myThumbBtn.addEventListener('click', () => {
                if (currentUserEntry) openPassportModal(currentUserEntry);
            });
        }

        const myPassportOpenBtn = document.getElementById('lb-my-passport-open-btn');
        if (myPassportOpenBtn) {
            myPassportOpenBtn.addEventListener('click', () => {
                if (currentUserEntry) openPassportModal(currentUserEntry);
            });
        }

        const myCopyLinkBtn = document.getElementById('lb-my-copy-link-btn');
        if (myCopyLinkBtn) {
            myCopyLinkBtn.addEventListener('click', () => {
                if (currentUserEntry) {
                    copyStatsLink(currentUserEntry, document.getElementById('lb-my-copy-link-label'));
                }
            });
        }

        const spotlightPassBtn = document.getElementById('lb-spotlight-passport-btn');
        if (spotlightPassBtn) {
            spotlightPassBtn.addEventListener('click', () => {
                if (spotlightEntry) openPassportModal(spotlightEntry);
            });
        }

        const spotlightClearBtn = document.getElementById('lb-spotlight-clear-btn');
        if (spotlightClearBtn) {
            spotlightClearBtn.addEventListener('click', () => clearSelectedUser());
        }

        const spotlightResetBtn = document.getElementById('lb-spotlight-reset-btn');
        if (spotlightResetBtn) {
            spotlightResetBtn.addEventListener('click', () => clearSelectedUser());
        }

        const spotlightAllTimeBtn = document.getElementById('lb-spotlight-alltime-btn');
        if (spotlightAllTimeBtn) {
            spotlightAllTimeBtn.addEventListener('click', () => setActiveYear(null));
        }

        const emptyAllTimeBtn = document.getElementById('lb-empty-alltime-btn');
        if (emptyAllTimeBtn) {
            emptyAllTimeBtn.addEventListener('click', () => {
                if (getActiveStatesCountry()) {
                    setActiveCountry(null);
                } else {
                    setActiveYear(null);
                }
            });
        }

        const spotlightCopyBtn = document.getElementById('lb-spotlight-copy-link');
        if (spotlightCopyBtn) {
            spotlightCopyBtn.addEventListener('click', () => {
                if (spotlightEntry) {
                    copyStatsLink(spotlightEntry, document.getElementById('lb-spotlight-copy-label'));
                }
            });
        }

        const modalClose = document.getElementById('lb-passport-modal-close');
        if (modalClose) modalClose.addEventListener('click', closePassportModal);
        const modalEl = document.getElementById('lb-passport-modal');
        if (modalEl) {
            modalEl.addEventListener('click', (e) => {
                if (e.target === modalEl) closePassportModal();
            });
        }
        const modalDl = document.getElementById('lb-passport-modal-download');
        if (modalDl) {
            modalDl.addEventListener('click', () => {
                if (modalEntry) downloadPassportPng(modalEntry);
            });
        }
        window.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') closePassportModal();
        });

        const searchInput = document.getElementById('lb-search-input');
        if (searchInput) {
            searchInput.addEventListener('input', () => {
                clearTimeout(searchTimer);
                searchTimer = setTimeout(() => {
                    currentSearch = searchInput.value.trim();
                    updateUrlParams();
                    loadLeaderboard();
                }, 220);
            });
        }

        const retryBtn = document.getElementById('lb-retry-btn');
        if (retryBtn) {
            retryBtn.addEventListener('click', () => loadLeaderboard());
        }

        const removeBtn = document.getElementById('lb-remove-my-entry');
        if (removeBtn) {
            removeBtn.addEventListener('click', async () => {
                if (!window.TravelAuth || !window.TravelAuth.getUser()) return;
                removeBtn.disabled = true;
                removeBtn.textContent = 'Removing…';
                try {
                    const res = await window.TravelAuth.authFetch('/api/leaderboard/me', { method: 'DELETE' });
                    if (!res.ok) throw new Error('Could not remove your score.');
                    await loadLeaderboard();
                } catch (err) {
                    const errorBanner = document.getElementById('lb-error-banner');
                    const errorMsg = document.getElementById('lb-error-message');
                    if (errorBanner && errorMsg) {
                        errorMsg.textContent = err && err.message ? err.message : 'Could not remove your score.';
                        errorBanner.classList.remove('hidden');
                    }
                } finally {
                    removeBtn.disabled = false;
                    removeBtn.textContent = 'Remove my score';
                }
            });
        }
    }

    document.addEventListener('DOMContentLoaded', () => {
        renderBottomThemeStrip();
        readInitialUrlParams();
        renderYearTabs([]);
        renderCountryTabs([]);
        wireControls();
        wireAuthButton();
        initSpinningBackgroundGlobe();
        loadLeaderboard();
    });
})();
