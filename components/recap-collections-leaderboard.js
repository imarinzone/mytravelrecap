/**
 * Controller for:
 *  - Highlighted World Map Countries Card + Highlighted Single-Country States Map Card + Digital Passport Card
 *  - Shareable 9:16 PNG export via bottom nav bar #taskbar-share (no duplicate inline share buttons)
 *  - Optional Leaderboard Score Card on the final recap screen + Digital Passport display for opted-in users
 */
(function (root) {
    'use strict';

    const state = {
        allSegments: [],
        yearSegments: [],
        allTimeCountriesData: { countries: [], totalCountries: 0, totalStates: 0 },
        yearCountriesData: { countries: [], totalCountries: 0, totalStates: 0 },
        selectedStateCountryKey: null,
        selectedYear: null,
        isUserUploadedData: false,
        highestStatsPayload: null,
        submittedEntry: null,
        isSubmitting: false,
        checkedServerEntryForUid: null,
        worldGeoJSON: null,
        admin1GeoJSON: null,
        countriesDrawSeq: 0,
        statesDrawSeq: 0,
        lightboxDataset: null,
        lightboxObjectUrl: null,
        lightboxBlob: null,
        lightboxFilename: 'mytravelrecap-digital-passport.png'
    };

    function getActivePosterTheme() {
        const themeId = (document.body && document.body.getAttribute('data-map-poster-theme')) || 'midnight_blue';
        if (root.MapPosterEngine && typeof root.MapPosterEngine.getMapPosterTheme === 'function') {
            const t = root.MapPosterEngine.getMapPosterTheme(themeId);
            return {
                ...t,
                accent: t.road_motorway || t.text,
                isLight: !t.isDark
            };
        }
        return { isDark: true, isLight: false };
    }

    function enrichCountriesData(segments) {
        if (!root.timelineUtils || typeof root.timelineUtils.extractCountriesAndStates !== 'function') {
            return { countries: [], totalCountries: 0, totalStates: 0 };
        }
        const raw = root.timelineUtils.extractCountriesAndStates(segments || []);
        const enriched = (raw.countries || []).map((c) => {
            const meta = root.CountryFlags
                ? root.CountryFlags.getCountryMeta(c.name)
                : { code: '', name: c.name, totalStates: null, flag: '🌍' };
            return {
                ...c,
                name: meta.name || c.name,
                code: meta.code || '',
                flag: meta.flag || '🌍',
                totalStates: meta.totalStates || null
            };
        });
        return {
            countries: enriched,
            totalCountries: enriched.length,
            totalStates: enriched.reduce((sum, c) => sum + (c.stateCount || 0), 0)
        };
    }

    function getActiveCountriesDataset(mode) {
        const useOverall = mode === 'overall' || !state.selectedYear;
        const data = useOverall ? state.allTimeCountriesData : state.yearCountriesData;
        return data && data.countries && data.countries.length ? data : state.allTimeCountriesData;
    }

    function createFlagNode(code, w = 30, h = 20, radius = 4) {
        if (root.CountryFlags && typeof root.CountryFlags.createFlagCanvasElement === 'function') {
            return root.CountryFlags.createFlagCanvasElement(code, w, h, radius);
        }
        const span = document.createElement('span');
        span.textContent = code || '🌍';
        return span;
    }

    function prepareHighDpiCanvas(canvas, aspectRatio) {
        const rect = canvas.getBoundingClientRect();
        const cssW = Math.max(280, Math.round(rect.width || canvas.parentElement?.clientWidth || 720));
        const cssH = Math.max(180, Math.round(rect.height || cssW / aspectRatio));
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const targetW = Math.round(cssW * dpr);
        const targetH = Math.round(cssH * dpr);
        if (canvas.width !== targetW || canvas.height !== targetH) {
            canvas.width = targetW;
            canvas.height = targetH;
        }
        const ctx = canvas.getContext('2d');
        if (!ctx) return null;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, cssW, cssH);
        return { ctx, w: cssW, h: cssH };
    }

    async function ensureWorldGeoLoaded() {
        if (state.worldGeoJSON) return state.worldGeoJSON;
        if (root.CollectionShareCards && typeof root.CollectionShareCards.loadWorldCountriesGeoJSON === 'function') {
            state.worldGeoJSON = await root.CollectionShareCards.loadWorldCountriesGeoJSON();
        }
        return state.worldGeoJSON;
    }

    async function ensureAdmin1GeoLoaded() {
        if (state.admin1GeoJSON) return state.admin1GeoJSON;
        if (root.CollectionShareCards && typeof root.CollectionShareCards.loadAdmin1GeoJSON === 'function') {
            state.admin1GeoJSON = await root.CollectionShareCards.loadAdmin1GeoJSON();
        }
        return state.admin1GeoJSON;
    }

    async function drawCountriesMapCanvas(countries) {
        const canvas = document.getElementById('countries-world-map-canvas');
        if (!canvas || !root.CollectionShareCards) return;
        const seq = ++state.countriesDrawSeq;
        const theme = getActivePosterTheme();

        const paint = (worldGeo) => {
            if (seq !== state.countriesDrawSeq) return;
            const prepared = prepareHighDpiCanvas(canvas, 1.9);
            if (!prepared) return;
            root.CollectionShareCards.drawHighlightedCountriesWorldMap(
                prepared.ctx,
                0,
                0,
                prepared.w,
                prepared.h,
                countries,
                worldGeo,
                theme,
                { frameless: true, pad: 0.025, showEquator: true }
            );
        };

        if (state.worldGeoJSON || root.countryGeoJSONCache) {
            paint(state.worldGeoJSON || root.countryGeoJSONCache);
        } else {
            paint(null);
            const loaded = await ensureWorldGeoLoaded();
            if (loaded) paint(loaded);
        }
    }

    function renderCountriesCardUI() {
        const countEl = document.getElementById('stat-countries-card-count');
        const subEl = document.getElementById('stat-countries-card-sub');
        const ribbonEl = document.getElementById('countries-card-flag-ribbon');

        const data = getActiveCountriesDataset(state.selectedYear ? 'year' : 'overall');
        const countries = data.countries || [];
        const pct = ((countries.length / 195) * 100).toFixed(1);

        if (countEl) {
            countEl.textContent = `${countries.length} ${countries.length === 1 ? 'Country' : 'Countries'}`;
        }
        if (subEl) {
            const period = state.selectedYear ? `in ${state.selectedYear}` : 'all-time';
            subEl.textContent = `${pct}% of Earth highlighted ${period} · ${data.totalStates} states & regions`;
        }

        drawCountriesMapCanvas(countries);

        if (ribbonEl) {
            ribbonEl.innerHTML = '';
            const shown = countries.slice(0, 16);
            shown.forEach((c, idx) => {
                if (idx > 0) {
                    const sep = document.createElement('span');
                    sep.className = 'poster-ink-muted opacity-35 text-xs select-none';
                    sep.setAttribute('aria-hidden', 'true');
                    sep.textContent = '·';
                    ribbonEl.appendChild(sep);
                }
                const wrap = document.createElement('button');
                wrap.type = 'button';
                wrap.className = 'collection-flag-token inline-flex items-center gap-1.5 px-1.5 py-1 transition-opacity duration-150 opacity-85 hover:opacity-100 cursor-pointer';
                wrap.title = `${c.name} (${c.stateCount} ${c.stateCount === 1 ? 'state' : 'states'})`;
                wrap.setAttribute('aria-label', `Focus ${c.name} on globe`);
                wrap.appendChild(createFlagNode(c.code, 22, 15, 2));
                const codeSpan = document.createElement('span');
                codeSpan.className = 'font-atlas-mono text-[11px] font-semibold poster-ink tracking-wide';
                codeSpan.textContent = c.code || c.name.slice(0, 3).toUpperCase();
                wrap.appendChild(codeSpan);
                wrap.addEventListener('click', () => {
                    if (Number.isFinite(c.lng) && Number.isFinite(c.lat) && typeof root.focusMainGlobeOn === 'function') {
                        root.focusMainGlobeOn(c.lng, c.lat, c.name);
                    }
                });
                ribbonEl.appendChild(wrap);
            });
            if (countries.length > 16) {
                const more = document.createElement('span');
                more.className = 'font-atlas-mono text-[11px] poster-ink-muted pl-1.5';
                more.textContent = `+${countries.length - 16} more`;
                ribbonEl.appendChild(more);
            }
        }
    }

    function getSelectedStateCountry(mode) {
        const data = getActiveCountriesDataset(mode);
        const countries = data.countries || [];
        if (!countries.length) return null;
        if (state.selectedStateCountryKey) {
            const found = countries.find(
                (c) => (c.code && c.code === state.selectedStateCountryKey) || c.name === state.selectedStateCountryKey
            );
            if (found) return found;
        }
        return countries[0];
    }

    async function drawStatesMapCanvas(activeCountry) {
        const canvas = document.getElementById('states-country-map-canvas');
        if (!canvas || !root.CollectionShareCards || !activeCountry) return;
        const seq = ++state.statesDrawSeq;
        const theme = getActivePosterTheme();

        const paint = (worldGeo, admin1Geo) => {
            if (seq !== state.statesDrawSeq) return;
            const prepared = prepareHighDpiCanvas(canvas, 1.55);
            if (!prepared) return;
            root.CollectionShareCards.drawHighlightedCountryStatesMap(
                prepared.ctx,
                0,
                0,
                prepared.w,
                prepared.h,
                activeCountry,
                worldGeo,
                admin1Geo,
                theme,
                { frameless: true, pad: 0.06, showLabels: true }
            );
        };

        // Immediate render with cached GeoJSON, then refine once Admin-1 state boundaries finish loading
        const worldGeo = state.worldGeoJSON || root.countryGeoJSONCache || (await ensureWorldGeoLoaded());
        paint(worldGeo, state.admin1GeoJSON);

        if (!state.admin1GeoJSON) {
            const admin1Geo = await ensureAdmin1GeoLoaded();
            if (admin1Geo) {
                paint(worldGeo, admin1Geo);
            }
        }
    }

    function renderStatesCardUI(focusGlobe = false) {
        const tabsEl = document.getElementById('states-card-country-tabs');
        const heroFlagSlot = document.getElementById('states-card-hero-flag');
        const titleEl = document.getElementById('states-card-country-title');
        const metaEl = document.getElementById('states-card-country-meta');
        const captionEl = document.getElementById('states-card-highlighted-caption');
        if (!tabsEl) return;

        const data = getActiveCountriesDataset(state.selectedYear ? 'year' : 'overall');
        const countries = data.countries || [];

        tabsEl.innerHTML = '';

        if (!countries.length) {
            if (heroFlagSlot) heroFlagSlot.innerHTML = '';
            if (titleEl) titleEl.textContent = 'States & Regions';
            if (metaEl) metaEl.textContent = 'No regional stops recorded for this period.';
            if (captionEl) captionEl.textContent = '';
            return;
        }

        const activeCountry = getSelectedStateCountry(state.selectedYear ? 'year' : 'overall');
        if (activeCountry) {
            state.selectedStateCountryKey = activeCountry.code || activeCountry.name;
        }

        countries.forEach((c) => {
            const key = c.code || c.name;
            const isActive = activeCountry && key === (activeCountry.code || activeCountry.name);
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = `collection-country-tab inline-flex items-center gap-1.5 px-2.5 py-2 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors${isActive ? ' is-active' : ''}`;
            btn.setAttribute('role', 'tab');
            btn.setAttribute('aria-selected', String(Boolean(isActive)));
            btn.appendChild(createFlagNode(c.code, 18, 12, 2));
            const labelSpan = document.createElement('span');
            labelSpan.textContent = `${c.name} · ${c.stateCount}`;
            btn.appendChild(labelSpan);
            btn.addEventListener('click', () => {
                state.selectedStateCountryKey = key;
                renderStatesCardUI(true);
            });
            tabsEl.appendChild(btn);
        });

        if (!activeCountry) return;

        if (heroFlagSlot) {
            heroFlagSlot.innerHTML = '';
            heroFlagSlot.appendChild(createFlagNode(activeCountry.code, 42, 28, 4));
        }
        if (titleEl) {
            titleEl.textContent = activeCountry.name;
        }
        if (metaEl) {
            const ratio = activeCountry.totalStates
                ? `${activeCountry.stateCount} / ${activeCountry.totalStates} states highlighted (${Math.min(100, Math.round((activeCountry.stateCount / activeCountry.totalStates) * 100))}%)`
                : `${activeCountry.stateCount} ${activeCountry.stateCount === 1 ? 'state' : 'states'} highlighted`;
            metaEl.textContent = `${ratio} · ${activeCountry.visits.toLocaleString()} visits`;
        }

        if (captionEl) {
            const states = activeCountry.states || [];
            if (states.length) {
                const preview = states.slice(0, 7).map((s) => s.name).join('   ·   ');
                captionEl.textContent = states.length > 7
                    ? `${preview}   ·   +${states.length - 7} more`
                    : preview;
            } else {
                captionEl.textContent = `${activeCountry.name} highlighted from your visits`;
            }
        }

        drawStatesMapCanvas(activeCountry);

        if (focusGlobe && Number.isFinite(activeCountry.lng) && Number.isFinite(activeCountry.lat) && typeof root.focusMainGlobeOn === 'function') {
            root.focusMainGlobeOn(activeCountry.lng, activeCountry.lat, activeCountry.name);
        }
    }

    function buildPassportDataset(entryOverride = null) {
        const user = root.TravelAuth ? root.TravelAuth.getUser() : null;
        const localCountries = (state.allTimeCountriesData && state.allTimeCountriesData.countries) || [];
        const localByCode = new Map();
        localCountries.forEach((c) => {
            if (c.code) localByCode.set(c.code.toUpperCase(), c);
        });

        if (entryOverride) {
            const codes = Array.isArray(entryOverride.countryCodes) ? entryOverride.countryCodes : [];
            const countries = codes.map((code) => {
                const upper = String(code || '').toUpperCase();
                const localMatch = localByCode.get(upper);
                if (localMatch) return localMatch;
                const meta = root.CountryFlags ? root.CountryFlags.getCountryMetaByCode(upper) : null;
                return {
                    code: upper,
                    name: (meta && meta.name) || upper,
                    visits: 0,
                    stateCount: 0
                };
            });
            return {
                leaderboardId: entryOverride.id || null,
                holderName: entryOverride.displayName || (user && user.displayName) || 'Verified Traveler',
                countries,
                totalCountries: entryOverride.countriesCount || countries.length,
                totalStates: entryOverride.statesCount || 0,
                totalDistanceKm: entryOverride.totalDistanceKm || 0,
                totalVisits: entryOverride.totalVisits || 0,
                totalTrips: entryOverride.totalTrips || 0,
                periodLabel: entryOverride.rank ? `Rank #${entryOverride.rank} · All-Time` : 'Verified Record'
            };
        }

        const payload = state.highestStatsPayload || {};
        return {
            leaderboardId: (state.submittedEntry && state.submittedEntry.id) || null,
            holderName: (state.submittedEntry && state.submittedEntry.displayName) || (user && user.displayName) || 'Global Traveler',
            countries: localCountries,
            totalCountries: state.allTimeCountriesData.totalCountries || localCountries.length,
            totalStates: state.allTimeCountriesData.totalStates || 0,
            totalDistanceKm: payload.totalDistanceKm || 0,
            totalVisits: payload.totalVisits || 0,
            totalTrips: payload.totalTrips || 0,
            periodLabel: state.submittedEntry && state.submittedEntry.rank
                ? `Rank #${state.submittedEntry.rank} · All-Time`
                : 'All-Time Record'
        };
    }

    function revokeLightboxUrl() {
        if (state.lightboxObjectUrl) {
            try { URL.revokeObjectURL(state.lightboxObjectUrl); } catch (_) { /* ignore */ }
            state.lightboxObjectUrl = null;
        }
        state.lightboxBlob = null;
    }

    async function renderLightboxImage(dataset) {
        const imgEl = document.getElementById('passport-lightbox-img');
        if (!imgEl || !root.CollectionShareCards) {
            return;
        }
        const renderAsync = typeof root.CollectionShareCards.renderDigitalPassportCanvasAsync === 'function'
            ? root.CollectionShareCards.renderDigitalPassportCanvasAsync
            : (ds, th, w, h) => Promise.resolve(root.CollectionShareCards.renderDigitalPassportCanvas(ds, th, w, h));
        const canvas = await renderAsync(dataset, getActivePosterTheme(), 1080, 1350);
        if (!canvas || !state.lightboxDataset) return;
        const slug = String(dataset.holderName || 'traveler').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'traveler';
        state.lightboxFilename = `mytravelrecap-digital-passport-${slug}.png`;

        canvas.toBlob((blob) => {
            if (!blob || !state.lightboxDataset) return;
            revokeLightboxUrl();
            state.lightboxBlob = blob;
            state.lightboxObjectUrl = URL.createObjectURL(blob);
            imgEl.src = state.lightboxObjectUrl;
        }, 'image/png');
    }

    function openPassportImageLightbox(dataset) {
        const modal = document.getElementById('passport-image-lightbox');
        if (!modal || !dataset) return;
        state.lightboxDataset = dataset;
        modal.classList.remove('hidden');
        renderLightboxImage(dataset);
    }

    function closePassportImageLightbox() {
        const modal = document.getElementById('passport-image-lightbox');
        if (modal) modal.classList.add('hidden');
        const imgEl = document.getElementById('passport-lightbox-img');
        if (imgEl) imgEl.removeAttribute('src');
        state.lightboxDataset = null;
        revokeLightboxUrl();
    }

    async function downloadLightboxPassportPng() {
        if (state.lightboxBlob) {
            const url = URL.createObjectURL(state.lightboxBlob);
            const a = document.createElement('a');
            a.href = url;
            a.download = state.lightboxFilename || 'mytravelrecap-digital-passport.png';
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
            return;
        }
        if (state.lightboxDataset && root.CollectionShareCards) {
            const renderAsync = typeof root.CollectionShareCards.renderDigitalPassportCanvasAsync === 'function'
                ? root.CollectionShareCards.renderDigitalPassportCanvasAsync
                : (ds, th, w, h) => Promise.resolve(root.CollectionShareCards.renderDigitalPassportCanvas(ds, th, w, h));
            const canvas = await renderAsync(state.lightboxDataset, getActivePosterTheme(), 1080, 1350);
            if (!canvas) return;
            canvas.toBlob((blob) => {
                if (!blob) return;
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = state.lightboxFilename || 'mytravelrecap-digital-passport.png';
                document.body.appendChild(a);
                a.click();
                a.remove();
                setTimeout(() => URL.revokeObjectURL(url), 1000);
            }, 'image/png');
        }
    }

    function renderDigitalPassportUI() {
        const metaEl = document.getElementById('passport-card-meta');
        const dataset = buildPassportDataset(null);
        const countriesCount = dataset.countries ? dataset.countries.length : 0;
        const totalKm = Math.round(dataset.totalDistanceKm || 0).toLocaleString();
        const idTag = dataset.leaderboardId ? ` · ID #${dataset.leaderboardId}` : '';

        if (metaEl) {
            metaEl.textContent = `${countriesCount} ${countriesCount === 1 ? 'Country Stamp' : 'Country Stamps'} · ${dataset.totalStates} Regions · ${totalKm} km${idTag}`;
        }
    }

    function renderOptedInLeaderboardPassport(entry) {
        const shell = document.getElementById('lb-opted-passport-preview');
        const holderEl = document.getElementById('lb-opted-passport-holder');
        const metaEl = document.getElementById('lb-opted-passport-meta');
        const statsLink = document.getElementById('lb-opted-stats-link');
        if (!shell) return;

        if (!entry) {
            shell.classList.add('hidden');
            return;
        }

        shell.classList.remove('hidden');
        const holder = entry.displayName || 'Traveler';
        const rankStr = entry.rank ? `Rank #${entry.rank} · ` : '';
        const idStr = entry.id ? `ID #${entry.id} · ` : '';

        if (holderEl) {
            holderEl.textContent = holder;
        }
        if (metaEl) {
            metaEl.textContent = `${rankStr}${idStr}${entry.countriesCount || 0} Stamps · ${entry.statesCount || 0} States · ${Math.round(entry.totalDistanceKm || 0).toLocaleString()} km`;
        }
        if (statsLink) {
            statsLink.href = entry.id ? `/leaderboard?userId=${encodeURIComponent(String(entry.id))}` : '/leaderboard';
        }
    }

    async function fetchExistingLeaderboardEntryIfSignedIn() {
        const user = root.TravelAuth ? root.TravelAuth.getUser() : null;
        if (!user) {
            state.checkedServerEntryForUid = null;
            state.submittedEntry = null;
            renderDigitalPassportUI();
            renderOptedInLeaderboardPassport(null);
            return;
        }
        if (state.checkedServerEntryForUid === user.uid) return;
        state.checkedServerEntryForUid = user.uid;

        try {
            const res = await root.TravelAuth.authFetch('/api/leaderboard/me', { cache: 'no-store' });
            if (!res.ok) return;
            const data = await res.json().catch(() => ({}));
            if (data && data.entry) {
                state.submittedEntry = data.entry;
                renderDigitalPassportUI();
                renderLeaderboardScoreCardUI();
            }
        } catch (_) {
            // Non-blocking
        }
    }

    function renderLeaderboardScoreCardUI() {
        const card = document.getElementById('leaderboard-score-card');
        if (!card) return;

        const stats = state.highestStatsPayload;
        const distEl = document.getElementById('lb-card-distance');
        const countriesEl = document.getElementById('lb-card-countries');
        const statesEl = document.getElementById('lb-card-states');
        const visitsEl = document.getElementById('lb-card-visits');
        const tripsEl = document.getElementById('lb-card-trips');
        const co2El = document.getElementById('lb-card-co2');
        const flagsRow = document.getElementById('lb-card-flags');
        const demoNotice = document.getElementById('lb-card-demo-notice');
        const uploadForm = document.getElementById('lb-card-upload-form');
        const nameInput = document.getElementById('lb-display-name-input');
        const submitBtn = document.getElementById('lb-submit-score-btn');
        const submitLabel = document.getElementById('lb-submit-score-label');
        const statusEl = document.getElementById('lb-submit-status');
        const authUserHint = document.getElementById('lb-auth-user-hint');

        if (stats) {
            if (distEl) distEl.textContent = `${Math.round(stats.totalDistanceKm).toLocaleString()} km`;
            if (countriesEl) countriesEl.textContent = String(stats.countriesCount);
            if (statesEl) statesEl.textContent = String(stats.statesCount);
            if (visitsEl) visitsEl.textContent = stats.totalVisits.toLocaleString();
            if (tripsEl) tripsEl.textContent = stats.totalTrips.toLocaleString();
            if (co2El) co2El.textContent = `${Math.round(stats.co2SavedKg).toLocaleString()} kg`;

            if (flagsRow) {
                flagsRow.innerHTML = '';
                (stats.countryCodes || []).slice(0, 12).forEach((code) => {
                    flagsRow.appendChild(createFlagNode(code, 24, 16, 3));
                });
                if ((stats.countryCodes || []).length > 12) {
                    const extra = document.createElement('span');
                    extra.className = 'font-atlas-mono text-xs poster-ink-muted';
                    extra.textContent = `+${stats.countryCodes.length - 12}`;
                    flagsRow.appendChild(extra);
                }
            }
        }

        const allowSubmit = Boolean(state.isUserUploadedData && stats);
        if (demoNotice) demoNotice.classList.toggle('hidden', allowSubmit);
        if (uploadForm) uploadForm.classList.toggle('hidden', !allowSubmit);

        const user = root.TravelAuth ? root.TravelAuth.getUser() : null;
        if (nameInput && user && !nameInput.value.trim()) {
            nameInput.value = user.displayName || (user.email ? user.email.split('@')[0] : '');
        }
        if (authUserHint) {
            authUserHint.textContent = user
                ? `Signed in as ${user.displayName || user.email}`
                : 'Google sign-in verifies your score and keeps only your highest stats.';
        }
        if (submitBtn && submitLabel && !state.isSubmitting) {
            submitBtn.disabled = false;
            if (state.submittedEntry) {
                submitLabel.textContent = 'Update Highest Stats';
            } else {
                submitLabel.textContent = user ? 'Save Highest Stats to Leaderboard' : 'Sign in with Google & Save Stats';
            }
        }
        if (statusEl && state.submittedEntry) {
            statusEl.classList.remove('hidden');
            statusEl.textContent = `Saved · Currently ranked #${state.submittedEntry.rank} globally by distance.`;
        }

        // Show Digital Passport for users who have opted into the leaderboard
        renderOptedInLeaderboardPassport(state.submittedEntry);
    }

    async function handleSubmitLeaderboardScore() {
        if (!state.isUserUploadedData || !state.highestStatsPayload || state.isSubmitting) return;
        const submitBtn = document.getElementById('lb-submit-score-btn');
        const submitLabel = document.getElementById('lb-submit-score-label');
        const statusEl = document.getElementById('lb-submit-status');
        const errorEl = document.getElementById('lb-submit-error');
        const nameInput = document.getElementById('lb-display-name-input');

        if (errorEl) {
            errorEl.classList.add('hidden');
            errorEl.textContent = '';
        }

        state.isSubmitting = true;
        if (submitBtn) submitBtn.disabled = true;
        if (submitLabel) submitLabel.textContent = 'Saving highest stats…';

        try {
            if (!root.TravelAuth) {
                throw new Error('Authentication module is still loading. Please try again.');
            }
            let user = root.TravelAuth.getUser();
            if (!user) {
                user = await root.TravelAuth.signInWithGoogle();
            }
            const displayName = (nameInput && nameInput.value.trim()) || user.displayName || (user.email ? user.email.split('@')[0] : 'Traveler');
            if (nameInput && !nameInput.value.trim()) {
                nameInput.value = displayName;
            }

            const payload = {
                ...state.highestStatsPayload,
                displayName
            };

            const res = await root.TravelAuth.authFetch('/api/leaderboard/submit', {
                method: 'POST',
                body: JSON.stringify(payload)
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                throw new Error(data.error || 'Could not save your leaderboard stats.');
            }

            state.submittedEntry = data.entry || null;
            if (statusEl) {
                statusEl.classList.remove('hidden');
                const rankText = data.entry ? `#${data.entry.rank}` : '';
                statusEl.textContent = data.isNewRecord
                    ? `Personal best saved! You are ranked ${rankText} globally.`
                    : `Synced! Your existing higher all-time records were preserved (Rank ${rankText}).`;
            }
        } catch (err) {
            if (errorEl) {
                errorEl.classList.remove('hidden');
                errorEl.textContent = err && err.code === 'auth/popup-closed-by-user'
                    ? 'Google sign-in was canceled. Click again when ready.'
                    : (err && err.message ? err.message : 'Failed to save stats. Please try again.');
            }
        } finally {
            state.isSubmitting = false;
            renderDigitalPassportUI();
            renderLeaderboardScoreCardUI();
        }
    }

    function updateRecapCollections(ctx) {
        const {
            allSegments,
            yearSegments,
            selectedYear,
            allTimeStats,
            allTimeAdvancedStats,
            allTrips,
            years,
            isUserUploadedData
        } = ctx || {};

        state.allSegments = Array.isArray(allSegments) ? allSegments : [];
        state.yearSegments = Array.isArray(yearSegments) ? yearSegments : state.allSegments;
        state.selectedYear = selectedYear || null;
        if (typeof isUserUploadedData === 'boolean') {
            state.isUserUploadedData = isUserUploadedData;
        }

        state.allTimeCountriesData = enrichCountriesData(state.allSegments);
        state.yearCountriesData = state.selectedYear
            ? enrichCountriesData(state.yearSegments)
            : state.allTimeCountriesData;

        const totalDistanceKm = Math.round(((allTimeStats && allTimeStats.totalDistanceMeters) || 0) / 1000 * 10) / 10;
        const distanceByType = (allTimeAdvancedStats && allTimeAdvancedStats.eco && allTimeAdvancedStats.eco.distanceByType) || {};
        const nonVehicleKm = (distanceByType.WALKING || 0) + (distanceByType.RUNNING || 0) + (distanceByType.CYCLING || 0);
        const co2SavedKg = Math.round((nonVehicleKm * 150) / 1000);
        const longestDriveKm = Math.round((((allTimeAdvancedStats && allTimeAdvancedStats.records && allTimeAdvancedStats.records.longestDrive && allTimeAdvancedStats.records.longestDrive.distance) || 0) / 1000) * 10) / 10;
        const longestWalkKm = Math.round((((allTimeAdvancedStats && allTimeAdvancedStats.records && allTimeAdvancedStats.records.longestWalk && allTimeAdvancedStats.records.longestWalk.distance) || 0) / 1000) * 10) / 10;
        const uniquePlaces = allTimeStats && allTimeStats.visits ? Object.keys(allTimeStats.visits).length : 0;
        const countryCodes = state.allTimeCountriesData.countries.map((c) => c.code).filter(Boolean);

        state.highestStatsPayload = {
            totalDistanceKm,
            countriesCount: Math.max(
                state.allTimeCountriesData.totalCountries,
                allTimeStats && allTimeStats.countries ? (allTimeStats.countries.size || allTimeStats.countries.length || 0) : 0
            ),
            statesCount: state.allTimeCountriesData.totalStates,
            totalVisits: (allTimeStats && allTimeStats.totalVisits) || 0,
            uniquePlaces,
            totalTrips: Array.isArray(allTrips) ? allTrips.length : 0,
            longestDriveKm,
            longestWalkKm,
            co2SavedKg,
            yearsSpan: Array.isArray(years) && years.length ? years.length : 1,
            countryCodes
        };

        renderCountriesCardUI();
        renderStatesCardUI(false);
        renderDigitalPassportUI();
        renderLeaderboardScoreCardUI();
        fetchExistingLeaderboardEntryIfSignedIn();
    }

    async function renderCollectionShareBlob(cardId, mode, selectedCountryKey, theme) {
        if (!root.CollectionShareCards) {
            throw new Error('Collection share renderer not loaded.');
        }

        const worldGeoJSON = (cardId === 'countries_card' || cardId === 'states_card')
            ? await ensureWorldGeoLoaded()
            : null;
        const admin1GeoJSON = cardId === 'states_card'
            ? await ensureAdmin1GeoLoaded()
            : null;

        const W = 1080;
        const H = cardId === 'digital_passport' ? 1350 : 1920;
        const canvas = document.createElement('canvas');
        canvas.width = W;
        canvas.height = H;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
            throw new Error('Could not initialize canvas context.');
        }

        const effectiveMode = cardId === 'digital_passport' ? 'overall' : mode;
        const data = getActiveCountriesDataset(effectiveMode);
        const user = root.TravelAuth ? root.TravelAuth.getUser() : null;
        const periodLabel = effectiveMode === 'overall' || !state.selectedYear
            ? 'All-Time Record'
            : `${state.selectedYear} Recap`;

        const dataset = cardId === 'digital_passport'
            ? buildPassportDataset(null)
            : {
                countries: data.countries || [],
                totalCountries: data.totalCountries || 0,
                totalStates: data.totalStates || 0,
                totalDistanceKm: state.highestStatsPayload ? state.highestStatsPayload.totalDistanceKm : 0,
                totalVisits: state.highestStatsPayload ? state.highestStatsPayload.totalVisits : 0,
                totalTrips: state.highestStatsPayload ? state.highestStatsPayload.totalTrips : 0,
                leaderboardId: (state.submittedEntry && state.submittedEntry.id) || null,
                periodLabel,
                holderName: (state.submittedEntry && state.submittedEntry.displayName) || (user && user.displayName) || 'Global Traveler'
            };

        let filename = `mytravelrecap-${cardId}.png`;
        const geoData = { worldGeoJSON, admin1GeoJSON };

        if (cardId === 'countries_card') {
            root.CollectionShareCards.drawCountriesVisitedCard(ctx, W, H, dataset, theme, geoData);
            filename = `mytravelrecap-countries-${effectiveMode === 'overall' ? 'all-time' : state.selectedYear}.png`;
        } else if (cardId === 'states_card') {
            const countries = dataset.countries;
            const chosen = (selectedCountryKey && countries.find((c) => (c.code || c.name) === selectedCountryKey))
                || getSelectedStateCountry(effectiveMode)
                || countries[0];
            root.CollectionShareCards.drawStatesVisitedCard(ctx, W, H, chosen, dataset, theme, geoData);
            const slug = chosen ? chosen.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') : 'country';
            filename = `mytravelrecap-states-${slug}.png`;
        } else if (cardId === 'digital_passport') {
            const sealImg = typeof root.CollectionShareCards.loadVerifiedSealImage === 'function'
                ? await root.CollectionShareCards.loadVerifiedSealImage()
                : null;
            const passportDataset = sealImg ? { ...dataset, verifiedSealImage: sealImg } : dataset;
            root.CollectionShareCards.drawDigitalPassportCard(ctx, W, H, passportDataset, theme);
            filename = 'mytravelrecap-digital-passport.png';
        } else {
            throw new Error('Unknown collection card type.');
        }

        return new Promise((resolve, reject) => {
            canvas.toBlob((blob) => {
                if (!blob) {
                    reject(new Error('Failed to render PNG image.'));
                    return;
                }
                resolve({ blob, filename });
            }, 'image/png');
        });
    }

    function refreshTheme() {
        const data = getActiveCountriesDataset(state.selectedYear ? 'year' : 'overall');
        if (data && data.countries && data.countries.length) {
            drawCountriesMapCanvas(data.countries);
            const activeCountry = getSelectedStateCountry(state.selectedYear ? 'year' : 'overall');
            if (activeCountry) {
                drawStatesMapCanvas(activeCountry);
            }
        }
        renderDigitalPassportUI();
        if (state.submittedEntry) {
            renderOptedInLeaderboardPassport(state.submittedEntry);
        }
        if (state.lightboxDataset) {
            renderLightboxImage(state.lightboxDataset);
        }
    }

    function wireDOMEvents() {
        const submitBtn = document.getElementById('lb-submit-score-btn');
        if (submitBtn) {
            submitBtn.addEventListener('click', () => handleSubmitLeaderboardScore());
        }

        const passportPreviewBtn = document.getElementById('passport-card-preview-btn');
        if (passportPreviewBtn) {
            passportPreviewBtn.addEventListener('click', () => {
                openPassportImageLightbox(buildPassportDataset(null));
            });
        }

        const optedPassportBtn = document.getElementById('lb-opted-passport-btn');
        if (optedPassportBtn) {
            optedPassportBtn.addEventListener('click', () => {
                if (state.submittedEntry) {
                    openPassportImageLightbox(buildPassportDataset(state.submittedEntry));
                }
            });
        }

        const lightboxEl = document.getElementById('passport-image-lightbox');
        if (lightboxEl) {
            lightboxEl.addEventListener('click', (e) => {
                if (e.target === lightboxEl) closePassportImageLightbox();
            });
        }
        const lightboxClose = document.getElementById('passport-lightbox-close');
        if (lightboxClose) {
            lightboxClose.addEventListener('click', () => closePassportImageLightbox());
        }
        const lightboxDl = document.getElementById('passport-lightbox-download');
        if (lightboxDl) {
            lightboxDl.addEventListener('click', () => downloadLightboxPassportPng());
        }
        window.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && state.lightboxDataset) {
                closePassportImageLightbox();
            }
        });

        const bindAuthListener = () => {
            if (!root.TravelAuth) return false;
            root.TravelAuth.onAuthChange(() => {
                fetchExistingLeaderboardEntryIfSignedIn();
                renderDigitalPassportUI();
                renderLeaderboardScoreCardUI();
            });
            return true;
        };
        if (!bindAuthListener()) {
            window.addEventListener('load', () => bindAuthListener(), { once: true });
        }

        let resizeTimer = null;
        window.addEventListener('resize', () => {
            clearTimeout(resizeTimer);
            resizeTimer = setTimeout(() => refreshTheme(), 180);
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', wireDOMEvents);
    } else {
        wireDOMEvents();
    }

    root.RecapCollections = {
        update: updateRecapCollections,
        refreshTheme,
        setUserUploadedData: (flag) => {
            state.isUserUploadedData = Boolean(flag);
            renderLeaderboardScoreCardUI();
        },
        getCountriesForMode: (mode) => getActiveCountriesDataset(mode).countries || [],
        getSelectedStateCountryKey: () => state.selectedStateCountryKey,
        setSelectedStateCountryKey: (key) => {
            state.selectedStateCountryKey = key;
            renderStatesCardUI(false);
        },
        renderCollectionShareBlob
    };
})(typeof globalThis !== 'undefined' ? globalThis : window);
