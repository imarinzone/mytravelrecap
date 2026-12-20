/**
 * MapToPoster Theme Registry & Cartographic Poster Renderer
 * Faithful port of the 17 themes, equirectangular street-map projection,
 * road hierarchy weights, 20% top/bottom gradient fades, and letter-spaced
 * poster typography from github.com/imarinzone/MapToPoster-node / MapToPoster-go.
 */
(function (root) {
    const MAP_POSTER_THEMES = {
        terracotta: {
            id: 'terracotta',
            name: 'Terracotta',
            description: 'Mediterranean clay and warm architectural ochre',
            isDark: false,
            bg: '#F5EDE4',
            text: '#8B4513',
            gradient_color: '#F5EDE4',
            water: '#A8C4C4',
            parks: '#E8E0D0',
            road_motorway: '#A0522D',
            road_primary: '#B8653A',
            road_secondary: '#C9846A',
            road_tertiary: '#D9A08A',
            road_residential: '#E5C4B0',
            road_default: '#D9A08A'
        },
        midnight_blue: {
            id: 'midnight_blue',
            name: 'Midnight Blue',
            description: 'Deep nocturnal navy with burnished gold arteries',
            isDark: true,
            bg: '#0A1628',
            text: '#D4AF37',
            gradient_color: '#0A1628',
            water: '#061020',
            parks: '#0F2235',
            road_motorway: '#D4AF37',
            road_primary: '#C9A227',
            road_secondary: '#A8893A',
            road_tertiary: '#8B7355',
            road_residential: '#6B5B4F',
            road_default: '#8B7355'
        },
        pop_art: {
            id: 'pop_art',
            name: 'Pop-Art',
            description: 'Electric violet, hot pink, and acid lime screenprint energy',
            isDark: true,
            bg: '#28116D',
            text: '#E8FC3A',
            gradient_color: '#28116D',
            water: '#1630FF',
            parks: '#09C8A6',
            road_motorway: '#FF4FA3',
            road_primary: '#E8FC3A',
            road_secondary: '#6DC4FF',
            road_tertiary: '#FF5A22',
            road_residential: '#75F0C5',
            road_default: '#FF5EB8'
        },
        blueprint: {
            id: 'blueprint',
            name: 'Blueprint',
            description: 'Architectural cyanotype drafting blue with crisp white linework',
            isDark: true,
            bg: '#1A3A5C',
            text: '#E8F4FF',
            gradient_color: '#1A3A5C',
            water: '#0F2840',
            parks: '#1E4570',
            road_motorway: '#E8F4FF',
            road_primary: '#C5DCF0',
            road_secondary: '#9FC5E8',
            road_tertiary: '#7BAED4',
            road_residential: '#5A96C0',
            road_default: '#7BAED4'
        },
        japanese_ink: {
            id: 'japanese_ink',
            name: 'Japanese Ink',
            description: 'Sumi-e rice paper with vermilion expressways and charcoal streets',
            isDark: false,
            bg: '#FAF8F5',
            text: '#2C2C2C',
            gradient_color: '#FAF8F5',
            water: '#E8E4E0',
            parks: '#F0EDE8',
            road_motorway: '#8B2500',
            road_primary: '#4A4A4A',
            road_secondary: '#6A6A6A',
            road_tertiary: '#909090',
            road_residential: '#B8B8B8',
            road_default: '#909090'
        },
        noir: {
            id: 'noir',
            name: 'Noir',
            description: 'Stark gallery black and crisp monochrome white',
            isDark: true,
            bg: '#000000',
            text: '#FFFFFF',
            gradient_color: '#000000',
            water: '#161616',
            parks: '#111111',
            road_motorway: '#FFFFFF',
            road_primary: '#E0E0E0',
            road_secondary: '#B0B0B0',
            road_tertiary: '#808080',
            road_residential: '#505050',
            road_default: '#808080'
        },
        emerald: {
            id: 'emerald',
            name: 'Emerald City',
            description: 'Deep botanical emerald with luminous mint thoroughfares',
            isDark: true,
            bg: '#062C22',
            text: '#E3F9F1',
            gradient_color: '#062C22',
            water: '#0D4536',
            parks: '#0F523E',
            road_motorway: '#4ADEB0',
            road_primary: '#2DB88F',
            road_secondary: '#249673',
            road_tertiary: '#1B7559',
            road_residential: '#155C46',
            road_default: '#155C46'
        },
        ocean: {
            id: 'ocean',
            name: 'Ocean',
            description: 'Coastal aqua waters and deep marine teal roads',
            isDark: false,
            bg: '#F0F8FA',
            text: '#1A5F7A',
            gradient_color: '#F0F8FA',
            water: '#B8D8E8',
            parks: '#D8EAE8',
            road_motorway: '#1A5F7A',
            road_primary: '#2A7A9A',
            road_secondary: '#4A9AB8',
            road_tertiary: '#70B8D0',
            road_residential: '#A0D0E0',
            road_default: '#4A9AB8'
        },
        forest: {
            id: 'forest',
            name: 'Forest',
            description: 'Nordic pine ink over misty sage parchment',
            isDark: false,
            bg: '#F0F4F0',
            text: '#2D4A3E',
            gradient_color: '#F0F4F0',
            water: '#B8D4D4',
            parks: '#D4E8D4',
            road_motorway: '#2D4A3E',
            road_primary: '#3D6B55',
            road_secondary: '#5A8A70',
            road_tertiary: '#7AAA90',
            road_residential: '#A0C8B0',
            road_default: '#7AAA90'
        },
        autumn: {
            id: 'autumn',
            name: 'Autumn',
            description: 'Burnt sienna highways and golden amber foliage tones',
            isDark: false,
            bg: '#FBF7F0',
            text: '#8B4513',
            gradient_color: '#FBF7F0',
            water: '#D8CFC0',
            parks: '#E8E0D0',
            road_motorway: '#8B2500',
            road_primary: '#B8450A',
            road_secondary: '#CC7A30',
            road_tertiary: '#D9A050',
            road_residential: '#E8C888',
            road_default: '#CC7A30'
        },
        sunset: {
            id: 'sunset',
            name: 'Sunset',
            description: 'Warm blush horizon with terracotta coral corridors',
            isDark: false,
            bg: '#FDF5F0',
            text: '#C45C3E',
            gradient_color: '#FDF5F0',
            water: '#F0D8D0',
            parks: '#F8E8E0',
            road_motorway: '#C45C3E',
            road_primary: '#D87A5A',
            road_secondary: '#E8A088',
            road_tertiary: '#F0B8A8',
            road_residential: '#F5D0C8',
            road_default: '#E8A088'
        },
        copper_patina: {
            id: 'copper_patina',
            name: 'Copper Patina',
            description: 'Oxidized verdigris teal accented with burnished copper',
            isDark: false,
            bg: '#E8F0F0',
            text: '#2A5A5A',
            gradient_color: '#E8F0F0',
            water: '#C0D8D8',
            parks: '#D8E8E0',
            road_motorway: '#B87333',
            road_primary: '#5A8A8A',
            road_secondary: '#6B9E9E',
            road_tertiary: '#88B4B4',
            road_residential: '#A8CCCC',
            road_default: '#88B4B4'
        },
        warm_beige: {
            id: 'warm_beige',
            name: 'Warm Beige',
            description: 'Earthy sepia neutrals with vintage atlas patina',
            isDark: false,
            bg: '#F5F0E8',
            text: '#6B5B4F',
            gradient_color: '#F5F0E8',
            water: '#DDD5C8',
            parks: '#E8E4D8',
            road_motorway: '#8B7355',
            road_primary: '#A08B70',
            road_secondary: '#B5A48E',
            road_tertiary: '#C9BBAA',
            road_residential: '#D9CFC2',
            road_default: '#C9BBAA'
        },
        monochrome_blue: {
            id: 'monochrome_blue',
            name: 'Monochrome Blue',
            description: 'Clean maritime slate blues on crisp ice paper',
            isDark: false,
            bg: '#F5F8FA',
            text: '#1A3A5C',
            gradient_color: '#F5F8FA',
            water: '#D0E0F0',
            parks: '#E0EAF2',
            road_motorway: '#1A3A5C',
            road_primary: '#2A5580',
            road_secondary: '#4A7AA8',
            road_tertiary: '#7AA0C8',
            road_residential: '#A8C4E0',
            road_default: '#4A7AA8'
        },
        pastel_dream: {
            id: 'pastel_dream',
            name: 'Pastel Dream',
            description: 'Soft mineral lavender and powdery morning mist',
            isDark: false,
            bg: '#FAF7F2',
            text: '#5D5A6D',
            gradient_color: '#FAF7F2',
            water: '#D4E4ED',
            parks: '#E8EDE4',
            road_motorway: '#7B8794',
            road_primary: '#9BA4B0',
            road_secondary: '#B5AEBB',
            road_tertiary: '#C9C0C9',
            road_residential: '#D8D2D8',
            road_default: '#C9C0C9'
        },
        gradient_roads: {
            id: 'gradient_roads',
            name: 'Gradient Roads',
            description: 'Pure architectural white with graduated ink hierarchy',
            isDark: false,
            bg: '#FFFFFF',
            text: '#000000',
            gradient_color: '#FFFFFF',
            water: '#D5D5D5',
            parks: '#EFEFEF',
            road_motorway: '#050505',
            road_primary: '#151515',
            road_secondary: '#2A2A2A',
            road_tertiary: '#404040',
            road_residential: '#555555',
            road_default: '#404040'
        },
        contrast_zones: {
            id: 'contrast_zones',
            name: 'Contrast Zones',
            description: 'High-contrast modernist monochrome cartography',
            isDark: false,
            bg: '#FFFFFF',
            text: '#000000',
            gradient_color: '#FFFFFF',
            water: '#B0B0B0',
            parks: '#ECECEC',
            road_motorway: '#000000',
            road_primary: '#0F0F0F',
            road_secondary: '#252525',
            road_tertiary: '#404040',
            road_residential: '#5A5A5A',
            road_default: '#404040'
        },
        neon_cyberpunk: {
            id: 'neon_cyberpunk',
            name: 'Neon Cyberpunk',
            description: 'Midnight violet with electric magenta and cyan grids',
            isDark: true,
            bg: '#0D0D1A',
            text: '#00FFFF',
            gradient_color: '#0D0D1A',
            water: '#0A0A15',
            parks: '#151525',
            road_motorway: '#FF00FF',
            road_primary: '#00FFFF',
            road_secondary: '#00C8C8',
            road_tertiary: '#0098A0',
            road_residential: '#006870',
            road_default: '#0098A0'
        }
    };

    const MAP_POSTER_THEME_LIST = Object.values(MAP_POSTER_THEMES);
    const DEFAULT_MAP_POSTER_THEME = 'midnight_blue';

    const MAP_POSTER_FRAMES = {
        instagram_post: { id: 'instagram_post', label: '4:5 Print', width: 1080, height: 1350 },
        story_9_16: { id: 'story_9_16', label: '9:16 Story', width: 1080, height: 1920 },
        a4_portrait: { id: 'a4_portrait', label: 'A4 Poster', width: 1240, height: 1754 },
        landscape_atlas: { id: 'landscape_atlas', label: '16:10 Atlas', width: 1600, height: 1000 }
    };

    function getMapPosterTheme(themeId) {
        return MAP_POSTER_THEMES[themeId] || MAP_POSTER_THEMES[DEFAULT_MAP_POSTER_THEME];
    }

    function toRgba(hex, alpha) {
        const a = Math.max(0, Math.min(1, Number.isFinite(alpha) ? alpha : 1));
        if (typeof hex !== 'string') return `rgba(212, 175, 55, ${a})`;
        let clean = hex.trim().replace(/^#/, '');
        if (clean.length === 3) {
            clean = clean.split('').map((c) => c + c).join('');
        }
        if (!/^[0-9a-fA-F]{6}$/.test(clean)) return `rgba(212, 175, 55, ${a})`;
        const r = parseInt(clean.slice(0, 2), 16);
        const g = parseInt(clean.slice(2, 4), 16);
        const b = parseInt(clean.slice(4, 6), 16);
        return `rgba(${r}, ${g}, ${b}, ${a})`;
    }

    /** Exact MapToPoster SpaceCity helper: letter-spaced uppercase for Latin scripts */
    function spacePosterTitle(name) {
        if (!name || typeof name !== 'string') return '';
        const trimmed = name.trim();
        let latin = 0;
        let letters = 0;
        for (const ch of trimmed) {
            if (/[A-Za-z]/.test(ch)) {
                latin++;
                letters++;
            } else if (/\p{L}/u.test(ch)) {
                letters++;
            }
        }
        if (letters > 0 && latin / letters <= 0.8) return trimmed;
        return Array.from(trimmed.toUpperCase()).join('  ');
    }

    /** Exact MapToPoster FormatCoordinates helper */
    function formatPosterCoordinates(lat, lon) {
        const ns = lat < 0 ? 'S' : 'N';
        const ew = lon < 0 ? 'W' : 'E';
        return `${Math.abs(lat).toFixed(4)}° ${ns} / ${Math.abs(lon).toFixed(4)}° ${ew}`;
    }

    /** Exact MapToPoster AdjustedFontSize helper */
    function adjustedTitleFontSize(baseSize, charCount) {
        if (charCount <= 10) return baseSize;
        if (charCount <= 16) return baseSize * 0.84;
        if (charCount <= 22) return baseSize * 0.68;
        return baseSize * 0.56;
    }

    /** Exact MapToPoster road hierarchy styling */
    function getRoadStyle(theme, hwType, scale) {
        switch (hwType) {
            case 'motorway':
            case 'motorway_link':
                return { color: theme.road_motorway, width: 2.5 * scale };
            case 'trunk':
            case 'trunk_link':
            case 'primary':
            case 'primary_link':
                return { color: theme.road_primary, width: 2.0 * scale };
            case 'secondary':
            case 'secondary_link':
                return { color: theme.road_secondary, width: 1.5 * scale };
            case 'tertiary':
            case 'tertiary_link':
                return { color: theme.road_tertiary, width: 1.0 * scale };
            case 'residential':
            case 'living_street':
            case 'unclassified':
                return { color: theme.road_residential, width: 0.65 * scale };
            default:
                return { color: theme.road_default, width: 0.65 * scale };
        }
    }

    /** MapToPoster 20% top & bottom vertical gradient fade */
    function drawPosterFadeGradients(ctx, gradientHex, w, h, topRatio = 0.2, bottomRatio = 0.24) {
        const topH = Math.round(h * topRatio);
        const topGrad = ctx.createLinearGradient(0, 0, 0, topH);
        topGrad.addColorStop(0, toRgba(gradientHex, 1));
        topGrad.addColorStop(0.55, toRgba(gradientHex, 0.72));
        topGrad.addColorStop(1, toRgba(gradientHex, 0));
        ctx.fillStyle = topGrad;
        ctx.fillRect(0, 0, w, topH);

        const bottomH = Math.round(h * bottomRatio);
        const botGrad = ctx.createLinearGradient(0, h - bottomH, 0, h);
        botGrad.addColorStop(0, toRgba(gradientHex, 0));
        botGrad.addColorStop(0.42, toRgba(gradientHex, 0.78));
        botGrad.addColorStop(0.85, toRgba(gradientHex, 0.98));
        botGrad.addColorStop(1, toRgba(gradientHex, 1));
        ctx.fillStyle = botGrad;
        ctx.fillRect(0, h - bottomH, w, bottomH);
    }

    /** MapToPoster centered museum typography footer (title, thin divider, subtitle, coordinates) */
    function drawPosterTypographyFooter(ctx, theme, w, h, { title, subtitle, coords, kicker }) {
        const scale = w / 1080;
        const cx = w / 2;

        ctx.save();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        if (kicker) {
            ctx.fillStyle = toRgba(theme.text, 0.72);
            ctx.font = `600 ${Math.round(22 * scale)}px 'JetBrains Mono', monospace`;
            ctx.fillText(kicker.toUpperCase(), cx, h * 0.068);
        }

        const spacedTitle = spacePosterTitle(title || 'WORLD ATLAS');
        const baseSize = 54 * scale;
        const titleSize = Math.round(adjustedTitleFontSize(baseSize, (title || '').length));
        ctx.fillStyle = theme.text;
        ctx.font = `800 ${titleSize}px 'Bricolage Grotesque', sans-serif`;

        // Fit width safely on narrow posters
        const maxTitleW = w * 0.86;
        let finalSize = titleSize;
        while (finalSize > 20 * scale && ctx.measureText(spacedTitle).width > maxTitleW) {
            finalSize = Math.round(finalSize * 0.9);
            ctx.font = `800 ${finalSize}px 'Bricolage Grotesque', sans-serif`;
        }
        ctx.fillText(spacedTitle, cx, h * 0.825);

        // Signature MapToPoster centered hairline rule (20% width)
        const halfLine = w * 0.14;
        const lineY = h * 0.862;
        ctx.strokeStyle = toRgba(theme.text, 0.72);
        ctx.lineWidth = Math.max(1.2, 1.5 * scale);
        ctx.beginPath();
        ctx.moveTo(cx - halfLine, lineY);
        ctx.lineTo(cx + halfLine, lineY);
        ctx.stroke();

        // Subtitle (country or recap stats)
        ctx.fillStyle = theme.text;
        ctx.font = `600 ${Math.round(25 * scale)}px 'DM Sans', sans-serif`;
        ctx.fillText((subtitle || '').toUpperCase(), cx, h * 0.892);

        // Coordinates / telemetry footer
        if (coords) {
            ctx.fillStyle = toRgba(theme.text, 0.72);
            ctx.font = `500 ${Math.round(20 * scale)}px 'JetBrains Mono', monospace`;
            ctx.fillText(coords, cx, h * 0.932);
        }

        ctx.restore();
    }

    /** Helper: Normalize country name for fuzzy matching between timeline & world.geojson */
    function normalizeCountryName(name) {
        if (!name || typeof name !== 'string') return '';
        const lower = name.trim().toLowerCase();
        const aliases = {
            'usa': 'united states',
            'united states of america': 'united states',
            'uk': 'united kingdom',
            'england': 'united kingdom',
            'great britain': 'united kingdom',
            'czech republic': 'czechia',
            'south korea': 'korea, republic of',
            'russia': 'russian federation'
        };
        return aliases[lower] || lower;
    }

    /** Equirectangular / Natural-feel world projection helper for Canvas */
    function projectWorldLonLat(lon, lat, bounds) {
        const { x, y, width, height } = bounds;
        const clampedLat = Math.max(-62, Math.min(82, lat));
        const nx = (lon + 180) / 360;
        // Robinson-like gentle vertical stretch for balanced poster proportions
        const ny = (82 - clampedLat) / (82 + 62);
        return [x + nx * width, y + ny * height];
    }

    /** Draw a GeoJSON Polygon or MultiPolygon ring array on Canvas */
    function traceGeoGeometry(ctx, geometry, projectFn) {
        if (!geometry || !geometry.coordinates) return;
        const drawRings = (rings) => {
            rings.forEach((ring) => {
                if (!Array.isArray(ring) || ring.length < 3) return;
                for (let i = 0; i < ring.length; i++) {
                    const pt = ring[i];
                    const [px, py] = projectFn(pt[0], pt[1]);
                    if (i === 0) ctx.moveTo(px, py);
                    else ctx.lineTo(px, py);
                }
                ctx.closePath();
            });
        };
        if (geometry.type === 'Polygon') {
            drawRings(geometry.coordinates);
        } else if (geometry.type === 'MultiPolygon') {
            geometry.coordinates.forEach((poly) => drawRings(poly));
        }
    }

    /**
     * Render a MapToPoster-themed WORLD MAP onto a Canvas (used for both the
     * live interactive World Map canvas and downloadable World Map Posters).
     */
    function renderWorldMapPoster(canvas, options) {
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const w = canvas.width;
        const h = canvas.height;
        const theme = getMapPosterTheme(options.themeId);
        const geojson = options.worldGeoJSON || null;
        const visitedSet = new Set(
            (options.visitedCountries || []).map((c) => normalizeCountryName(c))
        );
        const locations = Array.isArray(options.locations) ? options.locations : [];
        const showRoutes = options.showRoutes !== false;
        const showGraticule = options.showGraticule === true;
        const isPosterLayout = options.isPosterLayout !== false;
        const scale = w / 1080;

        // 1. Ocean / Background
        ctx.save();
        ctx.fillStyle = theme.water || theme.bg;
        ctx.fillRect(0, 0, w, h);

        // Compute map bounding box
        const isPortrait = h > w * 1.05;
        let mapBounds;
        if (isPosterLayout) {
            if (isPortrait) {
                const mapW = w * 1.48;
                const mapH = mapW * 0.49;
                mapBounds = {
                    x: (w - mapW) / 2,
                    y: h * 0.44 - mapH / 2,
                    width: mapW,
                    height: mapH
                };
                // Fit visited points nicely if concentrated
                if (locations.length > 0) {
                    let avgLon = 0;
                    locations.forEach((l) => { avgLon += l.lng; });
                    avgLon /= locations.length;
                    const shift = -(avgLon / 360) * mapW * 0.42;
                    mapBounds.x = Math.min(w * 0.04, Math.max(w - mapW - w * 0.04, mapBounds.x + shift));
                }
            } else {
                const padX = w * 0.045;
                const mapW = w - padX * 2;
                const mapH = Math.min(h * 0.66, mapW * 0.5);
                mapBounds = {
                    x: padX,
                    y: h * 0.42 - mapH / 2,
                    width: mapW,
                    height: mapH
                };
            }
        } else {
            const padX = w * 0.03;
            const padY = h * 0.06;
            const availW = w - padX * 2;
            const availH = h - padY * 2;
            const targetRatio = 2.04;
            let mapW = availW;
            let mapH = mapW / targetRatio;
            if (mapH > availH) {
                mapH = availH;
                mapW = mapH * targetRatio;
            }
            mapBounds = {
                x: (w - mapW) / 2,
                y: (h - mapH) / 2,
                width: mapW,
                height: mapH
            };
        }

        const projectFn = (lon, lat) => projectWorldLonLat(lon, lat, mapBounds);

        // 2. Subtle cartographic graticule lines
        if (showGraticule) {
            ctx.save();
            ctx.strokeStyle = toRgba(theme.road_residential || theme.text, theme.isDark ? 0.16 : 0.24);
            ctx.lineWidth = Math.max(0.7, 0.9 * scale);
            for (let lon = -180; lon <= 180; lon += 30) {
                const [x1, y1] = projectFn(lon, 82);
                const [x2, y2] = projectFn(lon, -62);
                ctx.beginPath();
                ctx.moveTo(x1, y1);
                ctx.lineTo(x2, y2);
                ctx.stroke();
            }
            for (let lat = -60; lat <= 75; lat += 15) {
                const [x1, y1] = projectFn(-180, lat);
                const [x2, y2] = projectFn(180, lat);
                ctx.beginPath();
                ctx.moveTo(x1, y1);
                ctx.lineTo(x2, y2);
                ctx.stroke();
            }
            // Equator slightly emphasized
            const [eqX1, eqY1] = projectFn(-180, 0);
            const [eqX2, eqY2] = projectFn(180, 0);
            ctx.strokeStyle = toRgba(theme.road_secondary || theme.text, theme.isDark ? 0.28 : 0.36);
            ctx.setLineDash([6 * scale, 6 * scale]);
            ctx.beginPath();
            ctx.moveTo(eqX1, eqY1);
            ctx.lineTo(eqX2, eqY2);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.restore();
        }

        // 3. World Continents & Visited Countries styled strictly with MapToPoster theme palette
        if (geojson && Array.isArray(geojson.features)) {
            const unvisitedFill = theme.bg;
            const visitedFill = theme.isDark
                ? toRgba(theme.road_secondary || theme.parks, 0.52)
                : toRgba(theme.road_secondary || theme.parks, 0.45);
            const unvisitedStroke = toRgba(theme.road_tertiary || theme.road_default, theme.isDark ? 0.45 : 0.65);
            const visitedStroke = theme.road_motorway;

            // Pass 1: Unvisited countries
            ctx.beginPath();
            geojson.features.forEach((feat) => {
                const props = feat.properties || {};
                const name = normalizeCountryName(props.name || props.ADMIN || props.NAME || '');
                if (name === 'antarctica') return;
                if (!visitedSet.has(name)) {
                    traceGeoGeometry(ctx, feat.geometry, projectFn);
                }
            });
            ctx.fillStyle = unvisitedFill;
            ctx.fill();
            ctx.strokeStyle = unvisitedStroke;
            ctx.lineWidth = Math.max(0.7, 0.9 * scale);
            ctx.stroke();

            // Pass 2: Visited countries highlighted in theme's road_motorway / road_secondary tokens
            ctx.beginPath();
            geojson.features.forEach((feat) => {
                const props = feat.properties || {};
                const name = normalizeCountryName(props.name || props.ADMIN || props.NAME || '');
                if (name === 'antarctica') return;
                if (visitedSet.has(name)) {
                    traceGeoGeometry(ctx, feat.geometry, projectFn);
                }
            });
            ctx.fillStyle = visitedFill;
            ctx.fill();
            ctx.strokeStyle = visitedStroke;
            ctx.lineWidth = Math.max(1.2, 1.8 * scale);
            ctx.stroke();
        }

        // 4. Great-circle journey arcs between chronological visited stops
        const sortedLocs = locations
            .filter((l) => Number.isFinite(l.lat) && Number.isFinite(l.lng))
            .slice()
            .sort((a, b) => new Date(a.startTime || 0) - new Date(b.startTime || 0));

        // Deduplicate very close consecutive points so routes stay clean & architectural
        const routeStops = [];
        sortedLocs.forEach((loc) => {
            const prev = routeStops[routeStops.length - 1];
            if (!prev || Math.hypot(loc.lat - prev.lat, loc.lng - prev.lng) > 1.8) {
                routeStops.push(loc);
            }
        });

        if (showRoutes && routeStops.length > 1) {
            ctx.save();
            ctx.lineCap = 'round';
            for (let i = 1; i < routeStops.length; i++) {
                const a = routeStops[i - 1];
                const b = routeStops[i];
                const [x1, y1] = projectFn(a.lng, a.lat);
                const [x2, y2] = projectFn(b.lng, b.lat);
                const dist = Math.hypot(x2 - x1, y2 - y1);
                if (dist < 4) continue;

                const mx = (x1 + x2) / 2;
                const my = (y1 + y2) / 2 - Math.min(dist * 0.22, 95 * scale);

                // Soft outer aura stroke
                ctx.strokeStyle = toRgba(theme.road_primary, theme.isDark ? 0.28 : 0.22);
                ctx.lineWidth = Math.max(2.6, 4.2 * scale);
                ctx.beginPath();
                ctx.moveTo(x1, y1);
                ctx.quadraticCurveTo(mx, my, x2, y2);
                ctx.stroke();

                // Crisp core route artery
                ctx.strokeStyle = theme.road_motorway;
                ctx.lineWidth = Math.max(1.2, 1.9 * scale);
                ctx.beginPath();
                ctx.moveTo(x1, y1);
                ctx.quadraticCurveTo(mx, my, x2, y2);
                ctx.stroke();
            }
            ctx.restore();
        }

        // 5. Luminous city / visit coordinate markers
        const uniquePins = new Map();
        sortedLocs.forEach((loc) => {
            const key = `${loc.lat.toFixed(1)},${loc.lng.toFixed(1)}`;
            const existing = uniquePins.get(key);
            if (!existing) {
                uniquePins.set(key, { ...loc, count: 1 });
            } else {
                existing.count += 1;
            }
        });

        uniquePins.forEach((pin) => {
            const [px, py] = projectFn(pin.lng, pin.lat);
            const r = Math.max(3, (3.8 + Math.min(3.5, pin.count * 0.55)) * scale);

            ctx.beginPath();
            ctx.arc(px, py, r * 2.5, 0, Math.PI * 2);
            ctx.fillStyle = toRgba(theme.road_motorway, theme.isDark ? 0.24 : 0.2);
            ctx.fill();

            ctx.beginPath();
            ctx.arc(px, py, r, 0, Math.PI * 2);
            ctx.fillStyle = theme.road_motorway;
            ctx.fill();

            ctx.beginPath();
            ctx.arc(px, py, r * 0.42, 0, Math.PI * 2);
            ctx.fillStyle = theme.bg;
            ctx.fill();
        });

        // 6. Signature MapToPoster vertical fades & centered museum typography (for poster layout)
        if (isPosterLayout) {
            drawPosterFadeGradients(ctx, theme.gradient_color || theme.bg, w, h, 0.18, 0.28);
            drawPosterTypographyFooter(ctx, theme, w, h, {
                kicker: options.kicker || 'TRAVEL RECAP',
                title: options.title || 'WORLD ATLAS',
                subtitle: options.subtitle || `${visitedSet.size} Countries · ${Math.round(options.totalKm || 0).toLocaleString()} km`,
                coords: options.coords || 'MYTRAVELRECAP.COM'
            });
        }

        ctx.restore();
        return { mapBounds, pins: Array.from(uniquePins.values()), projectFn };
    }

    /**
     * Render an authentic MapToPoster CITY STREET MAP onto a Canvas using real
     * OpenStreetMap geometry (roads, water, parks, railways) fetched via /api/osm/map,
     * following the exact Projector, roadStyle, drawGradient, and drawText layout of
     * github.com/imarinzone/MapToPoster-node / MapToPoster-go.
     */
    function renderCityMapPoster(canvas, options) {
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const w = canvas.width;
        const h = canvas.height;
        const theme = getMapPosterTheme(options.themeId);
        const lat = Number(options.lat) || 48.8566;
        const lon = Number(options.lon) || 2.3522;
        const dist = Number(options.dist) || 6500;
        const layers = options.layers || { roads: true, water: true, parks: true, railways: true };
        const osmData = options.osmData || null;
        const scale = w / 1080;

        // Exact MapToPoster equirectangular Projector
        const metersPerDeg = 111320.0;
        const latDelta = dist / metersPerDeg;
        const cosLat = Math.max(0.15, Math.cos((lat * Math.PI) / 180));
        const lonDelta = dist / (metersPerDeg * cosLat);
        const scaleX = w / (2 * lonDelta);
        const scaleY = h / (2 * latDelta);
        const projScale = Math.min(scaleX, scaleY);
        const offX = w / 2 - lon * projScale * cosLat;
        const offY = h / 2 + lat * projScale;

        const project = (ptLat, ptLon) => [
            ptLon * projScale * cosLat + offX,
            -ptLat * projScale + offY
        ];

        ctx.save();
        ctx.fillStyle = theme.bg;
        ctx.fillRect(0, 0, w, h);

        const hasOsmRoads = osmData && Array.isArray(osmData.roads) && osmData.roads.length > 0;

        if (hasOsmRoads) {
            // 1. Parks polygons
            if (layers.parks !== false && Array.isArray(osmData.parks)) {
                ctx.fillStyle = theme.parks;
                osmData.parks.forEach((park) => {
                    if (!Array.isArray(park) || park.length < 3) return;
                    ctx.beginPath();
                    for (let i = 0; i < park.length; i++) {
                        const [px, py] = project(park[i][0], park[i][1]);
                        if (i === 0) ctx.moveTo(px, py);
                        else ctx.lineTo(px, py);
                    }
                    ctx.closePath();
                    ctx.fill();
                });
            }

            // 2. Water bodies
            if (layers.water !== false && Array.isArray(osmData.water)) {
                ctx.fillStyle = theme.water;
                ctx.strokeStyle = theme.water;
                osmData.water.forEach((wf) => {
                    if (!Array.isArray(wf.nodes) || wf.nodes.length < 2) return;
                    ctx.beginPath();
                    for (let i = 0; i < wf.nodes.length; i++) {
                        const [px, py] = project(wf.nodes[i][0], wf.nodes[i][1]);
                        if (i === 0) ctx.moveTo(px, py);
                        else ctx.lineTo(px, py);
                    }
                    if (wf.closed) {
                        ctx.closePath();
                        ctx.fill();
                    } else {
                        ctx.lineWidth = Math.max(2.5, 4 * scale);
                        ctx.lineCap = 'round';
                        ctx.stroke();
                    }
                });
            }

            // 3. Roads sorted from residential up to motorways so major arteries sit cleanly on top
            if (layers.roads !== false) {
                const priority = {
                    residential: 1, living_street: 1, unclassified: 1, default: 1,
                    tertiary: 2, tertiary_link: 2,
                    secondary: 3, secondary_link: 3,
                    primary: 4, primary_link: 4, trunk: 4, trunk_link: 4,
                    motorway: 5, motorway_link: 5
                };
                const sortedRoads = osmData.roads.slice().sort(
                    (a, b) => (priority[a.type] || 1) - (priority[b.type] || 1)
                );

                ctx.lineCap = 'round';
                ctx.lineJoin = 'round';
                sortedRoads.forEach((road) => {
                    if (!Array.isArray(road.nodes) || road.nodes.length < 2) return;
                    const style = getRoadStyle(theme, road.type, scale);
                    ctx.strokeStyle = style.color;
                    ctx.lineWidth = style.width;
                    ctx.beginPath();
                    for (let i = 0; i < road.nodes.length; i++) {
                        const [px, py] = project(road.nodes[i][0], road.nodes[i][1]);
                        if (i === 0) ctx.moveTo(px, py);
                        else ctx.lineTo(px, py);
                    }
                    ctx.stroke();
                });
            }

            // 4. Railways
            if (layers.railways !== false && Array.isArray(osmData.railways)) {
                ctx.strokeStyle = toRgba(theme.road_default, 0.72);
                ctx.lineWidth = 1.15 * scale;
                ctx.setLineDash([5 * scale, 4 * scale]);
                osmData.railways.forEach((rail) => {
                    if (!Array.isArray(rail) || rail.length < 2) return;
                    ctx.beginPath();
                    for (let i = 0; i < rail.length; i++) {
                        const [px, py] = project(rail[i][0], rail[i][1]);
                        if (i === 0) ctx.moveTo(px, py);
                        else ctx.lineTo(px, py);
                    }
                    ctx.stroke();
                });
                ctx.setLineDash([]);
            }
        } else {
            // Resilient fallback if Overpass is rate-limited: zoomed regional coastline + cartographic radial grid
            if (options.worldGeoJSON && Array.isArray(options.worldGeoJSON.features)) {
                ctx.fillStyle = theme.water;
                ctx.fillRect(0, 0, w, h);
                const regionalScale = w / 16;
                const regProject = (ptLon, ptLat) => [
                    w / 2 + (ptLon - lon) * regionalScale * cosLat,
                    h * 0.44 - (ptLat - lat) * regionalScale
                ];
                ctx.beginPath();
                options.worldGeoJSON.features.forEach((feat) => {
                    traceGeoGeometry(ctx, feat.geometry, regProject);
                });
                ctx.fillStyle = theme.bg;
                ctx.fill();
                ctx.strokeStyle = theme.road_primary;
                ctx.lineWidth = 1.6 * scale;
                ctx.stroke();
            }

            // Architectural coordinate grid around target city
            ctx.strokeStyle = toRgba(theme.road_tertiary, 0.42);
            ctx.lineWidth = 1 * scale;
            const gridStep = Math.round(72 * scale);
            for (let gx = 0; gx <= w; gx += gridStep) {
                ctx.beginPath();
                ctx.moveTo(gx, 0);
                ctx.lineTo(gx, h);
                ctx.stroke();
            }
            for (let gy = 0; gy <= h; gy += gridStep) {
                ctx.beginPath();
                ctx.moveTo(0, gy);
                ctx.lineTo(w, gy);
                ctx.stroke();
            }
            // Concentric distance rings from city center
            for (let r = 1; r <= 5; r++) {
                ctx.strokeStyle = toRgba(theme.road_primary, 0.32 - r * 0.04);
                ctx.lineWidth = 1.4 * scale;
                ctx.beginPath();
                ctx.arc(w / 2, h * 0.44, r * 92 * scale, 0, Math.PI * 2);
                ctx.stroke();
            }
        }

        // Highlight visited pin at center
        const [pinX, pinY] = hasOsmRoads ? project(lat, lon) : [w / 2, h * 0.44];
        ctx.beginPath();
        ctx.arc(pinX, pinY, 13 * scale, 0, Math.PI * 2);
        ctx.fillStyle = toRgba(theme.road_motorway, 0.25);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(pinX, pinY, 5.5 * scale, 0, Math.PI * 2);
        ctx.fillStyle = theme.road_motorway;
        ctx.fill();

        // 5. Exact MapToPoster top/bottom gradient fade + centered typography
        drawPosterFadeGradients(ctx, theme.gradient_color || theme.bg, w, h, 0.20, 0.26);
        drawPosterTypographyFooter(ctx, theme, w, h, {
            kicker: options.kicker || null,
            title: options.city || 'CITY',
            subtitle: options.country || '',
            coords: formatPosterCoordinates(lat, lon)
        });

        ctx.restore();
    }

    /** Convert any MapToPoster theme into Google Maps JSON Styles */
    function buildGoogleMapStylesFromTheme(themeId) {
        const t = getMapPosterTheme(themeId);
        return {
            backgroundColor: t.water,
            isDark: t.isDark,
            styles: [
                { elementType: 'geometry', stylers: [{ color: t.bg }] },
                { elementType: 'labels.icon', stylers: [{ visibility: 'off' }] },
                { elementType: 'labels.text.fill', stylers: [{ color: t.text }] },
                { elementType: 'labels.text.stroke', stylers: [{ color: t.bg }, { weight: 2 }] },
                { featureType: 'water', elementType: 'geometry', stylers: [{ color: t.water }] },
                { featureType: 'water', elementType: 'labels.text.fill', stylers: [{ color: t.road_tertiary }] },
                { featureType: 'poi.park', elementType: 'geometry', stylers: [{ color: t.parks }] },
                { featureType: 'poi', stylers: [{ visibility: 'off' }] },
                { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: t.road_motorway }] },
                { featureType: 'road.arterial', elementType: 'geometry', stylers: [{ color: t.road_primary }] },
                { featureType: 'road.local', elementType: 'geometry', stylers: [{ color: t.road_secondary }] },
                { featureType: 'transit', elementType: 'geometry', stylers: [{ color: t.road_tertiary }] },
                { featureType: 'administrative.country', elementType: 'geometry.stroke', stylers: [{ color: t.road_motorway }, { weight: 1.2 }] },
                { featureType: 'administrative.locality', elementType: 'labels.text.fill', stylers: [{ color: t.text }] }
            ]
        };
    }

    const api = {
        MAP_POSTER_THEMES,
        MAP_POSTER_THEME_LIST,
        MAP_POSTER_FRAMES,
        DEFAULT_MAP_POSTER_THEME,
        getMapPosterTheme,
        spacePosterTitle,
        formatPosterCoordinates,
        drawPosterFadeGradients,
        renderWorldMapPoster,
        renderCityMapPoster,
        buildGoogleMapStylesFromTheme,
        normalizeCountryName,
        toRgba
    };

    if (typeof module !== 'undefined' && module.exports) {
        module.exports = api;
    }
    if (root) {
        root.MapPosterEngine = api;
    }
})(typeof window !== 'undefined' ? window : globalThis);
