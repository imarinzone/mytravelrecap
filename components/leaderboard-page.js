/**
 * Controller for /leaderboard — visually identical to the main My Travel Recap page:
 *  - Spinning 3D Globe in the background synced with all 17 MapToPoster themes
 *  - Same Top Floating Nav Bar (for each leaderboard stat) and Bottom Theme + Nav Bar
 *  - Verified Digital Passport display + PNG download for every opted-in leaderboard traveler
 */
(function () {
    'use strict';

    let currentSort = 'distance';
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

    const VALID_SORTS = new Set(['distance', 'countries', 'states', 'visits', 'trips', 'co2']);

    const SORT_LABELS = {
        distance: 'Ranked by Total Distance',
        countries: 'Ranked by Countries Explored',
        states: 'Ranked by States & Regions',
        visits: 'Ranked by Total Visits',
        trips: 'Ranked by Trips Detected',
        co2: 'Ranked by CO₂ Saved'
    };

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

    function formatDistance(km) {
        return `${Math.round(Number(km) || 0).toLocaleString()} km`;
    }

    function formatPrimaryMetric(entry, sortKey) {
        switch (sortKey) {
            case 'countries':
                return `${entry.countriesCount} ${entry.countriesCount === 1 ? 'country' : 'countries'}`;
            case 'states':
                return `${entry.statesCount} ${entry.statesCount === 1 ? 'state' : 'states'}`;
            case 'visits':
                return `${entry.totalVisits.toLocaleString()} visits`;
            case 'trips':
                return `${entry.totalTrips.toLocaleString()} trips`;
            case 'co2':
                return `${Math.round(entry.co2SavedKg).toLocaleString()} kg CO₂`;
            case 'distance':
            default:
                return formatDistance(entry.totalDistanceKm);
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
        const codes = Array.isArray(entry.countryCodes) ? entry.countryCodes : [];
        const countries = codes.map((code) => {
            const upper = String(code || '').toUpperCase();
            const meta = window.CountryFlags ? window.CountryFlags.getCountryMetaByCode(upper) : null;
            return {
                code: upper,
                name: (meta && meta.name) || upper,
                visits: 0,
                stateCount: 0
            };
        });
        return {
            leaderboardId: entry.id || null,
            countries,
            totalCountries: entry.countriesCount || countries.length,
            totalStates: entry.statesCount || 0,
            totalDistanceKm: entry.totalDistanceKm || 0,
            totalVisits: entry.totalVisits || 0,
            totalTrips: entry.totalTrips || 0,
            periodLabel: `Rank #${entry.rank || 1} · All-Time`,
            holderName: entry.displayName || 'Traveler'
        };
    }

    function buildEntryStatsUrl(entry) {
        const url = new URL('/leaderboard', window.location.origin);
        if (entry && Number.isInteger(Number(entry.id)) && Number(entry.id) > 0) {
            url.searchParams.set('userId', String(entry.id));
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
        const filename = `mytravelrecap-passport-${slug}${entry.id ? `-id${entry.id}` : ''}.png`;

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
            window.history.replaceState({}, '', url.pathname + url.search);
        } catch (_) {
            // Non-blocking
        }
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

        if (!entry) {
            if (content) content.classList.add('hidden');
            if (notFound) notFound.classList.remove('hidden');
            if (notFoundText) {
                notFoundText.textContent = selectedUserId
                    ? `No traveler record found for ID #${selectedUserId}. They may have removed their leaderboard entry.`
                    : 'No traveler record found.';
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
            kickerEl.textContent = `TRAVELER RECORD · ID #${entry.id}${entry.isCurrentUser ? ' · YOU' : ''}`;
        }
        if (nameEl) {
            nameEl.textContent = entry.displayName || 'Traveler';
        }
        if (rankLineEl) {
            rankLineEl.textContent = `Rank #${entry.rank} (${SORT_LABELS[currentSort] || 'Distance'}) · ${entry.yearsSpan} ${entry.yearsSpan === 1 ? 'year' : 'years'} tracked`;
        }

        if (statsGrid) {
            statsGrid.innerHTML = '';
            const items = [
                { label: 'Total Distance', value: formatDistance(entry.totalDistanceKm), accent: currentSort === 'distance' },
                { label: 'Countries Visited', value: String(entry.countriesCount), accent: currentSort === 'countries' },
                { label: 'States & Regions', value: String(entry.statesCount), accent: currentSort === 'states' },
                { label: 'Total Visits', value: entry.totalVisits.toLocaleString(), accent: currentSort === 'visits' },
                { label: 'Unique Places', value: entry.uniquePlaces.toLocaleString(), accent: false },
                { label: 'Trips Detected', value: entry.totalTrips.toLocaleString(), accent: currentSort === 'trips' },
                { label: 'Longest Drive', value: formatDistance(entry.longestDriveKm), accent: false },
                { label: 'CO₂ Saved', value: `${Math.round(entry.co2SavedKg).toLocaleString()} kg`, accent: currentSort === 'co2' }
            ];
            items.forEach((item) => {
                const cell = document.createElement('div');
                const valEl = document.createElement('div');
                valEl.className = `font-atlas-mono tabular-nums text-lg sm:text-xl font-extrabold${item.accent ? ' poster-accent' : ' poster-ink'}`;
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
            flagsEl.appendChild(createFlagsStrip(entry.countryCodes, 18));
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
            spanEl.textContent = `${entry.yearsSpan} ${entry.yearsSpan === 1 ? 'yr' : 'yrs'} span`;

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
            subMeta.className = 'font-atlas-mono tabular-nums text-xs poster-ink-muted mt-1.5';
            subMeta.textContent = `ID #${entry.id} · ${entry.countriesCount} countries · ${entry.statesCount} states`;

            body.appendChild(nameBtn);
            body.appendChild(metricEl);
            body.appendChild(subMeta);

            const bottomRow = document.createElement('div');
            bottomRow.className = 'flex items-center justify-between gap-2 pt-2 border-t border-current/10';
            bottomRow.appendChild(createFlagsStrip(entry.countryCodes, 5));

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

    function renderTable(entries) {
        const tbody = document.getElementById('lb-table-body');
        const tableWrap = document.getElementById('lb-table-wrap');
        const emptyEl = document.getElementById('lb-empty');
        const emptyCopy = document.getElementById('lb-empty-copy');
        if (!tbody || !tableWrap || !emptyEl) return;

        tbody.innerHTML = '';

        if (!entries.length) {
            tableWrap.classList.add('hidden');
            emptyEl.classList.remove('hidden');
            if (emptyCopy) {
                emptyCopy.textContent = currentSearch
                    ? `No travelers matched "${currentSearch}". Try another name or clear your search.`
                    : 'Be the first traveler on the board. Upload your Google Timeline file and opt in on the final recap screen to save your highest stats & Digital Passport.';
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
            tdName.className = 'py-3.5 px-3 max-w-[210px]';
            const nameBtn = document.createElement('button');
            nameBtn.type = 'button';
            nameBtn.className = 'font-poster font-bold poster-ink truncate max-w-full text-left hover:underline cursor-pointer block';
            nameBtn.textContent = entry.displayName + (entry.isCurrentUser ? ' (You)' : '');
            nameBtn.title = `View ${entry.displayName}'s full stats (ID #${entry.id})`;
            nameBtn.addEventListener('click', () => focusTravelerById(entry.id));
            const subWrap = document.createElement('div');
            subWrap.className = 'font-atlas-mono tabular-nums text-[11px] poster-ink-muted mt-0.5';
            subWrap.textContent = `ID #${entry.id} · ${entry.uniquePlaces.toLocaleString()} places · ${entry.yearsSpan}y`;
            tdName.appendChild(nameBtn);
            tdName.appendChild(subWrap);

            const tdFlags = document.createElement('td');
            tdFlags.className = 'py-3.5 px-3 hidden sm:table-cell';
            tdFlags.appendChild(createFlagsStrip(entry.countryCodes, 5));

            const tdDist = document.createElement('td');
            tdDist.className = `py-3.5 px-3 text-right font-atlas-mono tabular-nums whitespace-nowrap${currentSort === 'distance' ? ' font-bold poster-accent' : ''}`;
            tdDist.textContent = formatDistance(entry.totalDistanceKm);

            const tdCountries = document.createElement('td');
            tdCountries.className = `py-3.5 px-3 text-right font-atlas-mono tabular-nums whitespace-nowrap${currentSort === 'countries' ? ' font-bold poster-accent' : ''}`;
            tdCountries.textContent = String(entry.countriesCount);

            const tdStates = document.createElement('td');
            tdStates.className = `py-3.5 px-3 text-right font-atlas-mono tabular-nums whitespace-nowrap${currentSort === 'states' ? ' font-bold poster-accent' : ''}`;
            tdStates.textContent = String(entry.statesCount);

            const tdVisits = document.createElement('td');
            tdVisits.className = `py-3.5 px-3 text-right font-atlas-mono tabular-nums whitespace-nowrap hidden md:table-cell${currentSort === 'visits' ? ' font-bold poster-accent' : ''}`;
            tdVisits.textContent = entry.totalVisits.toLocaleString();

            const tdTrips = document.createElement('td');
            tdTrips.className = `py-3.5 px-3 text-right font-atlas-mono tabular-nums whitespace-nowrap hidden lg:table-cell${currentSort === 'trips' ? ' font-bold poster-accent' : ''}`;
            tdTrips.textContent = entry.totalTrips.toLocaleString();

            const tdCo2 = document.createElement('td');
            tdCo2.className = `py-3.5 px-3 text-right font-atlas-mono tabular-nums whitespace-nowrap hidden xl:table-cell${currentSort === 'co2' ? ' font-bold poster-accent' : ''}`;
            tdCo2.textContent = `${Math.round(entry.co2SavedKg).toLocaleString()} kg`;

            const tdPassport = document.createElement('td');
            tdPassport.className = 'py-3.5 pl-2 pr-5 text-right whitespace-nowrap';
            const passBtn = document.createElement('button');
            passBtn.type = 'button';
            passBtn.className = 'earth-action-btn inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer';
            passBtn.title = `View ${entry.displayName}'s Digital Passport`;
            passBtn.innerHTML = '<span class="material-icons-round text-sm" aria-hidden="true">badge</span><span class="hidden sm:inline">Passport</span>';
            passBtn.addEventListener('click', () => openPassportModal(entry));
            tdPassport.appendChild(passBtn);

            tr.appendChild(tdRank);
            tr.appendChild(tdName);
            tr.appendChild(tdFlags);
            tr.appendChild(tdDist);
            tr.appendChild(tdCountries);
            tr.appendChild(tdStates);
            tr.appendChild(tdVisits);
            tr.appendChild(tdTrips);
            tr.appendChild(tdCo2);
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
        if (rankNum) rankNum.textContent = `#${entry.rank}`;
        if (kickerEl) kickerEl.textContent = `YOUR PERSONAL DIGITAL PASSPORT · ID #${entry.id}`;
        if (nameEl) nameEl.textContent = `${entry.displayName} · Personal Best`;
        if (summaryEl) {
            summaryEl.textContent = `${formatDistance(entry.totalDistanceKm)} · ${entry.countriesCount} countries · ${entry.statesCount} states · ${entry.totalVisits.toLocaleString()} visits`;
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

        if (kickerEl) kickerEl.textContent = SORT_LABELS[currentSort] || 'Ranked by Total Distance';
        if (loadingEl) loadingEl.classList.remove('hidden');
        if (tableWrap) tableWrap.classList.add('hidden');
        if (emptyEl) emptyEl.classList.add('hidden');
        if (errorBanner) errorBanner.classList.add('hidden');

        try {
            const params = new URLSearchParams({ sortBy: currentSort, limit: '100' });
            if (currentSearch) params.set('search', currentSearch);
            if (selectedUserId) params.set('userId', String(selectedUserId));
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
                tabs.forEach((t) => {
                    const active = t === tab;
                    t.classList.toggle('active', active);
                    t.setAttribute('aria-selected', String(active));
                });
                if (typeof tab.scrollIntoView === 'function') {
                    tab.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
                }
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
        wireControls();
        wireAuthButton();
        initSpinningBackgroundGlobe();
        loadLeaderboard();
    });
})();
