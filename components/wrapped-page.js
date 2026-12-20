/**
 * Interactive controller for /wrapped — animated 9:16 Travel Wrapped story player.
 * Reuses the website's exact top year nav bar and bottom unified theme + action dock.
 * Fetches the signed-in user's own stats from /api/leaderboard/me, drives the unified
 * 1080x1920 Canvas renderer, and renders the full animated video from the nav's
 * Download and Share buttons.
 */
(function () {
    'use strict';

    const R = window.WrappedRenderer;
    if (!R) return;

    const SLIDE_DURATION_MS = 4600;
    const TRANSITION_DURATION_MS = 520;

    const reducedMotionQuery = window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : { matches: false };

    let authReady = false;
    let currentUser = null;
    let selectedYear = parseInitialYear();
    let availableYears = [];
    let storyModel = null;
    let loadSeq = 0;

    let mapThemeId = loadSavedMapThemeId();

    let activeSlide = 0;
    let slideElapsedMs = 0;
    let isPlaying = true;
    let isTransitioning = false;
    let transFromIdx = 0;
    let transToIdx = 0;
    let transElapsedMs = 0;
    let lastFrameTs = 0;
    let rafId = null;

    let isExporting = false;
    let cancelExportFlag = false;
    let toastTimer = null;
    let touchStartX = null;
    let touchStartY = null;
    let segFills = [];

    function parseInitialYear() {
        try {
            const p = new URLSearchParams(window.location.search);
            const raw = String(p.get('year') || '').trim();
            if (/^\d{4}$/.test(raw)) {
                const n = Number.parseInt(raw, 10);
                if (n >= 1995 && n <= 2100) return String(n);
            }
        } catch (_) { /* ignore */ }
        return 'all';
    }

    function syncYearInUrl(yearVal) {
        try {
            const url = new URL(window.location.href);
            if (yearVal && yearVal !== 'all') {
                url.searchParams.set('year', String(yearVal));
            } else {
                url.searchParams.delete('year');
            }
            window.history.replaceState({}, '', url.pathname + url.search);
        } catch (_) { /* ignore */ }
    }

    function loadSavedMapThemeId() {
        try {
            const v = localStorage.getItem('mapPosterTheme');
            if (v && window.MapPosterEngine && window.MapPosterEngine.MAP_POSTER_THEMES[v]) {
                return v;
            }
        } catch (_) { /* ignore */ }
        return 'midnight_blue';
    }

    function getActiveMapTheme() {
        if (window.MapPosterEngine && typeof window.MapPosterEngine.getMapPosterTheme === 'function') {
            return window.MapPosterEngine.getMapPosterTheme(mapThemeId);
        }
        return null;
    }

    function getStyleConfig() {
        const theme = getActiveMapTheme();
        return {
            mode: theme && theme.id === 'pop_art' ? 'pop_art' : 'map_theme',
            mapTheme: theme,
            reducedMotion: Boolean(reducedMotionQuery && reducedMotionQuery.matches)
        };
    }

    function hexToRgba(hex, alpha) {
        if (window.MapPosterEngine && typeof window.MapPosterEngine.toRgba === 'function') {
            return window.MapPosterEngine.toRgba(hex, alpha);
        }
        return `rgba(56, 189, 248, ${alpha})`;
    }

    function getAccessibleContrastColor(hex) {
        const clean = String(hex || '#0A1628').replace(/^#/, '');
        if (!/^[0-9a-fA-F]{6}$/.test(clean)) return '#f8fafc';
        const r = parseInt(clean.slice(0, 2), 16) / 255;
        const g = parseInt(clean.slice(2, 4), 16) / 255;
        const b = parseInt(clean.slice(4, 6), 16) / 255;
        const lin = (c) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
        const lum = 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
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

    function setViewState(stateName) {
        const map = {
            loading: 'wrapped-state-loading',
            signed_out: 'wrapped-state-signed-out',
            no_entry: 'wrapped-state-no-entry',
            error: 'wrapped-state-error',
            ready: 'wrapped-state-ready'
        };
        Object.entries(map).forEach(([key, id]) => {
            const el = document.getElementById(id);
            if (el) el.classList.toggle('hidden', key !== stateName);
        });
        const exportDisabled = stateName !== 'ready' || !R.canExportVideo();
        ['taskbar-download', 'taskbar-share'].forEach((id) => {
            const btn = document.getElementById(id);
            if (btn) btn.disabled = exportDisabled;
        });
        if (stateName !== 'ready') {
            stopLoop();
        }
    }

    function showToast(msg) {
        const el = document.getElementById('wrapped-toast');
        if (!el) return;
        el.textContent = msg;
        el.classList.add('is-visible');
        if (toastTimer) clearTimeout(toastTimer);
        toastTimer = setTimeout(() => {
            el.classList.remove('is-visible');
        }, 2800);
    }

    function setActiveTheme(themeId, skipSave = false) {
        if (!window.MapPosterEngine) return;
        const theme = window.MapPosterEngine.getMapPosterTheme(themeId);
        mapThemeId = theme.id;
        if (!skipSave) {
            try { localStorage.setItem('mapPosterTheme', mapThemeId); } catch (_) { /* ignore */ }
        }
        applyMapPosterThemeCssVars(theme);

        const shell = document.getElementById('wrapped-shell');
        if (shell) shell.setAttribute('data-theme', theme.id);

        document.querySelectorAll('.bottom-theme-swatch-btn').forEach((btn) => {
            const isActive = btn.dataset.themeId === theme.id;
            btn.classList.toggle('is-active', isActive);
            btn.setAttribute('aria-checked', String(isActive));
            if (isActive && typeof btn.scrollIntoView === 'function') {
                btn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
            }
        });

        if (storyModel) renderCurrentFrame();
    }

    function renderBottomThemeStrip() {
        const container = document.getElementById('bottom-theme-strip');
        if (!container || !window.MapPosterEngine) return;

        container.innerHTML = '';
        window.MapPosterEngine.MAP_POSTER_THEME_LIST.forEach((theme) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'bottom-theme-swatch-btn';
            if (theme.id === mapThemeId) btn.classList.add('is-active');
            btn.dataset.themeId = theme.id;
            btn.setAttribute('role', 'radio');
            btn.setAttribute('aria-checked', String(theme.id === mapThemeId));
            btn.setAttribute('aria-label', `${theme.name} theme`);
            btn.setAttribute('title', `${theme.name} — ${theme.description}`);

            const dot = document.createElement('span');
            dot.className = 'bottom-theme-swatch-dot';
            dot.style.background = `linear-gradient(135deg, ${theme.bg} 52%, ${theme.road_motorway || theme.text} 52%)`;
            btn.appendChild(dot);

            btn.addEventListener('click', () => setActiveTheme(theme.id, false));
            container.appendChild(btn);
        });

        setActiveTheme(mapThemeId, true);
    }

    function renderProgressSegments() {
        const row = document.getElementById('wrapped-progress-row');
        if (!row) return;
        row.innerHTML = '';
        segFills = [];
        for (let i = 0; i < R.SLIDE_COUNT; i++) {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'wrapped-seg-btn';
            btn.setAttribute('role', 'tab');
            btn.setAttribute('aria-label', `Slide ${i + 1}: ${R.SLIDE_META[i].label}`);
            const track = document.createElement('div');
            track.className = 'wrapped-seg-track';
            const fill = document.createElement('div');
            fill.className = 'wrapped-seg-fill';
            track.appendChild(fill);
            btn.appendChild(track);
            btn.addEventListener('click', () => jumpToSlide(i, true));
            row.appendChild(btn);
            segFills.push(fill);
        }
    }

    function renderYearTabs() {
        const wrap = document.getElementById('wrapped-year-tabs');
        if (!wrap) return;
        const years = ['all', ...availableYears.map(String)];
        wrap.innerHTML = '';
        years.forEach((y) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.role = 'tab';
            btn.dataset.year = y;
            const active = selectedYear === y;
            btn.className = active ? 'timeline-year-btn active' : 'timeline-year-btn';
            btn.setAttribute('aria-selected', String(active));
            btn.textContent = y === 'all' ? 'All-Time' : y;
            btn.addEventListener('click', () => {
                if (selectedYear === y || isExporting) return;
                selectedYear = y;
                syncYearInUrl(y);
                loadStoryData();
            });
            wrap.appendChild(btn);
        });
    }

    function updateUiMeta() {
        const playIcon = document.getElementById('wrapped-play-icon');
        const playBtn = document.getElementById('wrapped-play-toggle');
        if (playIcon) playIcon.textContent = isPlaying ? 'pause' : 'play_arrow';
        if (playBtn) playBtn.setAttribute('aria-label', isPlaying ? 'Pause story' : 'Play story');

        segFills.forEach((fill, idx) => {
            let scale = 0;
            if (idx < activeSlide) scale = 1;
            else if (idx === activeSlide) scale = Math.min(1, slideElapsedMs / SLIDE_DURATION_MS);
            fill.style.transform = `scaleX(${scale.toFixed(4)})`;
        });
    }

    function renderCurrentFrame() {
        const canvas = document.getElementById('wrapped-canvas');
        if (!canvas || !storyModel) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const cfg = getStyleConfig();
        const animDuration = cfg.reducedMotion ? 1 : 2200;
        if (isTransitioning) {
            const tp = Math.min(1, transElapsedMs / TRANSITION_DURATION_MS);
            const toT = cfg.reducedMotion ? 1 : Math.min(1, transElapsedMs / animDuration);
            R.drawTransition(ctx, canvas.width, canvas.height, transFromIdx, transToIdx, tp, storyModel, cfg, toT);
        } else {
            const localT = cfg.reducedMotion ? 1 : Math.min(1, slideElapsedMs / animDuration);
            R.drawSlideAtProgress(ctx, canvas.width, canvas.height, activeSlide, localT, storyModel, cfg);
        }
        updateUiMeta();
    }

    function jumpToSlide(targetIdx, withTransition = true) {
        if (!storyModel) return;
        const clamped = Math.max(0, Math.min(R.SLIDE_COUNT - 1, targetIdx));
        if (clamped === activeSlide && !isTransitioning) {
            slideElapsedMs = 0;
            renderCurrentFrame();
            return;
        }
        if (withTransition) {
            transFromIdx = activeSlide;
            transToIdx = clamped;
            transElapsedMs = 0;
            isTransitioning = true;
            activeSlide = clamped;
            slideElapsedMs = 0;
        } else {
            isTransitioning = false;
            activeSlide = clamped;
            slideElapsedMs = 0;
        }
        renderCurrentFrame();
        ensureLoop();
    }

    function nextSlide() {
        if (activeSlide < R.SLIDE_COUNT - 1) {
            jumpToSlide(activeSlide + 1, true);
        } else {
            isPlaying = false;
            slideElapsedMs = SLIDE_DURATION_MS;
            renderCurrentFrame();
        }
    }

    function prevSlide() {
        if (slideElapsedMs > 1200 && activeSlide > 0 && !isTransitioning) {
            slideElapsedMs = 0;
            renderCurrentFrame();
            return;
        }
        if (activeSlide > 0) {
            jumpToSlide(activeSlide - 1, true);
        } else {
            slideElapsedMs = 0;
            renderCurrentFrame();
        }
    }

    function togglePlay() {
        if (activeSlide === R.SLIDE_COUNT - 1 && !isPlaying && slideElapsedMs >= SLIDE_DURATION_MS) {
            isPlaying = true;
            jumpToSlide(0, true);
            return;
        }
        isPlaying = !isPlaying;
        updateUiMeta();
        if (isPlaying) {
            lastFrameTs = performance.now();
            ensureLoop();
        }
    }

    function tick(ts) {
        rafId = null;
        if (!storyModel || isExporting) return;
        if (!lastFrameTs) lastFrameTs = ts;
        const dt = Math.min(80, Math.max(0, ts - lastFrameTs));
        lastFrameTs = ts;

        let needsMore = false;
        if (isTransitioning) {
            transElapsedMs += dt;
            if (transElapsedMs >= TRANSITION_DURATION_MS) {
                isTransitioning = false;
                // Continue seamlessly from where the iris wipe finished — no double replay
                slideElapsedMs = transElapsedMs;
            }
            needsMore = true;
        } else if (isPlaying) {
            slideElapsedMs += dt;
            if (slideElapsedMs >= SLIDE_DURATION_MS) {
                if (activeSlide < R.SLIDE_COUNT - 1) {
                    transFromIdx = activeSlide;
                    transToIdx = activeSlide + 1;
                    transElapsedMs = 0;
                    isTransitioning = true;
                    activeSlide += 1;
                    slideElapsedMs = 0;
                } else {
                    slideElapsedMs = SLIDE_DURATION_MS;
                    isPlaying = false;
                }
            }
            needsMore = true;
        } else if (slideElapsedMs < 2400 && !reducedMotionQuery.matches) {
            slideElapsedMs += dt;
            needsMore = true;
        }

        renderCurrentFrame();
        if (needsMore) {
            rafId = requestAnimationFrame(tick);
        }
    }

    function ensureLoop() {
        if (rafId !== null || isExporting || !storyModel) return;
        lastFrameTs = performance.now();
        rafId = requestAnimationFrame(tick);
    }

    function stopLoop() {
        if (rafId !== null) {
            cancelAnimationFrame(rafId);
            rafId = null;
        }
    }

    function triggerDownloadBlob(blob, filename) {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => {
            try { URL.revokeObjectURL(url); } catch (_) { /* ignore */ }
        }, 4000);
    }

    async function handleExportVideo(intent = 'share') {
        if (!storyModel || isExporting) return;
        if (!R.canExportVideo()) {
            showToast('Video export is not supported in this browser.');
            return;
        }

        isExporting = true;
        cancelExportFlag = false;
        const prevPlay = isPlaying;
        stopLoop();

        const overlay = document.getElementById('wrapped-recording-overlay');
        const statusEl = document.getElementById('wrapped-recording-status');
        const barEl = document.getElementById('wrapped-recording-bar');
        if (overlay) overlay.classList.remove('hidden');
        if (statusEl) statusEl.textContent = `Recording slide 1 of ${R.SLIDE_COUNT} · 0%`;
        if (barEl) barEl.style.width = '0%';

        try {
            const res = await R.exportStoryVideo(storyModel, getStyleConfig(), {
                isCancelled: () => cancelExportFlag,
                onProgress: ({ slide, totalSlides, percent }) => {
                    if (statusEl) statusEl.textContent = `Recording slide ${slide} of ${totalSlides} · ${percent}%`;
                    if (barEl) barEl.style.width = `${percent}%`;
                }
            });
            if (overlay) overlay.classList.add('hidden');

            if (res && res.cancelled) {
                showToast('Video export cancelled');
                return;
            }
            if (!res || !res.blob) return;

            if (intent === 'share') {
                const file = typeof File === 'function'
                    ? new File([res.blob], res.filename, { type: res.blob.type })
                    : null;
                if (file && navigator.share && (!navigator.canShare || navigator.canShare({ files: [file] }))) {
                    try {
                        await navigator.share({
                            title: `My Travel Wrapped${storyModel.isAllTime ? '' : ` ${storyModel.periodLabel}`}`,
                            files: [file]
                        });
                        showToast('Video shared');
                        return;
                    } catch (err) {
                        if (err && err.name === 'AbortError') return;
                    }
                }
            }

            triggerDownloadBlob(res.blob, res.filename);
            showToast(`Saved ${res.ext.toUpperCase()} video`);
        } catch (err) {
            if (overlay) overlay.classList.add('hidden');
            showToast(err && err.message ? err.message : 'Could not record video.');
        } finally {
            isExporting = false;
            cancelExportFlag = false;
            isPlaying = prevPlay;
            renderCurrentFrame();
            if (isPlaying) ensureLoop();
        }
    }

    async function loadStoryData() {
        if (!currentUser) {
            renderYearTabs();
            setViewState('signed_out');
            return;
        }
        const seq = ++loadSeq;
        setViewState('loading');

        try {
            const authFetch = window.TravelAuth && window.TravelAuth.authFetch;
            if (typeof authFetch !== 'function') {
                throw new Error('Authentication module unavailable.');
            }

            const meParams = new URLSearchParams({ sortBy: 'distance' });
            if (selectedYear !== 'all') meParams.set('year', selectedYear);

            const [meRes, metaRes] = await Promise.all([
                authFetch(`/api/leaderboard/me?${meParams.toString()}`, { cache: 'no-store' }),
                fetch('/api/leaderboard?limit=1', { cache: 'no-store' }).catch(() => null)
            ]);

            if (seq !== loadSeq) return;
            if (!meRes.ok) {
                const errJson = await meRes.json().catch(() => ({}));
                throw new Error(errJson.error || 'Could not load your saved travel stats.');
            }

            const meJson = await meRes.json();
            if (metaRes && metaRes.ok) {
                const metaJson = await metaRes.json().catch(() => ({}));
                if (Array.isArray(metaJson.availableYears)) {
                    availableYears = metaJson.availableYears;
                }
            }

            renderYearTabs();

            if (!meJson || !meJson.entry) {
                const kicker = document.getElementById('wrapped-no-entry-kicker');
                const title = document.getElementById('wrapped-no-entry-title');
                const copy = document.getElementById('wrapped-no-entry-copy');
                const allTimeBtn = document.getElementById('wrapped-no-entry-alltime-btn');
                if (selectedYear !== 'all') {
                    if (kicker) kicker.textContent = `No ${selectedYear} record saved`;
                    if (title) title.textContent = `Nothing saved for ${selectedYear}`;
                    if (copy) copy.textContent = `We didn't find saved ${selectedYear} stats on your account yet. Switch to All-Time Wrapped or upload your Timeline file.`;
                    if (allTimeBtn) allTimeBtn.classList.remove('hidden');
                } else {
                    if (kicker) kicker.textContent = 'No stats saved yet';
                    if (title) title.textContent = 'Upload your Timeline first';
                    if (copy) copy.textContent = 'Upload your Google Timeline file and save your stats to the Leaderboard to unlock your animated Wrapped story.';
                    if (allTimeBtn) allTimeBtn.classList.add('hidden');
                }
                setViewState('no_entry');
                return;
            }

            storyModel = R.buildStoryModel(meJson.entry, selectedYear);

            setViewState('ready');
            activeSlide = 0;
            slideElapsedMs = 0;
            isTransitioning = false;
            isPlaying = !reducedMotionQuery.matches;
            setActiveTheme(mapThemeId, true);

            R.loadWorldGeoJSON().then((geo) => {
                if (geo && storyModel && seq === loadSeq) renderCurrentFrame();
            }).catch(() => {});

            if (document.fonts && document.fonts.ready) {
                document.fonts.ready.then(() => {
                    if (storyModel && seq === loadSeq) renderCurrentFrame();
                }).catch(() => {});
            }

            renderCurrentFrame();
            ensureLoop();
        } catch (err) {
            if (seq !== loadSeq) return;
            const errText = document.getElementById('wrapped-error-text');
            if (errText) errText.textContent = err && err.message ? err.message : 'Something went wrong.';
            setViewState('error');
        }
    }

    function wireEvents() {
        document.getElementById('wrapped-signin-btn')?.addEventListener('click', async () => {
            try {
                if (window.TravelAuth && typeof window.TravelAuth.signInWithGoogle === 'function') {
                    await window.TravelAuth.signInWithGoogle();
                }
            } catch (_) {
                showToast('Sign-in was cancelled or failed.');
            }
        });

        document.getElementById('wrapped-retry-btn')?.addEventListener('click', () => loadStoryData());
        document.getElementById('wrapped-no-entry-alltime-btn')?.addEventListener('click', () => {
            selectedYear = 'all';
            syncYearInUrl('all');
            loadStoryData();
        });

        // Navigation
        document.getElementById('wrapped-tap-prev')?.addEventListener('click', prevSlide);
        document.getElementById('wrapped-tap-next')?.addEventListener('click', nextSlide);
        document.getElementById('wrapped-tap-center')?.addEventListener('click', togglePlay);
        document.getElementById('wrapped-desktop-prev')?.addEventListener('click', prevSlide);
        document.getElementById('wrapped-desktop-next')?.addEventListener('click', nextSlide);
        document.getElementById('wrapped-play-toggle')?.addEventListener('click', togglePlay);

        // Nav bar Download & Share video buttons
        document.getElementById('taskbar-download')?.addEventListener('click', () => handleExportVideo('download'));
        document.getElementById('taskbar-share')?.addEventListener('click', () => handleExportVideo('share'));
        document.getElementById('wrapped-recording-cancel')?.addEventListener('click', () => {
            cancelExportFlag = true;
        });

        if (!R.canExportVideo()) {
            ['taskbar-download', 'taskbar-share'].forEach((id) => {
                const btn = document.getElementById(id);
                if (btn) {
                    btn.disabled = true;
                    btn.title = 'Video export is not supported in this browser.';
                }
            });
        }

        // Touch swipe navigation on story stage
        const stage = document.getElementById('wrapped-stage');
        if (stage) {
            stage.addEventListener('touchstart', (ev) => {
                if (!ev.touches || !ev.touches.length) return;
                touchStartX = ev.touches[0].clientX;
                touchStartY = ev.touches[0].clientY;
            }, { passive: true });
            stage.addEventListener('touchend', (ev) => {
                if (touchStartX === null || !ev.changedTouches || !ev.changedTouches.length) return;
                const dx = ev.changedTouches[0].clientX - touchStartX;
                const dy = ev.changedTouches[0].clientY - touchStartY;
                touchStartX = null;
                touchStartY = null;
                if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) {
                    if (dx < 0) nextSlide();
                    else prevSlide();
                }
            }, { passive: true });
        }

        // Keyboard controls
        window.addEventListener('keydown', (ev) => {
            if (isExporting || !storyModel) return;
            if (ev.key === 'ArrowRight') {
                ev.preventDefault();
                nextSlide();
            } else if (ev.key === 'ArrowLeft') {
                ev.preventDefault();
                prevSlide();
            } else if (ev.key === ' ') {
                ev.preventDefault();
                togglePlay();
            } else if (ev.key === 'Escape') {
                window.location.href = '/leaderboard';
            }
        });

        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                stopLoop();
            } else if (storyModel && isPlaying && !isExporting) {
                ensureLoop();
            }
        });
    }

    function init() {
        renderProgressSegments();
        renderBottomThemeStrip();
        renderYearTabs();
        wireEvents();

        // Warm world GeoJSON immediately so the website's world map & globe are ready on first frame
        R.loadWorldGeoJSON().then((geo) => {
            if (geo && storyModel) renderCurrentFrame();
        }).catch(() => {});

        function attachAuth() {
            if (!window.TravelAuth || typeof window.TravelAuth.onAuthChange !== 'function') {
                setTimeout(attachAuth, 40);
                return;
            }
            window.TravelAuth.onAuthChange((user) => {
                const prevUid = currentUser ? currentUser.uid : null;
                const nextUid = user ? user.uid : null;
                currentUser = user || null;
                if (!authReady) {
                    authReady = true;
                    window.TravelAuth.ensureAuth().then(() => {
                        currentUser = window.TravelAuth.getUser();
                        loadStoryData();
                    }).catch(() => {
                        setViewState('signed_out');
                    });
                    return;
                }
                if (prevUid !== nextUid) {
                    loadStoryData();
                }
            });
        }
        attachAuth();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
