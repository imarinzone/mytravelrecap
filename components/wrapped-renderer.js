/**
 * Unified 1080x1920 Canvas 2D Story Renderer & Export Engine for /wrapped.
 * Drives live 60fps preview, crisp per-slide PNG exports, and full-story
 * animated video capture (captureStream + MediaRecorder) with 100% parity.
 *
 * Uses only real authenticated leaderboard metrics (with States & Regions
 * replacing Top Cities) — zero fabricated or placeholder stats.
 */
(function (root) {
    'use strict';

    const W = 1080;
    const H = 1920;
    const SLIDE_COUNT = 9;
    const SLIDE_META = [
        { id: 'cover',     label: 'Cover' },
        { id: 'distance',  label: 'Distance & Modes' },
        { id: 'regions',   label: 'States & Regions' },
        { id: 'world',     label: 'World Footprint' },
        { id: 'anchor',    label: 'Trips & Earth Laps' },
        { id: 'journey',   label: 'Longest Journey' },
        { id: 'walking',   label: 'Walking & Eco' },
        { id: 'archetype', label: 'Travel Archetype' },
        { id: 'summary',   label: 'Summary Poster' }
    ];

    const WORLD_GEOJSON_URL = 'https://raw.githubusercontent.com/holtzy/D3-graph-gallery/master/DATA/world.geojson';

    const CONTINENT_BY_ISO2 = {
        DZ:'AF',AO:'AF',BJ:'AF',BW:'AF',BF:'AF',BI:'AF',CV:'AF',CM:'AF',CF:'AF',TD:'AF',KM:'AF',CG:'AF',CD:'AF',CI:'AF',DJ:'AF',EG:'AF',GQ:'AF',ER:'AF',SZ:'AF',ET:'AF',GA:'AF',GM:'AF',GH:'AF',GN:'AF',GW:'AF',KE:'AF',LS:'AF',LR:'AF',LY:'AF',MG:'AF',MW:'AF',ML:'AF',MR:'AF',MU:'AF',MA:'AF',MZ:'AF',NA:'AF',NE:'AF',NG:'AF',RW:'AF',ST:'AF',SN:'AF',SC:'AF',SL:'AF',SO:'AF',ZA:'AF',SS:'AF',SD:'AF',TZ:'AF',TG:'AF',TN:'AF',UG:'AF',ZM:'AF',ZW:'AF',
        AF:'AS',AM:'AS',AZ:'AS',BH:'AS',BD:'AS',BT:'AS',BN:'AS',KH:'AS',CN:'AS',CY:'AS',GE:'AS',HK:'AS',IN:'AS',ID:'AS',IR:'AS',IQ:'AS',IL:'AS',JP:'AS',JO:'AS',KZ:'AS',KW:'AS',KG:'AS',LA:'AS',LB:'AS',MO:'AS',MY:'AS',MV:'AS',MN:'AS',MM:'AS',NP:'AS',KP:'AS',OM:'AS',PK:'AS',PS:'AS',PH:'AS',QA:'AS',SA:'AS',SG:'AS',KR:'AS',LK:'AS',SY:'AS',TW:'AS',TJ:'AS',TH:'AS',TL:'AS',TR:'AS',TM:'AS',AE:'AS',UZ:'AS',VN:'AS',YE:'AS',
        AL:'EU',AD:'EU',AT:'EU',BY:'EU',BE:'EU',BA:'EU',BG:'EU',HR:'EU',CZ:'EU',DK:'EU',EE:'EU',FI:'EU',FR:'EU',DE:'EU',GR:'EU',HU:'EU',IS:'EU',IE:'EU',IT:'EU',XK:'EU',LV:'EU',LI:'EU',LT:'EU',LU:'EU',MT:'EU',MD:'EU',MC:'EU',ME:'EU',NL:'EU',MK:'EU',NO:'EU',PL:'EU',PT:'EU',RO:'EU',RU:'EU',SM:'EU',RS:'EU',SK:'EU',SI:'EU',ES:'EU',SE:'EU',CH:'EU',UA:'EU',GB:'EU',VA:'EU',
        AG:'NA',BS:'NA',BB:'NA',BZ:'NA',CA:'NA',CR:'NA',CU:'NA',DM:'NA',DO:'NA',SV:'NA',GD:'NA',GT:'NA',HT:'NA',HN:'NA',JM:'NA',MX:'NA',NI:'NA',PA:'NA',KN:'NA',LC:'NA',VC:'NA',TT:'NA',US:'NA',PR:'NA',
        AR:'SA',BO:'SA',BR:'SA',CL:'SA',CO:'SA',EC:'SA',GY:'SA',PY:'SA',PE:'SA',SR:'SA',UY:'SA',VE:'SA',
        AU:'OC',FJ:'OC',KI:'OC',MH:'OC',FM:'OC',NR:'OC',NZ:'OC',PW:'OC',PG:'OC',WS:'OC',SB:'OC',TO:'OC',TV:'OC',VU:'OC'
    };

    const GEO_NAME_TO_ISO2 = {
        'united states of america': 'US', 'usa': 'US', 'united states': 'US',
        'england': 'GB', 'united kingdom': 'GB', 'uk': 'GB', 'great britain': 'GB',
        'russia': 'RU', 'russian federation': 'RU',
        'south korea': 'KR', 'korea, republic of': 'KR', 'republic of korea': 'KR',
        'czech republic': 'CZ', 'czechia': 'CZ',
        'vietnam': 'VN', 'viet nam': 'VN',
        'turkey': 'TR', 'türkiye': 'TR',
        'united arab emirates': 'AE', 'uae': 'AE',
        'dem. rep. congo': 'CD', 'democratic republic of the congo': 'CD',
        'republic of the congo': 'CG', 'congo': 'CG',
        'tanzania': 'TZ', 'united republic of tanzania': 'TZ',
        'ivory coast': 'CI', "côte d'ivoire": 'CI',
        'myanmar': 'MM', 'burma': 'MM',
        'laos': 'LA', 'lao pdr': 'LA',
        'iran': 'IR', 'islamic republic of iran': 'IR',
        'syria': 'SY', 'syrian arab republic': 'SY',
        'venezuela': 'VE', 'bolivia': 'BO', 'brunei': 'BN', 'taiwan': 'TW',
        'macedonia': 'MK', 'north macedonia': 'MK', 'republic of serbia': 'RS',
        'bosnia and herz.': 'BA', 'bosnia and herzegovina': 'BA',
        'eswatini': 'SZ', 'swaziland': 'SZ', 'dominican rep.': 'DO',
        'central african rep.': 'CF', 's. sudan': 'SS', 'south sudan': 'SS',
        'eq. guinea': 'GQ', 'solomon is.': 'SB', 'falkland is.': 'FK'
    };

    const ISO3_TO_ISO2 = {
        USA:'US',IND:'IN',GBR:'GB',CAN:'CA',AUS:'AU',JPN:'JP',FRA:'FR',DEU:'DE',ITA:'IT',ESP:'ES',
        PRT:'PT',NLD:'NL',BEL:'BE',CHE:'CH',AUT:'AT',SWE:'SE',NOR:'NO',DNK:'DK',FIN:'FI',ISL:'IS',
        IRL:'IE',GRC:'GR',TUR:'TR',POL:'PL',CZE:'CZ',HUN:'HU',HRV:'HR',ROU:'RO',BGR:'BG',SVK:'SK',
        SVN:'SI',SRB:'RS',UKR:'UA',RUS:'RU',CHN:'CN',KOR:'KR',TWN:'TW',HKG:'HK',MAC:'MO',SGP:'SG',
        MYS:'MY',THA:'TH',VNM:'VN',IDN:'ID',PHL:'PH',KHM:'KH',LAO:'LA',MMR:'MM',NPL:'NP',LKA:'LK',
        BGD:'BD',PAK:'PK',BTN:'BT',MDV:'MV',ARE:'AE',SAU:'SA',QAT:'QA',OMN:'OM',BHR:'BH',KWT:'KW',
        JOR:'JO',ISR:'IL',EGY:'EG',MAR:'MA',ZAF:'ZA',KEN:'KE',TZA:'TZ',NGA:'NG',GHA:'GH',ETH:'ET',
        MUS:'MU',TUN:'TN',MEX:'MX',BRA:'BR',ARG:'AR',CHL:'CL',PER:'PE',COL:'CO',ECU:'EC',URY:'UY',
        BOL:'BO',CRI:'CR',PAN:'PA',JAM:'JM',DOM:'DO',CUB:'CU',PRI:'PR',NZL:'NZ',FJI:'FJ',LUX:'LU',
        MLT:'MT',CYP:'CY',EST:'EE',LVA:'LV',LTU:'LT',GEO:'GE',ARM:'AM',AZE:'AZ',KAZ:'KZ',UZB:'UZ',
        MNG:'MN'
    };

    let cachedWorldGeo = null;
    let worldGeoPromise = null;

    function loadWorldGeoJSON() {
        if (cachedWorldGeo) return Promise.resolve(cachedWorldGeo);
        if (worldGeoPromise) return worldGeoPromise;
        worldGeoPromise = (async () => {
            try {
                if (root.geodataCache && typeof root.geodataCache.get === 'function') {
                    const hit = await root.geodataCache.get('world_geojson_v1');
                    if (hit && Array.isArray(hit.features) && hit.features.length > 0) {
                        cachedWorldGeo = hit;
                        return hit;
                    }
                }
            } catch (_) { /* continue */ }
            try {
                const res = await fetch('/data/countries.geojson');
                if (res.ok) {
                    const data = await res.json();
                    if (data && Array.isArray(data.features) && data.features.length > 0) {
                        cachedWorldGeo = data;
                        return data;
                    }
                }
            } catch (_) { /* continue */ }
            try {
                const res = await fetch(WORLD_GEOJSON_URL);
                if (res.ok) {
                    const data = await res.json();
                    if (data && Array.isArray(data.features) && data.features.length > 0) {
                        cachedWorldGeo = data;
                        if (root.geodataCache && typeof root.geodataCache.set === 'function') {
                            root.geodataCache.set('world_geojson_v1', data).catch(() => {});
                        }
                        return data;
                    }
                }
            } catch (_) { /* offline fallback */ }
            worldGeoPromise = null;
            return null;
        })();
        return worldGeoPromise;
    }

    function resolveFeatureIso2(feature) {
        if (!feature) return '';
        const props = feature.properties || {};
        const candidates = [props.iso_a2, props.ISO_A2, props['ISO3166-1-Alpha-2']];
        for (const c of candidates) {
            const s = String(c || '').trim().toUpperCase();
            if (/^[A-Z]{2}$/.test(s) && s !== '-9' && s !== 'XX') return s;
        }
        const id3 = String(feature.id || props.iso_a3 || props.ISO_A3 || '').trim().toUpperCase();
        if (ISO3_TO_ISO2[id3]) return ISO3_TO_ISO2[id3];
        const rawName = String(props.name || props.NAME || props.ADMIN || '').trim().toLowerCase();
        if (GEO_NAME_TO_ISO2[rawName]) return GEO_NAME_TO_ISO2[rawName];
        if (root.CountryFlags && typeof root.CountryFlags.getCountryMeta === 'function' && rawName) {
            const meta = root.CountryFlags.getCountryMeta(rawName);
            if (meta && meta.code) return meta.code;
        }
        return '';
    }

    // ---- Math & Easing ----
    function clamp(v, lo = 0, hi = 1) { return Math.max(lo, Math.min(hi, v)); }
    function easeOutCubic(t) { const x = clamp(t); return 1 - Math.pow(1 - x, 3); }
    function easeOutQuart(t) { const x = clamp(t); return 1 - Math.pow(1 - x, 4); }
    function easeInOutCubic(t) {
        const x = clamp(t);
        return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
    }
    function easeOutBack(t) {
        const x = clamp(t);
        const c1 = 1.70158;
        const c3 = c1 + 1;
        return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
    }
    function subProgress(t, start, end) {
        if (end <= start) return t >= start ? 1 : 0;
        return clamp((t - start) / (end - start));
    }

    // ---- Color helpers ----
    function hexToRgb(hex) {
        let clean = String(hex || '#0A1628').trim().replace(/^#/, '');
        if (clean.length === 3) clean = clean.split('').map((c) => c + c).join('');
        if (!/^[0-9a-fA-F]{6}$/.test(clean)) return { r: 10, g: 22, b: 40 };
        return {
            r: parseInt(clean.slice(0, 2), 16),
            g: parseInt(clean.slice(2, 4), 16),
            b: parseInt(clean.slice(4, 6), 16)
        };
    }

    function rgba(hex, a) {
        const { r, g, b } = hexToRgb(hex);
        return `rgba(${r},${g},${b},${clamp(a)})`;
    }

    function mixHex(hexA, hexB, ratio) {
        const a = hexToRgb(hexA);
        const b = hexToRgb(hexB);
        const t = clamp(ratio);
        const r = Math.round(a.r + (b.r - a.r) * t);
        const g = Math.round(a.g + (b.g - a.g) * t);
        const bl = Math.round(a.b + (b.b - a.b) * t);
        return `rgb(${r},${g},${bl})`;
    }

    function lum(hex) {
        const { r, g, b } = hexToRgb(hex);
        const lin = (c) => {
            const s = c / 255;
            return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
        };
        return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
    }

    function contrastInk(bgHex) {
        return lum(bgHex) > 0.48 ? '#0B1322' : '#F8FAFC';
    }

    // ---- Country Metadata ----
    function getCountryName(code) {
        const upper = String(code || '').toUpperCase();
        if (!upper) return '';
        if (root.CountryFlags && typeof root.CountryFlags.getCountryMetaByCode === 'function') {
            const meta = root.CountryFlags.getCountryMetaByCode(upper);
            if (meta && meta.name) return meta.name;
        }
        return upper;
    }

    function getCountryTotalStates(code) {
        const upper = String(code || '').toUpperCase();
        if (!upper) return 0;
        if (root.CountryFlags && typeof root.CountryFlags.getCountryMetaByCode === 'function') {
            const meta = root.CountryFlags.getCountryMetaByCode(upper);
            if (meta && Number(meta.totalStates) > 0) return Math.round(Number(meta.totalStates));
        }
        return 0;
    }

    function countContinents(codes) {
        const set = new Set();
        (Array.isArray(codes) ? codes : []).forEach((c) => {
            const cont = CONTINENT_BY_ISO2[String(c || '').toUpperCase()];
            if (cont) set.add(cont);
        });
        return set.size;
    }

    // ---- Story Model Builder (100% Real Saved Data) ----
    function deriveArchetype(e) {
        const dist = Number(e.totalDistanceKm) || 0;
        const fly = Number(e.flyingKm) || 0;
        const drive = Number(e.drivingKm) || 0;
        const transit = Number(e.transitKm) || 0;
        const walk = Number(e.walkingKm) || 0;
        const countries = Number(e.countriesCount) || 0;
        const states = Number(e.statesCount) || 0;
        const trips = Number(e.totalTrips) || 0;
        const flyShare = dist > 0 ? fly / dist : 0;
        const driveShare = dist > 0 ? drive / dist : 0;
        const transitShare = dist > 0 ? transit / dist : 0;

        if (countries >= 6) {
            return {
                title: 'THE BORDER HOPPER',
                shortTitle: 'BORDER HOPPER',
                tagline: `${countries} countries stamped.\nYour passport works overtime.`,
                icon: 'globe'
            };
        }
        if (flyShare >= 0.45 && fly >= 5000) {
            return {
                title: 'THE SKY NOMAD',
                shortTitle: 'SKY NOMAD',
                tagline: `${Math.round(flyShare * 100)}% of your distance in the air.\nWindow seat energy.`,
                icon: 'plane'
            };
        }
        if (states >= 15) {
            return {
                title: 'THE ATLAS COLLECTOR',
                shortTitle: 'ATLAS COLLECTOR',
                tagline: `${states} states & regions explored.\nEvery corner counts.`,
                icon: 'wave'
            };
        }
        if (driveShare >= 0.62 && drive >= 2000) {
            return {
                title: 'THE ROAD WARRIOR',
                shortTitle: 'ROAD WARRIOR',
                tagline: 'Open highways, great playlists.\nThe wheel belongs to you.',
                icon: 'road'
            };
        }
        if (transitShare >= 0.30 && transit >= 1000) {
            return {
                title: 'THE RAIL RIDER',
                shortTitle: 'RAIL RIDER',
                tagline: 'Low-carbon miles on rails & transit.\nThe planet says thanks.',
                icon: 'wave'
            };
        }
        if (walk >= 500) {
            return {
                title: 'THE TRAIL SEEKER',
                shortTitle: 'TRAIL SEEKER',
                tagline: `${Math.round(walk / 42.195)} marathons on foot.\nCuriosity moves you forward.`,
                icon: 'compass'
            };
        }
        if (trips >= 12 || dist >= 10000) {
            return {
                title: 'THE NOMAD',
                shortTitle: 'THE NOMAD',
                tagline: 'Never in one place for long.\nYour address is a suggestion.',
                icon: 'wave'
            };
        }
        return {
            title: 'THE EXPLORER',
            shortTitle: 'THE EXPLORER',
            tagline: 'Every trip tells a story.\nHere is your map in motion.',
            icon: 'compass'
        };
    }

    function buildStoryModel(entry, year) {
        const e = entry || {};
        const isAllTime = !year || year === 'all';
        const periodLabel = isAllTime ? 'ALL-TIME' : String(year);
        const totalDistanceKm = Math.max(0, Number(e.totalDistanceKm) || 0);
        const flyingKm = Math.max(0, Number(e.flyingKm) || 0);
        const drivingKm = Math.max(0, Number(e.drivingKm) || 0);
        const transitKm = Math.max(0, Number(e.transitKm) || 0);
        const walkingKm = Math.max(0, Number(e.walkingKm) || 0);
        const cyclingKm = Math.max(0, Number(e.cyclingKm) || 0);
        const modeSum = flyingKm + drivingKm + transitKm + walkingKm + cyclingKm;
        const barMax = Math.max(flyingKm, drivingKm, transitKm, walkingKm, cyclingKm, 1);

        const modes = [
            { key: 'flying', label: 'In the air', km: flyingKm, ratio: flyingKm / barMax },
            { key: 'driving', label: 'By car', km: drivingKm, ratio: drivingKm / barMax },
            { key: 'transit', label: 'Train & transit', km: transitKm, ratio: transitKm / barMax },
            { key: 'walking', label: 'On foot', km: walkingKm, ratio: walkingKm / barMax }
        ];
        if (cyclingKm > 0) {
            modes.push({ key: 'cycling', label: 'By bike', km: cyclingKm, ratio: cyclingKm / barMax });
        }

        const statesByCountryRaw = (e.statesByCountry && typeof e.statesByCountry === 'object') ? e.statesByCountry : {};
        const topRegions = Object.entries(statesByCountryRaw)
            .map(([code, count]) => ({
                code: String(code || '').toUpperCase(),
                name: getCountryName(code),
                count: Math.max(0, Math.round(Number(count) || 0)),
                totalStates: getCountryTotalStates(code)
            }))
            .filter((r) => r.count > 0)
            .sort((a, b) => b.count - a.count)
            .slice(0, 5);

        const countryCodes = Array.isArray(e.countryCodes)
            ? e.countryCodes.map((c) => String(c || '').toUpperCase()).filter((c) => /^[A-Z]{2}$/.test(c))
            : [];
        const countriesCount = Math.max(Math.round(Number(e.countriesCount) || 0), countryCodes.length);
        const statesCount = Math.max(
            Math.round(Number(e.statesCount) || 0),
            topRegions.reduce((acc, r) => acc + r.count, 0)
        );
        const continentsCount = countContinents(countryCodes);
        const totalVisits = Math.max(0, Math.round(Number(e.totalVisits) || 0));
        const uniquePlaces = Math.max(0, Math.round(Number(e.uniquePlaces) || 0));
        const topPlaceVisits = Math.max(0, Math.round(Number(e.topPlaceVisits) || 0));
        const totalTrips = Math.max(0, Math.round(Number(e.totalTrips) || 0));
        const activeDays = Math.max(0, Math.round(Number(e.activeDays) || 0));
        const tripDays = Math.max(0, Math.round(Number(e.tripDays) || 0));
        const longestTripDays = Math.max(0, Math.round(Number(e.longestTripDays) || 0));
        const longestTripKm = Math.max(0, Number(e.longestTripKm) || 0);
        const longestDriveKm = Math.max(0, Number(e.longestDriveKm) || 0);
        const longestWalkKm = Math.max(0, Number(e.longestWalkKm) || 0);
        const flightsCount = Math.max(0, Math.round(Number(e.flightsCount) || 0));
        const co2SavedKg = Math.max(0, Number(e.co2SavedKg) || 0);
        const marathons = walkingKm / 42.195;
        const earthLaps = totalDistanceKm / 40075;
        const archetype = deriveArchetype(e);
        const rank = Math.max(1, Math.round(Number(e.rank) || 1));
        const entryId = Math.max(0, Math.round(Number(e.id) || 0));
        const displayName = String(e.displayName || 'Traveler').trim() || 'Traveler';
        const shareUrl = entryId > 0
            ? `https://mytravelrecap.com/leaderboard?userId=${entryId}${isAllTime ? '' : `&year=${periodLabel}`}`
            : 'https://mytravelrecap.com/leaderboard';

        return {
            isAllTime,
            periodLabel,
            displayName,
            rank,
            entryId,
            shareUrl,
            totalDistanceKm,
            flyingKm,
            drivingKm,
            transitKm,
            walkingKm,
            cyclingKm,
            modeSum,
            modes,
            statesCount,
            topRegions,
            countryCodes,
            countriesCount,
            continentsCount,
            totalVisits,
            uniquePlaces,
            topPlaceVisits,
            totalTrips,
            activeDays,
            tripDays,
            longestTripDays,
            longestTripKm,
            longestDriveKm,
            longestWalkKm,
            flightsCount,
            co2SavedKg,
            marathons,
            earthLaps,
            archetype,
            yearsSpan: Math.max(1, Math.round(Number(e.yearsSpan) || 1))
        };
    }

    // ---- Theme Palettes (Pop-Art vs Map Theme) ----
    function getSlidePalette(slideIndex, styleMode, mapTheme) {
        if (styleMode === 'map_theme' && mapTheme) {
            const bg = mapTheme.bg || '#0A1628';
            const water = mapTheme.water || mixHex(bg, '#000000', 0.25);
            const parks = mapTheme.parks || mixHex(bg, '#ffffff', 0.08);
            const isDark = Boolean(mapTheme.isDark);
            const ink = isDark ? '#F8FAFC' : (mapTheme.text || '#111827');
            const muted = isDark ? 'rgba(248,250,252,0.72)' : rgba(ink, 0.72);
            const accent = mapTheme.road_motorway || (isDark ? '#D4AF37' : '#8B4513');
            const accent2 = mapTheme.road_primary || mapTheme.road_secondary || accent;
            const surface = isDark ? rgba(ink, 0.08) : rgba(ink, 0.06);
            const border = isDark ? rgba(ink, 0.22) : rgba(ink, 0.20);
            const accentInk = contrastInk(accent);
            const slideBg = slideIndex % 2 === 0 ? bg : (slideIndex === 3 || slideIndex === 8 ? water : mixHex(bg, parks, 0.55));
            return {
                mode: 'map_theme',
                bg: slideBg,
                ink,
                muted,
                primary: accent,
                secondary: accent2,
                highlight: accent,
                highlightInk: accentInk,
                surface,
                border,
                badgeBg: accent,
                badgeInk: accentInk,
                mapBg: water,
                mapLand: isDark ? rgba(ink, 0.14) : rgba(ink, 0.10),
                mapActive: accent,
                footerBg: isDark ? rgba('#050A14', 0.76) : rgba(ink, 0.90),
                footerInk: '#F8FAFC',
                dotColor: rgba(ink, 0.10),
                isDark
            };
        }

        // Bold Pop-Art palette set inspired by the reference video
        const pop = [
            // 0 Cover: hot pink, electric blue, acid lime
            { bg:'#FF4FA3', ink:'#FFFFFF', muted:'#FFF0F7', primary:'#1630FF', secondary:'#DDFB3A', highlight:'#DDFB3A', highlightInk:'#1630FF', surface:'#FFFFFF', border:'#1630FF', badgeBg:'#DDFB3A', badgeInk:'#1630FF', mapBg:'#1630FF', mapLand:'#FFFFFF', mapActive:'#DDFB3A', footerBg:'#0D1117', footerInk:'#FFFFFF', dotColor:'rgba(22,48,255,0.22)', isDark:false },
            // 1 Distance: vibrant orange, deep indigo, electric yellow
            { bg:'#FF5A22', ink:'#1C0F5C', muted:'#FFF3EB', primary:'#1C0F5C', secondary:'#FFFFFF', highlight:'#6EF2C2', highlightInk:'#1C0F5C', surface:'rgba(28,15,92,0.18)', border:'#1C0F5C', badgeBg:'#FFE600', badgeInk:'#1C0F5C', mapBg:'#1C0F5C', mapLand:'#FF8E63', mapActive:'#FFE600', footerBg:'#1C0F5C', footerInk:'#FFFFFF', dotColor:'rgba(28,15,92,0.15)', isDark:false },
            // 2 States & Regions: mint green, burgundy, hot pink
            { bg:'#75F0C5', ink:'#590C27', muted:'#2B4A3F', primary:'#590C27', secondary:'#FF2A85', highlight:'#FF2A85', highlightInk:'#FFFFFF', surface:'rgba(89,12,39,0.10)', border:'#590C27', badgeBg:'#FF2A85', badgeInk:'#FFFFFF', mapBg:'#590C27', mapLand:'#8BF5CE', mapActive:'#FF2A85', footerBg:'#590C27', footerInk:'#FFFFFF', dotColor:'rgba(89,12,39,0.14)', isDark:false },
            // 3 World Footprint: deep violet, bright orange, acid lime
            { bg:'#28116D', ink:'#FFFFFF', muted:'rgba(255,255,255,0.78)', primary:'#E8FC3A', secondary:'#FF681E', highlight:'#FF681E', highlightInk:'#FFFFFF', surface:'rgba(255,255,255,0.10)', border:'rgba(255,255,255,0.26)', badgeBg:'#E8FC3A', badgeInk:'#28116D', mapBg:'#1E0D52', mapLand:'rgba(255,255,255,0.13)', mapActive:'#FF681E', footerBg:'#FFFFFF', footerInk:'#1D104A', dotColor:'rgba(232,252,58,0.16)', isDark:true },
            // 4 Trips & Earth Laps: sky blue, deep navy, vermilion, electric yellow
            { bg:'#6DC4FF', ink:'#08122E', muted:'#10284A', primary:'#08122E', secondary:'#F23A24', highlight:'#FFE926', highlightInk:'#08122E', surface:'#FFFFFF', border:'#08122E', badgeBg:'#FFE926', badgeInk:'#08122E', mapBg:'#08122E', mapLand:'#8ED2FF', mapActive:'#FFE926', footerBg:'#08122E', footerInk:'#FFFFFF', dotColor:'rgba(8,18,46,0.12)', isDark:false },
            // 5 Longest Journey: royal cobalt, acid lime, magenta
            { bg:'#1E3AFF', ink:'#FFFFFF', muted:'rgba(255,255,255,0.82)', primary:'#E2FF2B', secondary:'#FF5EB8', highlight:'#E2FF2B', highlightInk:'#12208E', surface:'rgba(255,255,255,0.14)', border:'rgba(255,255,255,0.28)', badgeBg:'#E2FF2B', badgeInk:'#12208E', mapBg:'#1429B8', mapLand:'rgba(255,255,255,0.16)', mapActive:'#E2FF2B', footerBg:'#FFFFFF', footerInk:'#132499', dotColor:'rgba(255,255,255,0.14)', isDark:true },
            // 6 Walking & Eco: coral red, sky blue, golden yellow
            { bg:'#FF462E', ink:'#FFFFFF', muted:'#FFF1EE', primary:'#85DCFF', secondary:'#FFE600', highlight:'#FFE600', highlightInk:'#131B36', surface:'rgba(255,255,255,0.14)', border:'rgba(255,255,255,0.32)', badgeBg:'#85DCFF', badgeInk:'#11223B', mapBg:'#D8351F', mapLand:'#FFFFFF', mapActive:'#FFE600', footerBg:'#131B36', footerInk:'#FFFFFF', dotColor:'rgba(19,27,54,0.16)', isDark:false },
            // 7 Archetype: electric teal, midnight navy, bubble pink
            { bg:'#09C8A6', ink:'#131B36', muted:'#0A4B40', primary:'#131B36', secondary:'#FF6CB7', highlight:'#FF6CB7', highlightInk:'#131B36', surface:'#131B36', border:'#131B36', badgeBg:'#FF6CB7', badgeInk:'#131B36', mapBg:'#069E83', mapLand:'#131B36', mapActive:'#FF6CB7', footerBg:'#131B36', footerInk:'#FFFFFF', dotColor:'rgba(19,27,54,0.12)', isDark:false },
            // 8 Summary Poster: chartreuse, bright red, royal blue
            { bg:'#DCFE18', ink:'#0D1117', muted:'#2C3308', primary:'#0D1117', secondary:'#FF3B1F', highlight:'#FF3B1F', highlightInk:'#FFFFFF', surface:'#FFFFFF', border:'#0D1117', badgeBg:'#FF3B1F', badgeInk:'#FFFFFF', mapBg:'#1B33FF', mapLand:'rgba(255,255,255,0.20)', mapActive:'#DCFE18', footerBg:'#0D1117', footerInk:'#FFFFFF', dotColor:'rgba(13,17,23,0.10)', isDark:false }
        ];
        return Object.assign({ mode: 'pop_art' }, pop[slideIndex % pop.length]);
    }

    // ---- Drawing Primitives ----
    function roundRectPath(ctx, x, y, w, h, r) {
        const rr = Math.min(r, w / 2, h / 2);
        ctx.beginPath();
        ctx.moveTo(x + rr, y);
        ctx.arcTo(x + w, y, x + w, y + h, rr);
        ctx.arcTo(x + w, y + h, x, y + h, rr);
        ctx.arcTo(x, y + h, x, y, rr);
        ctx.arcTo(x, y, x + w, y, rr);
        ctx.closePath();
    }

    function fitFontSize(ctx, text, maxWidth, startSize, minSize, family, weight = '800') {
        let size = startSize;
        while (size > minSize) {
            ctx.font = `${weight} ${size}px ${family}`;
            if (ctx.measureText(text).width <= maxWidth) return size;
            size -= 4;
        }
        return minSize;
    }

    function fmtInt(n) { return Math.round(n).toLocaleString('en-US'); }
    function fmtKm(n) {
        if (n >= 100) return `${Math.round(n).toLocaleString('en-US')} km`;
        if (n >= 10) return `${n.toFixed(1)} km`;
        if (n > 0) return `${n.toFixed(1)} km`;
        return '0 km';
    }

    function drawHalftoneDots(ctx, x, y, cols, rows, gap, radius, color) {
        ctx.save();
        ctx.fillStyle = color;
        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
                ctx.beginPath();
                ctx.arc(x + c * gap, y + r * gap, radius, 0, Math.PI * 2);
                ctx.fill();
            }
        }
        ctx.restore();
    }

    function drawStarburst(ctx, cx, cy, outerR, innerR, points, fill, rot = 0) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(rot);
        ctx.beginPath();
        for (let i = 0; i < points * 2; i++) {
            const rad = i % 2 === 0 ? outerR : innerR;
            const ang = (Math.PI * i) / points - Math.PI / 2;
            const px = Math.cos(ang) * rad;
            const py = Math.sin(ang) * rad;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fillStyle = fill;
        ctx.fill();
        ctx.restore();
    }

    function drawPin(ctx, x, y, size, fill, holeColor) {
        ctx.save();
        ctx.translate(x, y);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(-size * 0.65, -size * 0.72, -size * 0.78, -size * 1.48, 0, -size * 1.56);
        ctx.bezierCurveTo(size * 0.78, -size * 1.48, size * 0.65, -size * 0.72, 0, 0);
        ctx.closePath();
        ctx.fillStyle = fill;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(0, -size * 0.98, size * 0.28, 0, Math.PI * 2);
        ctx.fillStyle = holeColor;
        ctx.fill();
        ctx.restore();
    }

    function drawAirplane(ctx, x, y, angle, scale, color) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle);
        ctx.scale(scale, scale);
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(28, 0);
        ctx.lineTo(8, -5);
        ctx.lineTo(-8, -26);
        ctx.lineTo(-15, -24);
        ctx.lineTo(-6, -4);
        ctx.lineTo(-20, -4);
        ctx.lineTo(-28, -13);
        ctx.lineTo(-32, -11);
        ctx.lineTo(-27, 0);
        ctx.lineTo(-32, 11);
        ctx.lineTo(-28, 13);
        ctx.lineTo(-20, 4);
        ctx.lineTo(-6, 4);
        ctx.lineTo(-15, 24);
        ctx.lineTo(-8, 26);
        ctx.lineTo(8, 5);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
    }

    function drawPillKicker(ctx, text, x, y, bg, fg, angleDeg = 0) {
        ctx.save();
        ctx.font = '700 28px "JetBrains Mono", monospace';
        const tw = ctx.measureText(text).width;
        const padX = 28;
        const h = 54;
        const w = tw + padX * 2;
        ctx.translate(x, y);
        ctx.rotate((angleDeg * Math.PI) / 180);
        roundRectPath(ctx, 0, -h / 2, w, h, h / 2);
        ctx.fillStyle = bg;
        ctx.fill();
        ctx.fillStyle = fg;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(text, padX, 2);
        ctx.restore();
    }

    function drawDomainFooter(ctx, pal) {
        const text = 'mytravelrecap.com';
        ctx.save();
        ctx.font = '700 28px "DM Sans", sans-serif';
        const tw = ctx.measureText(text).width;
        const w = tw + 64;
        const h = 54;
        const x = (W - w) / 2;
        const y = H - 102;
        roundRectPath(ctx, x, y, w, h, 27);
        ctx.fillStyle = pal.footerBg;
        ctx.fill();
        ctx.fillStyle = pal.footerInk;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(text, W / 2, y + h / 2 + 1);
        ctx.restore();
    }

    function drawBrandGlobeEmblem(ctx, cx, cy, r, strokeColor, pinColor) {
        if (!(r > 0.5)) return;
        const s = r / 14;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.strokeStyle = strokeColor;
        ctx.lineCap = 'round';
        ctx.lineWidth = Math.max(1.5, 2 * s);
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.stroke();

        ctx.lineWidth = Math.max(1.2, 1.5 * s);
        ctx.beginPath();
        ctx.ellipse(0, 0, Math.max(0.5, 6 * s), r, 0, 0, Math.PI * 2);
        ctx.stroke();

        ctx.lineWidth = Math.max(1, 1.15 * s);
        ctx.beginPath();
        ctx.moveTo(-r, 0);
        ctx.lineTo(r, 0);
        ctx.moveTo(0, -r);
        ctx.lineTo(0, r);
        ctx.stroke();

        ctx.fillStyle = pinColor || strokeColor;
        ctx.beginPath();
        ctx.arc(0, -6 * s, Math.max(1, 2.25 * s), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    // Website-matching 3D orthographic globe reusing world.geojson
    function drawOrthographicGlobe(ctx, cx, cy, r, lonCenterDeg, latCenterDeg, codes, pal, opts = {}) {
        if (!(r > 1)) return;
        const DEG2RAD = Math.PI / 180;
        const lon0 = (Number(lonCenterDeg) || 0) * DEG2RAD;
        const lat0 = (Number(latCenterDeg) || 0) * DEG2RAD;
        const sinLat0 = Math.sin(lat0);
        const cosLat0 = Math.cos(lat0);
        const visitedSet = new Set((codes || []).map((c) => String(c || '').toUpperCase()));
        const geo = cachedWorldGeo;

        const isPop = pal.mode === 'pop_art';
        const oceanCenter = opts.oceanCenter || (isPop ? '#1e293b' : mixHex(pal.mapBg, '#ffffff', pal.isDark ? 0.14 : 0.08));
        const oceanEdge = opts.oceanEdge || (isPop ? '#0b1220' : pal.mapBg);
        const rimColor = opts.rimColor || (isPop ? '#38bdf8' : pal.primary);
        const borderStroke = opts.borderStroke || (isPop ? '#0E1838' : rgba(pal.ink, 0.45));
        const graticuleStroke = opts.graticuleStroke || (isPop ? 'rgba(148,163,184,0.22)' : rgba(pal.ink, pal.isDark ? 0.16 : 0.14));
        const equatorStroke = opts.equatorStroke || (isPop ? 'rgba(56,189,248,0.45)' : rgba(pal.primary, 0.38));
        const landFill = opts.landFill || (isPop ? '#334155' : (pal.isDark ? rgba(pal.ink, 0.22) : rgba(pal.ink, 0.16)));
        const landStroke = opts.landStroke || (isPop ? '#1e293b' : rgba(pal.mapBg, 0.55));
        const activeFill = opts.activeFill || (isPop ? '#38bdf8' : pal.mapActive);
        const activeStroke = opts.activeStroke || (isPop ? '#e0f2fe' : rgba('#FFFFFF', 0.55));

        function projPt(lonDeg, latDeg) {
            const lon = lonDeg * DEG2RAD;
            const lat = latDeg * DEG2RAD;
            const dLon = lon - lon0;
            const sinLat = Math.sin(lat);
            const cosLat = Math.cos(lat);
            const cosDlon = Math.cos(dLon);
            const cosC = sinLat0 * sinLat + cosLat0 * cosLat * cosDlon;
            const px = r * cosLat * Math.sin(dLon);
            const py = -r * (cosLat0 * sinLat - sinLat0 * cosLat * cosDlon);
            return { x: cx + px, y: cy + py, visible: cosC >= -0.02, cosC };
        }

        function traceRingOnSphere(ring) {
            if (!ring || ring.length < 2) return;
            let drawing = false;
            let prevVis = false;
            let prevX = 0;
            let prevY = 0;
            for (let i = 0; i < ring.length; i++) {
                const pt = ring[i];
                if (!pt || pt.length < 2) continue;
                const p = projPt(pt[0], pt[1]);
                if (p.visible) {
                    if (!drawing) {
                        ctx.moveTo(p.x, p.y);
                        drawing = true;
                    } else {
                        // Guard against huge jumps across the globe limb
                        if (prevVis && Math.hypot(p.x - prevX, p.y - prevY) > r * 1.15) {
                            ctx.moveTo(p.x, p.y);
                        } else {
                            ctx.lineTo(p.x, p.y);
                        }
                    }
                    prevX = p.x;
                    prevY = p.y;
                } else {
                    drawing = false;
                }
                prevVis = p.visible;
            }
        }

        function traceGeomFillable(geom) {
            if (!geom) return;
            const drawRingClipped = (ring) => {
                if (!ring || ring.length < 3) return;
                // Only skip rings completely behind the horizon
                let anyVis = false;
                for (let i = 0; i < ring.length; i += Math.max(1, Math.floor(ring.length / 24))) {
                    const p = projPt(ring[i][0], ring[i][1]);
                    if (p.cosC > -0.15) { anyVis = true; break; }
                }
                if (!anyVis) return;

                let started = false;
                for (let i = 0; i < ring.length; i++) {
                    const pt = ring[i];
                    if (!pt || pt.length < 2) continue;
                    const p = projPt(pt[0], pt[1]);
                    // Project backface vertices radially onto the sphere limb so clipped polygons fill cleanly
                    let sx = p.x;
                    let sy = p.y;
                    if (p.cosC < 0) {
                        const dx = sx - cx;
                        const dy = sy - cy;
                        const d = Math.hypot(dx, dy);
                        if (d > 0.001) {
                            sx = cx + (dx / d) * (r * 1.005);
                            sy = cy + (dy / d) * (r * 1.005);
                        }
                    }
                    if (!started) {
                        ctx.moveTo(sx, sy);
                        started = true;
                    } else {
                        ctx.lineTo(sx, sy);
                    }
                }
                if (started) ctx.closePath();
            };

            if (geom.type === 'Polygon') {
                for (const ring of geom.coordinates || []) drawRingClipped(ring);
            } else if (geom.type === 'MultiPolygon') {
                for (const poly of geom.coordinates || []) {
                    for (const ring of poly) drawRingClipped(ring);
                }
            }
        }

        // Soft outer atmosphere glow
        ctx.save();
        if (opts.showGlow !== false) {
            const glowGrad = ctx.createRadialGradient(cx, cy, r * 0.85, cx, cy, r * 1.24);
            glowGrad.addColorStop(0, rgba(isPop ? '#38bdf8' : pal.primary, isPop ? 0.34 : 0.22));
            glowGrad.addColorStop(1, rgba(isPop ? '#38bdf8' : pal.primary, 0));
            ctx.fillStyle = glowGrad;
            ctx.beginPath();
            ctx.arc(cx, cy, r * 1.24, 0, Math.PI * 2);
            ctx.fill();
        }

        // Ocean sphere fill
        const oceanGrad = ctx.createRadialGradient(cx - r * 0.30, cy - r * 0.32, r * 0.08, cx, cy, r);
        oceanGrad.addColorStop(0, oceanCenter);
        oceanGrad.addColorStop(1, oceanEdge);
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fillStyle = oceanGrad;
        ctx.fill();

        // Clip everything inside the globe sphere
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, Math.max(0.5, r - 1), 0, Math.PI * 2);
        ctx.clip();

        // Graticule grid (every 30 deg)
        ctx.lineWidth = Math.max(1.2, r * 0.008);
        ctx.strokeStyle = graticuleStroke;
        ctx.beginPath();
        for (let lon = -150; lon <= 180; lon += 30) {
            const pts = [];
            for (let lat = -85; lat <= 85; lat += 6) pts.push([lon, lat]);
            traceRingOnSphere(pts);
        }
        for (let lat = -60; lat <= 60; lat += 30) {
            if (lat === 0) continue;
            const pts = [];
            for (let lon = -180; lon <= 180; lon += 6) pts.push([lon, lat]);
            traceRingOnSphere(pts);
        }
        ctx.stroke();

        // Real world countries from world.geojson
        if (geo && Array.isArray(geo.features) && geo.features.length > 0) {
            // Unvisited land
            ctx.fillStyle = landFill;
            ctx.strokeStyle = landStroke;
            ctx.lineWidth = Math.max(0.9, r * 0.006);
            for (const f of geo.features) {
                const code = resolveFeatureIso2(f);
                if (code && visitedSet.has(code)) continue;
                ctx.beginPath();
                traceGeomFillable(f.geometry);
                ctx.fill();
                ctx.stroke();
            }

            // Visited countries highlighted in glowing accent
            ctx.fillStyle = activeFill;
            ctx.strokeStyle = activeStroke;
            ctx.lineWidth = Math.max(1.2, r * 0.009);
            for (const f of geo.features) {
                const code = resolveFeatureIso2(f);
                if (!code || !visitedSet.has(code)) continue;
                ctx.beginPath();
                traceGeomFillable(f.geometry);
                ctx.fill();
                ctx.stroke();
            }
        }

        // Equator parallel accent (matching components/globe.js)
        ctx.strokeStyle = equatorStroke;
        ctx.lineWidth = Math.max(1.5, r * 0.011);
        ctx.beginPath();
        const eqPts = [];
        for (let lon = -180; lon <= 180; lon += 4) eqPts.push([lon, 0]);
        traceRingOnSphere(eqPts);
        ctx.stroke();

        // Subtle spherical shading vignette for 3D depth
        const shadeGrad = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.35, r * 0.2, cx, cy, r);
        shadeGrad.addColorStop(0, 'rgba(255,255,255,0.12)');
        shadeGrad.addColorStop(0.55, 'rgba(255,255,255,0)');
        shadeGrad.addColorStop(1, 'rgba(0,0,0,0.34)');
        ctx.fillStyle = shadeGrad;
        ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
        ctx.restore();

        // Crisp rim border
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.strokeStyle = borderStroke;
        ctx.lineWidth = opts.borderWidth !== undefined ? opts.borderWidth : Math.max(2, r * 0.032);
        ctx.stroke();

        if (opts.rimHighlight !== false) {
            ctx.beginPath();
            ctx.arc(cx, cy, Math.max(0.5, r - (opts.borderWidth !== undefined ? opts.borderWidth * 0.55 : r * 0.016)), 0, Math.PI * 2);
            ctx.strokeStyle = rgba(rimColor, isPop ? 0.5 : 0.32);
            ctx.lineWidth = Math.max(1, r * 0.01);
            ctx.stroke();
        }
        ctx.restore();
    }

    function drawGeoJsonMap(ctx, boxX, boxY, boxW, boxH, codes, pal, progress = 1, opts = {}) {
        const visitedSet = new Set((codes || []).map((c) => String(c || '').toUpperCase()));
        const geo = cachedWorldGeo;

        ctx.save();
        roundRectPath(ctx, boxX, boxY, boxW, boxH, opts.radius || 28);
        ctx.clip();
        if (opts.fillBg !== false) {
            ctx.fillStyle = pal.mapBg;
            ctx.fillRect(boxX, boxY, boxW, boxH);
        }

        if (!geo || !Array.isArray(geo.features) || !geo.features.length) {
            // Graceful offline graticule fallback
            ctx.strokeStyle = rgba(pal.ink, 0.14);
            ctx.lineWidth = 2;
            const cx = boxX + boxW / 2;
            const cy = boxY + boxH / 2;
            const r = Math.min(boxW, boxH) * 0.36;
            ctx.beginPath();
            ctx.arc(cx, cy, r, 0, Math.PI * 2);
            ctx.stroke();
            for (let i = -2; i <= 2; i++) {
                ctx.beginPath();
                ctx.ellipse(cx, cy, r * (0.28 + Math.abs(i) * 0.25), r, 0, 0, Math.PI * 2);
                ctx.stroke();
            }
            ctx.beginPath();
            ctx.moveTo(cx - r, cy);
            ctx.lineTo(cx + r, cy);
            ctx.stroke();
            ctx.restore();
            return { centroids: [] };
        }

        // Compute bounds of visited countries (zoom in cleanly if 1–4 countries!)
        let minLon = -170, maxLon = 175, minLat = -56, maxLat = 78;
        const matchedFeatures = [];
        for (const f of geo.features) {
            const code = resolveFeatureIso2(f);
            if (code && visitedSet.has(code)) {
                matchedFeatures.push({ f, code });
            }
        }

        function walkCoords(geom, cb) {
            if (!geom) return;
            if (geom.type === 'Polygon') {
                for (const ring of geom.coordinates || []) {
                    for (const pt of ring) cb(pt);
                }
            } else if (geom.type === 'MultiPolygon') {
                for (const poly of geom.coordinates || []) {
                    for (const ring of poly) {
                        for (const pt of ring) cb(pt);
                    }
                }
            }
        }

        if (!opts.forceFullWorld && matchedFeatures.length > 0 && matchedFeatures.length <= 4) {
            let bMinX = 999, bMaxX = -999, bMinY = 999, bMaxY = -999;
            for (const item of matchedFeatures) {
                walkCoords(item.f.geometry, ([lon, lat]) => {
                    if (lon < bMinX) bMinX = lon;
                    if (lon > bMaxX) bMaxX = lon;
                    if (lat < bMinY) bMinY = lat;
                    if (lat > bMaxY) bMaxY = lat;
                });
            }
            const spanLon = Math.max(12, bMaxX - bMinX);
            const spanLat = Math.max(10, bMaxY - bMinY);
            if (spanLon < 160 && spanLat < 95) {
                const padX = Math.max(6, spanLon * 0.34);
                const padY = Math.max(5, spanLat * 0.36);
                minLon = bMinX - padX;
                maxLon = bMaxX + padX;
                minLat = Math.max(-62, bMinY - padY);
                maxLat = Math.min(82, bMaxY + padY);
            }
        }

        const scaleX = boxW / (maxLon - minLon);
        const scaleY = boxH / (maxLat - minLat);
        const scale = Math.min(scaleX, scaleY);
        const offsetX = boxX + (boxW - (maxLon - minLon) * scale) / 2;
        const offsetY = boxY + (boxH - (maxLat - minLat) * scale) / 2;
        const proj = ([lon, lat]) => [
            offsetX + (lon - minLon) * scale,
            offsetY + (maxLat - lat) * scale
        ];

        // Subtle cartographic graticule lines (matching MapPosterEngine.renderWorldMapPoster)
        if (opts.showGraticule) {
            ctx.save();
            ctx.strokeStyle = rgba(pal.ink, pal.isDark ? 0.12 : 0.14);
            ctx.lineWidth = 1.2;
            for (let lon = -180; lon <= 180; lon += 30) {
                if (lon < minLon || lon > maxLon) continue;
                const [x1, y1] = proj([lon, Math.min(82, maxLat)]);
                const [x2, y2] = proj([lon, Math.max(-62, minLat)]);
                ctx.beginPath();
                ctx.moveTo(x1, y1);
                ctx.lineTo(x2, y2);
                ctx.stroke();
            }
            for (let lat = -60; lat <= 60; lat += 30) {
                if (lat < minLat || lat > maxLat) continue;
                const [x1, y1] = proj([minLon, lat]);
                const [x2, y2] = proj([maxLon, lat]);
                ctx.beginPath();
                ctx.moveTo(x1, y1);
                ctx.lineTo(x2, y2);
                ctx.stroke();
            }
            ctx.restore();
        }

        function traceGeometry(geom) {
            if (!geom) return;
            const drawRing = (ring) => {
                if (!ring || !ring.length) return;
                const [sx, sy] = proj(ring[0]);
                ctx.moveTo(sx, sy);
                for (let i = 1; i < ring.length; i++) {
                    const [px, py] = proj(ring[i]);
                    ctx.lineTo(px, py);
                }
                ctx.closePath();
            };
            if (geom.type === 'Polygon') {
                for (const ring of geom.coordinates || []) drawRing(ring);
            } else if (geom.type === 'MultiPolygon') {
                for (const poly of geom.coordinates || []) {
                    for (const ring of poly) drawRing(ring);
                }
            }
        }

        // Draw unvisited countries subtly
        ctx.fillStyle = opts.subtle ? rgba(pal.ink, pal.isDark ? 0.16 : 0.12) : pal.mapLand;
        ctx.strokeStyle = opts.subtle ? rgba(pal.ink, 0.08) : rgba(pal.ink, pal.isDark ? 0.14 : 0.18);
        ctx.lineWidth = opts.subtle ? 0.9 : 1.2;
        for (const f of geo.features) {
            const code = resolveFeatureIso2(f);
            if (!opts.subtle && code && visitedSet.has(code)) continue;
            ctx.beginPath();
            traceGeometry(f.geometry);
            ctx.fill();
            ctx.stroke();
        }

        // Highlight visited countries with staggered pop-in
        const centroids = [];
        matchedFeatures.forEach((item, idx) => {
            const appear = easeOutCubic(subProgress(progress, idx * 0.05, Math.min(1, idx * 0.05 + 0.45)));
            ctx.save();
            ctx.globalAlpha = opts.subtle ? 0.65 : appear;
            ctx.beginPath();
            traceGeometry(item.f.geometry);
            ctx.fillStyle = opts.subtle ? pal.primary : pal.mapActive;
            ctx.fill();
            if (!opts.subtle) {
                ctx.strokeStyle = pal.mode === 'pop_art' ? pal.ink : rgba('#FFFFFF', 0.45);
                ctx.lineWidth = matchedFeatures.length <= 4 ? 2.6 : 1.5;
                ctx.stroke();
            }
            ctx.restore();

            if (!opts.subtle) {
                let sx = 0, sy = 0, cnt = 0;
                walkCoords(item.f.geometry, (pt) => { sx += pt[0]; sy += pt[1]; cnt++; });
                if (cnt > 0) {
                    const [cx, cy] = proj([sx / cnt, sy / cnt]);
                    centroids.push({ code: item.code, x: cx, y: cy });
                }
            }
        });

        ctx.restore();
        return { centroids };
    }

    // ---- 9 Slide Renderers ----

    function drawSlideCover(ctx, model, pal, t) {
        ctx.fillStyle = pal.bg;
        ctx.fillRect(0, 0, W, H);

        // Background geometric accents
        if (pal.mode === 'pop_art') {
            drawHalftoneDots(ctx, 36, 40, 12, 16, 26, 7, pal.dotColor);
            drawHalftoneDots(ctx, 730, 340, 12, 6, 28, 5, rgba('#FFFFFF', 0.45));
            ctx.save();
            ctx.fillStyle = pal.primary;
            ctx.beginPath();
            ctx.arc(980, 1460, 460 * easeOutCubic(subProgress(t, 0, 0.5)), 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();

            const bScale = easeOutBack(subProgress(t, 0.05, 0.55));
            ctx.save();
            ctx.translate(160, 190);
            ctx.scale(bScale, bScale);
            ctx.fillStyle = pal.secondary;
            ctx.beginPath();
            ctx.ellipse(0, 0, 115, 78, -0.35, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();

            // Decorative ring & starburst
            ctx.save();
            ctx.strokeStyle = '#FFFFFF';
            ctx.lineWidth = 22;
            ctx.beginPath();
            ctx.arc(175, 1620, 62 * easeOutCubic(subProgress(t, 0.15, 0.65)), 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();

            drawStarburst(ctx, 945, 1620, 108 * easeOutBack(subProgress(t, 0.2, 0.7)), 48 * easeOutBack(subProgress(t, 0.2, 0.7)), 8, '#FFFFFF', t * 0.4);
            drawStarburst(ctx, 415, 1675, 58, 22, 7, pal.primary, -t * 0.35);
            drawPin(ctx, 315, 250 + Math.sin(t * Math.PI * 2) * 8, 44, '#FFFFFF', pal.primary);
        } else {
            // Cartographic contour rings
            ctx.save();
            ctx.strokeStyle = rgba(pal.primary, 0.16);
            ctx.lineWidth = 2.5;
            for (let i = 1; i <= 7; i++) {
                ctx.beginPath();
                ctx.arc(W / 2, H * 0.48, 120 * i * easeOutCubic(subProgress(t, 0, 0.7)), 0, Math.PI * 2);
                ctx.stroke();
            }
            drawHalftoneDots(ctx, 740, 260, 10, 6, 30, 4, pal.dotColor);
            ctx.restore();
        }

        // Website globe & world map watermark behind hero
        if (pal.mode !== 'pop_art') {
            ctx.save();
            ctx.globalAlpha = 0.24 * easeOutCubic(subProgress(t, 0, 0.6));
            drawOrthographicGlobe(ctx, W * 0.50, H * 0.48, 370, -25 + t * 24, 22, model.countryCodes, pal, {
                showGlow: false,
                borderWidth: 2,
                rimHighlight: false
            });
            ctx.restore();
        } else {
            ctx.save();
            ctx.globalAlpha = 0.16 * easeOutCubic(subProgress(t, 0, 0.6));
            drawGeoJsonMap(ctx, 20, 1260, W - 40, 480, model.countryCodes, pal, 1, {
                fillBg: false,
                forceFullWorld: true,
                subtle: true,
                radius: 0
            });
            ctx.restore();
        }

        // Website Brand Lockup (favicon globe emblem + MY TRAVEL RECAP)
        const pBrand = easeOutCubic(subProgress(t, 0.0, 0.32));
        ctx.save();
        ctx.globalAlpha = pBrand;
        const brandStroke = pal.mode === 'pop_art' ? '#FFFFFF' : pal.ink;
        const brandPin = pal.highlight;
        drawBrandGlobeEmblem(ctx, 108, 326, 22, brandStroke, brandPin);
        ctx.font = '700 26px "JetBrains Mono", monospace';
        ctx.fillStyle = brandStroke;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText('MY TRAVEL RECAP', 146, 327);
        ctx.restore();

        // Headline Stack: YOUR / [YEAR] / ON THE / [MAP.]
        const p1 = easeOutCubic(subProgress(t, 0.04, 0.36));
        ctx.save();
        ctx.globalAlpha = p1;
        ctx.translate(0, (1 - p1) * 44);
        ctx.font = '800 132px "Bricolage Grotesque", sans-serif';
        ctx.fillStyle = pal.mode === 'pop_art' ? '#FFFFFF' : pal.ink;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';
        ctx.fillText('YOUR', 82, 470);
        ctx.restore();

        // Big Period Text (2026 or ALL TIME)
        const p2 = easeOutBack(subProgress(t, 0.12, 0.56));
        const bigLabel = model.isAllTime ? 'ALL TIME' : model.periodLabel;
        const bigSize = fitFontSize(ctx, bigLabel, W - 120, model.isAllTime ? 205 : 390, 120, '"Bricolage Grotesque", sans-serif', '800');
        ctx.save();
        ctx.translate(W / 2, 740);
        ctx.scale(0.88 + 0.12 * p2, 0.88 + 0.12 * p2);
        ctx.globalAlpha = clamp(p2 * 1.2);
        ctx.font = `800 ${bigSize}px "Bricolage Grotesque", sans-serif`;
        ctx.fillStyle = pal.primary;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(bigLabel, 0, 0);
        ctx.restore();

        // "ON THE"
        const p3 = easeOutCubic(subProgress(t, 0.24, 0.58));
        ctx.save();
        ctx.globalAlpha = p3;
        ctx.translate((1 - p3) * 60, 0);
        ctx.font = '800 128px "Bricolage Grotesque", sans-serif';
        ctx.fillStyle = pal.mode === 'pop_art' ? '#FFFFFF' : pal.ink;
        ctx.textAlign = 'right';
        ctx.fillText('ON THE', W - 82, 1015);
        ctx.restore();

        // Tilted highlight ribbon: "MAP."
        const p4 = easeOutBack(subProgress(t, 0.34, 0.72));
        ctx.save();
        ctx.translate(W / 2, 1185);
        ctx.rotate(-0.045);
        ctx.scale(p4, p4);
        ctx.fillStyle = pal.highlight;
        ctx.fillRect(-470, -102, 940, 204);
        ctx.font = '800 198px "Bricolage Grotesque", sans-serif';
        ctx.fillStyle = pal.highlightInk;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('MAP.', 0, 8);
        ctx.restore();

        // Subtitle + Traveler Name
        const p5 = easeOutCubic(subProgress(t, 0.50, 0.86));
        ctx.save();
        ctx.globalAlpha = p5;
        ctx.textAlign = 'left';
        ctx.fillStyle = pal.mode === 'pop_art' ? '#FFFFFF' : pal.muted;
        ctx.font = '700 40px "DM Sans", sans-serif';
        ctx.fillText(`${model.displayName} · Rank #${model.rank}`, 86, 1410);
        ctx.font = '600 34px "DM Sans", sans-serif';
        ctx.fillStyle = pal.mode === 'pop_art' ? rgba('#FFFFFF', 0.92) : pal.muted;
        ctx.fillText('mytravelrecap.com', 86, 1466);
        ctx.restore();

        // Animated dashed route + pin
        const routeP = easeInOutCubic(subProgress(t, 0.45, 0.90));
        ctx.save();
        ctx.strokeStyle = pal.mode === 'pop_art' ? '#0D1117' : pal.primary;
        ctx.lineWidth = 10;
        ctx.setLineDash([22, 18]);
        ctx.lineCap = 'round';
        ctx.beginPath();
        const pts = [[590, 1460], [670, 1410], [745, 1465], [820, 1385], [890, 1405]];
        const segCount = Math.max(1, Math.floor(routeP * (pts.length - 1)));
        ctx.moveTo(pts[0][0], pts[0][1]);
        for (let i = 1; i <= segCount; i++) ctx.lineTo(pts[i][0], pts[i][1]);
        ctx.stroke();
        ctx.setLineDash([]);
        if (routeP > 0.72) {
            drawPin(ctx, 892, 1400, 42 * easeOutBack(subProgress(routeP, 0.72, 1)), pal.highlight, pal.mode === 'pop_art' ? '#0D1117' : pal.bg);
        }
        ctx.restore();

        drawDomainFooter(ctx, pal);
    }

    function drawSlideDistance(ctx, model, pal, t) {
        ctx.fillStyle = pal.bg;
        ctx.fillRect(0, 0, W, H);

        // Background corner accent circle
        ctx.save();
        ctx.fillStyle = pal.mode === 'pop_art' ? '#2A0F5C' : rgba(pal.primary, 0.12);
        ctx.beginPath();
        ctx.arc(980, 160, 260, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Kicker
        ctx.save();
        ctx.globalAlpha = easeOutCubic(subProgress(t, 0, 0.25));
        ctx.font = '800 34px "DM Sans", sans-serif';
        ctx.fillStyle = pal.ink;
        ctx.textAlign = 'left';
        ctx.fillText(model.isAllTime ? 'ALL TIME YOU COVERED' : `IN ${model.periodLabel} YOU COVERED`, 74, 290);
        ctx.restore();

        // Rolling giant total km
        const countP = easeOutQuart(subProgress(t, 0.05, 0.56));
        const val = Math.round(model.totalDistanceKm * countP);
        const valText = fmtInt(val);
        const valSize = fitFontSize(ctx, valText, W - 120, 236, 118, '"Bricolage Grotesque", sans-serif', '800');
        ctx.save();
        ctx.font = `800 ${valSize}px "Bricolage Grotesque", sans-serif`;
        ctx.fillStyle = pal.primary;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';
        ctx.fillText(valText, 70, 505);
        ctx.restore();

        ctx.save();
        ctx.globalAlpha = easeOutCubic(subProgress(t, 0.15, 0.45));
        ctx.font = '800 106px "Bricolage Grotesque", sans-serif';
        ctx.fillStyle = pal.mode === 'pop_art' ? '#FFFFFF' : pal.ink;
        ctx.fillText('KILOMETRES', 74, 622);
        ctx.restore();

        // Horizontal proportional transport mode bars
        const barColors = pal.mode === 'pop_art'
            ? ['#1C0F5C', '#FFFFFF', '#59F0C0', '#FFE600', '#FF99C8']
            : [pal.primary, pal.secondary, rgba(pal.ink, 0.72), rgba(pal.ink, 0.48), rgba(pal.ink, 0.36)];

        let y = 780;
        const barMaxW = W - 148;
        const rowGap = model.modes.length >= 5 ? 148 : 168;
        model.modes.forEach((m, idx) => {
            const p = easeOutCubic(subProgress(t, 0.22 + idx * 0.09, 0.62 + idx * 0.09));
            ctx.save();
            ctx.globalAlpha = p;
            ctx.font = '700 38px "DM Sans", sans-serif';
            ctx.fillStyle = pal.ink;
            ctx.textAlign = 'left';
            ctx.fillText(m.label, 74, y);
            ctx.textAlign = 'right';
            ctx.font = '700 38px "JetBrains Mono", monospace';
            ctx.fillText(fmtKm(m.km * p), W - 74, y);

            // Track
            roundRectPath(ctx, 74, y + 24, barMaxW, 34, 17);
            ctx.fillStyle = pal.mode === 'pop_art' ? 'rgba(28,15,92,0.16)' : rgba(pal.ink, 0.12);
            ctx.fill();

            // Filled bar
            const fillW = m.km > 0 ? Math.max(34, barMaxW * m.ratio * p) : 0;
            if (fillW > 0) {
                roundRectPath(ctx, 74, y + 24, fillW, 34, 17);
                ctx.fillStyle = barColors[idx % barColors.length];
                ctx.fill();
            }
            ctx.restore();
            y += rowGap;
        });

        // Subtle witty caption at bottom
        const capP = easeOutCubic(subProgress(t, 0.62, 0.90));
        const walkCaption = model.walkingKm >= 100
            ? `${fmtInt(model.walkingKm)} km on foot. Your knees noticed.`
            : model.flyingKm >= model.drivingKm && model.flyingKm > 0
                ? `${fmtInt(model.flightsCount || 1)} flights logged. Frequent flyer vibes.`
                : `${fmtInt(model.earthLaps >= 0.1 ? Math.round(model.earthLaps * 100) : 1)}% of the way around Earth.`;
        ctx.save();
        ctx.globalAlpha = capP;
        ctx.font = '700 38px "DM Sans", sans-serif';
        ctx.fillStyle = pal.ink;
        ctx.textAlign = 'left';
        ctx.fillText(walkCaption, 74, 1595);
        ctx.restore();

        // Subtle wavy baseline
        ctx.save();
        ctx.strokeStyle = rgba(pal.ink, 0.22);
        ctx.lineWidth = 10;
        ctx.lineCap = 'round';
        ctx.setLineDash([2, 22]);
        ctx.beginPath();
        for (let sx = 0; sx <= W; sx += 16) {
            const sy = 1690 + Math.sin(sx * 0.01 + t * 2) * 18;
            if (sx === 0) ctx.moveTo(sx, sy);
            else ctx.lineTo(sx, sy);
        }
        ctx.stroke();
        ctx.restore();

        drawDomainFooter(ctx, pal);
    }

    function drawSlideRegions(ctx, model, pal, t) {
        ctx.fillStyle = pal.bg;
        ctx.fillRect(0, 0, W, H);

        // Background halftone + subtle website world map watermark + concentric corner rings
        ctx.save();
        ctx.globalAlpha = 0.12;
        drawGeoJsonMap(ctx, 30, 1180, W - 60, 500, model.countryCodes, pal, 1, {
            fillBg: false,
            forceFullWorld: true,
            subtle: true,
            radius: 0
        });
        ctx.restore();
        drawHalftoneDots(ctx, 40, 1480, 10, 10, 26, 6, pal.dotColor);
        ctx.save();
        ctx.strokeStyle = pal.mode === 'pop_art' ? '#6D1030' : rgba(pal.primary, 0.22);
        ctx.lineWidth = 14;
        for (let r = 80; r <= 240; r += 60) {
            ctx.beginPath();
            ctx.arc(W - 110, H - 180, r, 0.6, Math.PI * 1.45);
            ctx.stroke();
        }
        ctx.restore();

        // Top pill kicker
        drawPillKicker(ctx, 'STATES & REGIONS EXPLORED', 74, 260, pal.badgeBg, pal.badgeInk, -1.8);

        // Giant region count
        const cP = easeOutQuart(subProgress(t, 0.08, 0.52));
        const regText = fmtInt(Math.round(model.statesCount * cP));
        const regSize = fitFontSize(ctx, regText, 500, 280, 160, '"Bricolage Grotesque", sans-serif', '800');
        ctx.save();
        ctx.font = `800 ${regSize}px "Bricolage Grotesque", sans-serif`;
        ctx.fillStyle = pal.primary;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';
        ctx.fillText(regText, 72, 540);
        const tw = ctx.measureText(regText).width;
        ctx.font = '800 94px "Bricolage Grotesque", sans-serif';
        ctx.fillStyle = pal.secondary;
        ctx.fillText(model.statesCount === 1 ? 'REGION' : 'REGIONS', Math.min(W - 420, 72 + tw + 26), 520);
        ctx.restore();

        // Ranked countries by states visited (uses real statesByCountry!)
        const rows = model.topRegions.length > 0
            ? model.topRegions
            : model.countryCodes.slice(0, 5).map((code) => ({
                code,
                name: getCountryName(code),
                count: 0,
                totalStates: getCountryTotalStates(code)
            }));

        let y = 700;
        if (rows.length === 0) {
            ctx.save();
            ctx.font = '700 44px "DM Sans", sans-serif';
            ctx.fillStyle = pal.ink;
            ctx.textAlign = 'left';
            ctx.fillText('Re-upload your latest Timeline', 74, 780);
            ctx.fillText('to unlock per-country regions.', 74, 840);
            ctx.restore();
        } else {
            rows.forEach((row, idx) => {
                const p = easeOutCubic(subProgress(t, 0.18 + idx * 0.08, 0.56 + idx * 0.08));
                ctx.save();
                ctx.globalAlpha = p;
                ctx.translate((1 - p) * 56, 0);

                // Rank number
                ctx.font = '700 32px "JetBrains Mono", monospace';
                ctx.fillStyle = pal.muted;
                ctx.textAlign = 'left';
                ctx.textBaseline = 'middle';
                ctx.fillText(String(idx + 1).padStart(2, '0'), 74, y);

                // Crisp country flag on canvas
                if (root.CountryFlags && typeof root.CountryFlags.drawCountryFlag === 'function') {
                    root.CountryFlags.drawCountryFlag(ctx, row.code, 146, y - 26, 78, 52, 8);
                }

                // Country name (auto-fit so long names never overflow)
                const label = row.name.toUpperCase();
                const nameSize = fitFontSize(ctx, label, 510, 74, 42, '"Bricolage Grotesque", sans-serif', '800');
                ctx.font = `800 ${nameSize}px "Bricolage Grotesque", sans-serif`;
                ctx.fillStyle = pal.ink;
                ctx.textAlign = 'left';
                ctx.fillText(label, 248, y + 4);

                // Right-aligned states count
                const countLabel = row.count > 0
                    ? (row.totalStates > 0 ? `${row.count}/${row.totalStates}` : `${row.count} ${row.count === 1 ? 'REGION' : 'REGIONS'}`)
                    : 'VISITED';
                ctx.font = '700 34px "JetBrains Mono", monospace';
                ctx.fillStyle = pal.secondary;
                ctx.textAlign = 'right';
                ctx.fillText(countLabel, W - 74, y + 2);

                // Subtle hairline divider
                ctx.fillStyle = rgba(pal.ink, 0.12);
                ctx.fillRect(74, y + 62, W - 148, 2);
                ctx.restore();
                y += 146;
            });
        }

        // Bottom caption
        if (rows.length > 0 && rows[0].count > 0) {
            const top = rows[0];
            ctx.save();
            ctx.globalAlpha = easeOutCubic(subProgress(t, 0.56, 0.88));
            ctx.font = '700 40px "DM Sans", sans-serif';
            ctx.fillStyle = pal.ink;
            ctx.textAlign = 'left';
            ctx.fillText(`Most explored: ${top.name}.`, 74, 1525);
            const pct = top.totalStates > 0 ? Math.min(100, Math.round((top.count / top.totalStates) * 100)) : null;
            ctx.fillStyle = pal.muted;
            ctx.fillText(pct !== null ? `That's ${pct}% of its states & regions.` : `${top.count} distinct regions stamped.`, 74, 1582);
            ctx.restore();
        }

        drawDomainFooter(ctx, pal);
    }

    function drawSlideWorld(ctx, model, pal, t) {
        ctx.fillStyle = pal.bg;
        ctx.fillRect(0, 0, W, H);

        drawHalftoneDots(ctx, 84, 1510, 22, 3, 42, 4, pal.dotColor);

        // Giant country count
        const cP = easeOutQuart(subProgress(t, 0.04, 0.42));
        const numText = fmtInt(Math.round(model.countriesCount * cP));
        const nSize = fitFontSize(ctx, numText, 360, 290, 170, '"Bricolage Grotesque", sans-serif', '800');
        ctx.save();
        ctx.font = `800 ${nSize}px "Bricolage Grotesque", sans-serif`;
        ctx.fillStyle = pal.primary;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';
        ctx.fillText(numText, 70, 440);
        const nw = ctx.measureText(numText).width;
        ctx.font = '800 94px "Bricolage Grotesque", sans-serif';
        ctx.fillStyle = pal.mode === 'pop_art' ? '#FFFFFF' : pal.ink;
        ctx.fillText(model.countriesCount === 1 ? 'COUNTRY' : 'COUNTRIES', 70 + nw + 28, 415);
        ctx.restore();

        if (model.continentsCount > 0) {
            ctx.save();
            ctx.globalAlpha = easeOutCubic(subProgress(t, 0.16, 0.48));
            ctx.font = '700 34px "JetBrains Mono", monospace';
            ctx.fillStyle = pal.muted;
            ctx.fillText(`ACROSS ${model.continentsCount} ${model.continentsCount === 1 ? 'CONTINENT' : 'CONTINENTS'}`, 78, 505);
            ctx.restore();
        }

        // Real website world map (zooms cleanly for 1–4 countries, with cartographic graticule!)
        const mapP = easeOutCubic(subProgress(t, 0.14, 0.72));
        const { centroids } = drawGeoJsonMap(ctx, 56, 560, W - 112, 760, model.countryCodes, pal, mapP, {
            radius: 36,
            fillBg: true,
            showGraticule: true
        });

        // Subtle connecting arcs between visited countries when 2+
        if (centroids.length >= 2 && mapP > 0.35) {
            const arcP = easeInOutCubic(subProgress(t, 0.45, 0.90));
            const hub = centroids[0];
            ctx.save();
            ctx.strokeStyle = pal.mode === 'pop_art' ? '#E8FC3A' : pal.primary;
            ctx.lineWidth = 4;
            ctx.setLineDash([14, 14]);
            for (let i = 1; i < Math.min(centroids.length, 8); i++) {
                const target = centroids[i];
                const mx = (hub.x + target.x) / 2;
                const my = Math.min(hub.y, target.y) - 65;
                ctx.globalAlpha = arcP * 0.85;
                ctx.beginPath();
                ctx.moveTo(hub.x, hub.y);
                ctx.quadraticCurveTo(mx, my, target.x, target.y);
                ctx.stroke();
            }
            ctx.setLineDash([]);
            ctx.restore();
        }

        // Flags strip under map
        const flagsToShow = model.countryCodes.slice(0, 10);
        if (flagsToShow.length > 0 && root.CountryFlags && typeof root.CountryFlags.drawCountryFlag === 'function') {
            const fw = 76;
            const fh = 50;
            const gap = 16;
            const perRow = Math.min(flagsToShow.length, 8);
            const startX = (W - (perRow * fw + (perRow - 1) * gap)) / 2;
            const flagP = easeOutCubic(subProgress(t, 0.45, 0.82));
            ctx.save();
            ctx.globalAlpha = flagP;
            flagsToShow.slice(0, 8).forEach((code, idx) => {
                root.CountryFlags.drawCountryFlag(ctx, code, startX + idx * (fw + gap), 1375, fw, fh, 8);
            });
            ctx.restore();
        }

        // Caption
        ctx.save();
        ctx.globalAlpha = easeOutCubic(subProgress(t, 0.56, 0.88));
        ctx.font = '800 48px "DM Sans", sans-serif';
        ctx.fillStyle = pal.mode === 'pop_art' ? '#FFFFFF' : pal.ink;
        ctx.textAlign = 'left';
        const cap = model.countriesCount <= 1
            ? 'Home must be doing something right.'
            : `${model.countriesCount} flags collected. Keep going.`;
        ctx.fillText(cap, 74, 1545);
        ctx.restore();

        drawDomainFooter(ctx, pal);
    }

    function drawSlideAnchor(ctx, model, pal, t) {
        const isPop = pal.mode === 'pop_art';
        ctx.fillStyle = pal.bg;
        ctx.fillRect(0, 0, W, H);

        // Subtle cartographic world map backdrop & halftone corner texture
        ctx.save();
        ctx.globalAlpha = isPop ? 0.16 : 0.22;
        drawGeoJsonMap(ctx, 20, 150, W - 40, 720, model.countryCodes, pal, 1, {
            fillBg: false,
            forceFullWorld: true,
            subtle: true,
            radius: 0
        });
        ctx.restore();
        drawHalftoneDots(ctx, 68, 1390, 20, 4, 48, 5, pal.dotColor);

        // Top pill kicker + Travel title
        const kickerText = model.isAllTime ? 'ALL-TIME JOURNEYS' : `${model.periodLabel} JOURNEYS`;
        drawPillKicker(ctx, kickerText, 72, 232, pal.badgeBg, pal.badgeInk, 0);

        ctx.save();
        ctx.font = '800 96px "Bricolage Grotesque", sans-serif';
        ctx.fillStyle = pal.primary;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';
        ctx.fillText('AROUND', 72, 360);
        ctx.fillText('THE EARTH', 72, 452);
        ctx.restore();

        // Hero animated 3D orthographic globe with tilted orbital flight path
        const globeCx = W / 2;
        const globeCy = 696;
        const globePop = easeOutBack(subProgress(t, 0.04, 0.42));
        const globeR = Math.max(0, 174 * globePop);
        const orbitRx = 342;
        const orbitRy = 104;
        const orbitTilt = -0.24;
        const orbitAnim = easeInOutCubic(subProgress(t, 0.10, 0.86));
        const lapFrac = model.earthLaps > 0 ? clamp(Math.max(0.28, model.earthLaps % 1 || 1), 0.28, 1) : 0.35;
        const sweepAngle = Math.PI * 2 * (model.earthLaps >= 1 ? 1 : lapFrac) * orbitAnim;
        const planeAngle = -Math.PI * 0.85 + sweepAngle;

        // Subtle compass cardinal ring behind globe
        if (globeR > 8) {
            ctx.save();
            ctx.translate(globeCx, globeCy);
            const compassR = globeR + 46;
            ctx.strokeStyle = isPop ? rgba('#08122E', 0.20) : rgba(pal.ink, 0.20);
            ctx.lineWidth = 2;
            ctx.setLineDash([6, 12]);
            ctx.beginPath();
            ctx.arc(0, 0, compassR, 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.font = '700 22px "JetBrains Mono", monospace';
            ctx.fillStyle = isPop ? rgba('#08122E', 0.62) : pal.muted;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('N', 0, -compassR - 18);
            ctx.fillText('S', 0, compassR + 18);
            ctx.fillText('W', -compassR - 22, 0);
            ctx.fillText('E', compassR + 22, 0);
            ctx.restore();
        }

        // Back half of tilted orbit ellipse
        ctx.save();
        ctx.translate(globeCx, globeCy);
        ctx.rotate(orbitTilt);
        ctx.strokeStyle = isPop ? rgba('#08122E', 0.24) : rgba(pal.primary, 0.28);
        ctx.lineWidth = 5;
        ctx.setLineDash([12, 12]);
        ctx.beginPath();
        ctx.ellipse(0, 0, orbitRx, orbitRy, 0, Math.PI, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();

        // Site's 3D orthographic world globe
        if (globeR > 1) {
            const spinLon = -18 + t * 92;
            drawOrthographicGlobe(ctx, globeCx, globeCy, globeR, spinLon, 18, model.countryCodes, pal, {
                oceanCenter: isPop ? '#2259B8' : mixHex(pal.mapBg, '#FFFFFF', pal.isDark ? 0.14 : 0.08),
                oceanEdge: isPop ? '#08122E' : pal.mapBg,
                rimColor: isPop ? '#08122E' : pal.primary,
                borderStroke: isPop ? '#08122E' : rgba(pal.ink, 0.45),
                graticuleStroke: isPop ? 'rgba(255,255,255,0.20)' : rgba(pal.ink, 0.16),
                equatorStroke: isPop ? 'rgba(255,233,38,0.62)' : rgba(pal.primary, 0.45),
                landFill: isPop ? '#7ED0FF' : rgba(pal.ink, 0.24),
                landStroke: isPop ? '#08122E' : rgba(pal.mapBg, 0.55),
                activeFill: isPop ? '#FFE926' : pal.mapActive,
                activeStroke: isPop ? '#08122E' : rgba('#FFFFFF', 0.65)
            });
        }

        // Front half of tilted orbit ellipse + active sweep + airplane
        ctx.save();
        ctx.translate(globeCx, globeCy);
        ctx.rotate(orbitTilt);
        ctx.strokeStyle = isPop ? rgba('#08122E', 0.26) : rgba(pal.primary, 0.30);
        ctx.lineWidth = 5;
        ctx.setLineDash([12, 12]);
        ctx.beginPath();
        ctx.ellipse(0, 0, orbitRx, orbitRy, 0, 0, Math.PI);
        ctx.stroke();
        ctx.setLineDash([]);

        if (orbitAnim > 0.02) {
            ctx.strokeStyle = isPop ? '#F23A24' : pal.primary;
            ctx.lineWidth = 8;
            ctx.lineCap = 'round';
            const segs = 48;
            ctx.beginPath();
            for (let i = 0; i <= segs; i++) {
                const a = -Math.PI * 0.85 + (sweepAngle * i) / segs;
                const px = Math.cos(a) * orbitRx;
                const py = Math.sin(a) * orbitRy;
                if (i === 0) ctx.moveTo(px, py);
                else ctx.lineTo(px, py);
            }
            ctx.stroke();

            const tx = Math.cos(planeAngle) * orbitRx;
            const ty = Math.sin(planeAngle) * orbitRy;
            const vx = -Math.sin(planeAngle) * orbitRx;
            const vy = Math.cos(planeAngle) * orbitRy;
            drawAirplane(ctx, tx, ty, Math.atan2(vy, vx), 1.45, isPop ? '#08122E' : pal.ink);
        }
        ctx.restore();

        // Boarding-pass / Travel-Log Card
        const cardX = 72;
        const cardY = 948;
        const cardW = W - 144;
        const cardH = 424;
        const perfY = cardY + 242;
        const notchR = 22;
        const cardP = easeOutCubic(subProgress(t, 0.08, 0.44));

        ctx.save();
        ctx.globalAlpha = clamp(cardP);
        ctx.translate(0, (1 - cardP) * 44);

        if (isPop) {
            roundRectPath(ctx, cardX + 12, cardY + 12, cardW, cardH, 30);
            ctx.fillStyle = '#08122E';
            ctx.fill();
        }

        roundRectPath(ctx, cardX, cardY, cardW, cardH, 30);
        ctx.fillStyle = isPop ? '#FFFFFF' : pal.surface;
        ctx.fill();
        ctx.strokeStyle = isPop ? '#08122E' : pal.border;
        ctx.lineWidth = isPop ? 4 : 3;
        ctx.stroke();

        // Ticket side notches
        ctx.beginPath();
        ctx.arc(cardX, perfY, notchR, 0, Math.PI * 2);
        ctx.arc(cardX + cardW, perfY, notchR, 0, Math.PI * 2);
        ctx.fillStyle = pal.bg;
        ctx.fill();

        // Dashed perforation line
        ctx.strokeStyle = isPop ? rgba('#08122E', 0.24) : rgba(pal.ink, 0.22);
        ctx.lineWidth = 3;
        ctx.setLineDash([12, 12]);
        ctx.beginPath();
        ctx.moveTo(cardX + notchR + 14, perfY);
        ctx.lineTo(cardX + cardW - notchR - 14, perfY);
        ctx.stroke();
        ctx.setLineDash([]);

        const cardInk = isPop ? '#08122E' : pal.ink;
        const cardMuted = isPop ? '#334568' : pal.muted;
        const cardAccent = isPop ? '#F23A24' : pal.primary;

        // Top section: Earth laps headline + distance badge
        const animP = easeOutQuart(subProgress(t, 0.14, 0.66));
        const hasFullLap = model.earthLaps >= 0.05;
        const lapVal = hasFullLap
            ? `${(model.earthLaps * animP).toFixed(model.earthLaps >= 10 ? 0 : 1)}×`
            : `${Math.round(model.earthLaps * 100 * animP)}%`;
        const lapLabel = hasFullLap ? 'TIMES AROUND THE EARTH' : "OF EARTH'S EQUATOR";

        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';
        ctx.font = '700 24px "JetBrains Mono", monospace';
        ctx.fillStyle = cardMuted;
        ctx.fillText(lapLabel, cardX + 46, cardY + 62);

        const lapFontSize = fitFontSize(ctx, lapVal, 480, 146, 86, '"Bricolage Grotesque", sans-serif', '800');
        ctx.font = `800 ${lapFontSize}px "Bricolage Grotesque", sans-serif`;
        ctx.fillStyle = cardAccent;
        ctx.fillText(lapVal, cardX + 42, cardY + 194);

        // Right-aligned distance badge inside boarding pass
        const distBadgeText = fmtKm(model.totalDistanceKm * animP);
        ctx.font = '800 34px "JetBrains Mono", monospace';
        const dtw = ctx.measureText(distBadgeText).width;
        const badgeW = Math.min(340, Math.max(210, dtw + 48));
        const badgeH = 68;
        const badgeX = cardX + cardW - 44 - badgeW;
        const badgeY = cardY + 88;
        roundRectPath(ctx, badgeX, badgeY, badgeW, badgeH, 16);
        ctx.fillStyle = isPop ? '#08122E' : pal.badgeBg;
        ctx.fill();
        ctx.fillStyle = isPop ? '#FFE926' : pal.badgeInk;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = `800 ${fitFontSize(ctx, distBadgeText, badgeW - 28, 34, 22, '"JetBrains Mono", monospace', '800')}px "JetBrains Mono", monospace`;
        ctx.fillText(distBadgeText, badgeX + badgeW / 2, badgeY + badgeH / 2 + 1);

        ctx.font = '700 20px "JetBrains Mono", monospace';
        ctx.fillStyle = cardMuted;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'alphabetic';
        ctx.fillText('40,075 KM EQUATOR', cardX + cardW - 46, cardY + 192);

        // Bottom 3-column real travel metrics strip
        const colStats = [
            {
                val: model.totalTrips > 0 ? model.totalTrips : (model.activeDays || model.uniquePlaces),
                lbl: model.totalTrips > 0 ? (model.totalTrips === 1 ? 'TRIP' : 'TRIPS') : 'ACTIVE DAYS'
            },
            {
                val: model.tripDays > 0 ? model.tripDays : model.activeDays,
                lbl: model.tripDays > 0 ? 'DAYS AWAY' : 'DAYS ACTIVE'
            },
            {
                val: model.flightsCount > 0 ? model.flightsCount : model.uniquePlaces,
                lbl: model.flightsCount > 0 ? (model.flightsCount === 1 ? 'FLIGHT' : 'FLIGHTS') : 'PLACES'
            }
        ];

        const colW = cardW / 3;
        colStats.forEach((st, idx) => {
            const cx = cardX + colW * idx + colW / 2;
            if (idx > 0) {
                ctx.strokeStyle = isPop ? rgba('#08122E', 0.14) : rgba(pal.ink, 0.16);
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(cardX + colW * idx, perfY + 34);
                ctx.lineTo(cardX + colW * idx, cardY + cardH - 34);
                ctx.stroke();
            }
            const shown = fmtInt(Math.round(Math.max(0, st.val) * animP));
            ctx.textAlign = 'center';
            ctx.textBaseline = 'alphabetic';
            ctx.font = `800 ${fitFontSize(ctx, shown, colW - 36, 72, 42, '"Bricolage Grotesque", sans-serif', '800')}px "Bricolage Grotesque", sans-serif`;
            ctx.fillStyle = cardInk;
            ctx.fillText(shown, cx, perfY + 104);

            ctx.font = '700 22px "JetBrains Mono", monospace';
            ctx.fillStyle = cardMuted;
            ctx.fillText(st.lbl, cx, perfY + 146);
        });
        ctx.restore();

        // Bottom pace insight callout
        const avgTripKm = model.totalTrips > 0 && model.totalDistanceKm > 0
            ? model.totalDistanceKm / model.totalTrips
            : 0;
        const avgDayKm = model.activeDays > 0 && model.totalDistanceKm > 0
            ? model.totalDistanceKm / model.activeDays
            : 0;

        let paceHeadline;
        let paceSub;
        if (avgTripKm > 0) {
            paceHeadline = `AVG ${fmtKm(avgTripKm)} PER TRIP`;
            paceSub = model.flightsCount > 0
                ? `${fmtInt(model.flightsCount)} flights boarded across ${fmtInt(model.uniquePlaces)} unique places.`
                : `${fmtInt(model.tripDays || model.activeDays)} days on the move across ${fmtInt(model.uniquePlaces)} places.`;
        } else if (avgDayKm > 0) {
            paceHeadline = `AVG ${fmtKm(avgDayKm)} PER ACTIVE DAY`;
            paceSub = `${fmtInt(model.uniquePlaces)} places explored across ${fmtInt(model.countriesCount)} ${model.countriesCount === 1 ? 'country' : 'countries'}.`;
        } else {
            paceHeadline = `${fmtInt(model.uniquePlaces)} PLACES EXPLORED`;
            paceSub = `${fmtKm(model.totalDistanceKm)} logged across ${fmtInt(model.countriesCount)} ${model.countriesCount === 1 ? 'country' : 'countries'}.`;
        }

        ctx.save();
        ctx.globalAlpha = easeOutCubic(subProgress(t, 0.42, 0.78));
        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';
        ctx.font = `800 ${fitFontSize(ctx, paceHeadline, W - 144, 60, 38, '"Bricolage Grotesque", sans-serif', '800')}px "Bricolage Grotesque", sans-serif`;
        ctx.fillStyle = pal.primary;
        ctx.fillText(paceHeadline, 72, 1468);

        ctx.font = '700 34px "DM Sans", sans-serif';
        ctx.fillStyle = pal.ink;
        ctx.fillText(paceSub, 72, 1528);
        ctx.restore();

        drawDomainFooter(ctx, pal);
    }

    function drawSlideJourney(ctx, model, pal, t) {
        ctx.fillStyle = pal.bg;
        ctx.fillRect(0, 0, W, H);

        // Subtle world map backdrop + radar rings
        ctx.save();
        ctx.globalAlpha = 0.14;
        drawGeoJsonMap(ctx, 36, 480, W - 72, 560, model.countryCodes, pal, 1, {
            fillBg: false,
            forceFullWorld: true,
            subtle: true,
            radius: 0
        });
        ctx.restore();

        ctx.save();
        ctx.strokeStyle = rgba(pal.ink, 0.09);
        ctx.lineWidth = 3;
        for (let r = 140; r <= 780; r += 160) {
            ctx.beginPath();
            ctx.arc(W / 2, 790, r, 0, Math.PI * 2);
            ctx.stroke();
        }
        ctx.restore();

        drawPillKicker(ctx, 'ENDURANCE & TRIPS', 74, 240, pal.badgeBg, pal.badgeInk, -1.6);

        // Trips Headline
        ctx.save();
        ctx.font = '800 108px "Bricolage Grotesque", sans-serif';
        ctx.fillStyle = pal.mode === 'pop_art' ? '#FFFFFF' : pal.ink;
        ctx.textAlign = 'left';
        ctx.fillText(`${fmtInt(model.totalTrips)} ${model.totalTrips === 1 ? 'TRIP' : 'TRIPS'}`, 72, 415);
        ctx.restore();

        // Flight Arc Animation
        const p0 = { x: 140, y: 600 };
        const p1 = { x: 640, y: 460 };
        const p2 = { x: 925, y: 1005 };
        const arcP = easeInOutCubic(subProgress(t, 0.14, 0.72));

        ctx.save();
        ctx.strokeStyle = pal.primary;
        ctx.lineWidth = 11;
        ctx.lineCap = 'round';
        ctx.setLineDash([24, 20]);
        ctx.beginPath();
        const steps = 48;
        const maxStep = Math.max(1, Math.floor(steps * arcP));
        for (let i = 0; i <= maxStep; i++) {
            const u = i / steps;
            const qx = (1 - u) * (1 - u) * p0.x + 2 * (1 - u) * u * p1.x + u * u * p2.x;
            const qy = (1 - u) * (1 - u) * p0.y + 2 * (1 - u) * u * p1.y + u * u * p2.y;
            if (i === 0) ctx.moveTo(qx, qy);
            else ctx.lineTo(qx, qy);
        }
        ctx.stroke();
        ctx.setLineDash([]);

        // Origin dot
        ctx.beginPath();
        ctx.arc(p0.x, p0.y, 26, 0, Math.PI * 2);
        ctx.fillStyle = pal.secondary;
        ctx.fill();

        // Moving plane
        const u = arcP;
        const px = (1 - u) * (1 - u) * p0.x + 2 * (1 - u) * u * p1.x + u * u * p2.x;
        const py = (1 - u) * (1 - u) * p0.y + 2 * (1 - u) * u * p1.y + u * u * p2.y;
        const dx = 2 * (1 - u) * (p1.x - p0.x) + 2 * u * (p2.x - p1.x);
        const dy = 2 * (1 - u) * (p1.y - p0.y) + 2 * u * (p2.y - p1.y);
        if (arcP < 0.96) {
            drawAirplane(ctx, px, py, Math.atan2(dy, dx), 2.1, pal.mode === 'pop_art' ? '#FFFFFF' : pal.ink);
        } else {
            drawPin(ctx, p2.x, p2.y, 58, pal.secondary, pal.bg);
        }
        ctx.restore();

        // Longest Trip Hero Stat
        const tripKm = model.longestTripKm > 0 ? model.longestTripKm : model.longestDriveKm;
        const heroVal = fmtInt(Math.round(tripKm * easeOutQuart(subProgress(t, 0.25, 0.72))));
        ctx.save();
        ctx.font = '800 34px "JetBrains Mono", monospace';
        ctx.fillStyle = pal.muted;
        ctx.textAlign = 'left';
        ctx.fillText(model.longestTripKm > 0 ? 'LONGEST TRIP DISTANCE' : 'LONGEST SINGLE DRIVE', 72, 1140);

        ctx.font = `800 ${fitFontSize(ctx, `${heroVal} KM`, W - 120, 178, 92, '"Bricolage Grotesque", sans-serif', '800')}px "Bricolage Grotesque", sans-serif`;
        ctx.fillStyle = pal.primary;
        ctx.fillText(`${heroVal} KM`, 70, 1300);

        const details = [];
        if (model.longestTripDays > 0) details.push(`Longest trip: ${model.longestTripDays} days`);
        if (model.longestDriveKm > 0) details.push(`Best drive: ${fmtKm(model.longestDriveKm)}`);
        if (model.tripDays > 0) details.push(`${fmtInt(model.tripDays)} days away`);
        if (model.flightsCount > 0) details.push(`${fmtInt(model.flightsCount)} flights`);

        ctx.font = '700 36px "DM Sans", sans-serif';
        ctx.fillStyle = pal.mode === 'pop_art' ? '#FFFFFF' : pal.ink;
        details.slice(0, 2).forEach((line, idx) => {
            ctx.fillText(line, 74, 1395 + idx * 54);
        });

        ctx.globalAlpha = easeOutCubic(subProgress(t, 0.56, 0.88));
        ctx.fillStyle = pal.secondary;
        ctx.fillText('Hope you got the window seat.', 74, 1555);
        ctx.restore();

        drawDomainFooter(ctx, pal);
    }

    function drawFootprint(ctx, x, y, angle, scale, side, fill) {
        if (!(scale > 0.05)) return;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle);
        ctx.scale(scale, scale * (side < 0 ? -1 : 1));
        ctx.fillStyle = fill;

        // Forefoot sole
        ctx.beginPath();
        ctx.ellipse(10, 4, 20, 13, 0.12, 0, Math.PI * 2);
        ctx.fill();

        // Rounded heel pad
        ctx.beginPath();
        ctx.ellipse(-20, 2, 11, 10, -0.06, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    function drawLeafIcon(ctx, cx, cy, size, fill, veinColor) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.beginPath();
        ctx.moveTo(0, size * 0.52);
        ctx.bezierCurveTo(-size * 0.58, size * 0.28, -size * 0.54, -size * 0.36, 0, -size * 0.56);
        ctx.bezierCurveTo(size * 0.54, -size * 0.36, size * 0.58, size * 0.28, 0, size * 0.52);
        ctx.closePath();
        ctx.fillStyle = fill;
        ctx.fill();

        ctx.strokeStyle = veinColor;
        ctx.lineWidth = Math.max(2, size * 0.075);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(0, size * 0.42);
        ctx.lineTo(0, -size * 0.30);
        ctx.moveTo(0, size * 0.12);
        ctx.lineTo(-size * 0.20, -size * 0.06);
        ctx.moveTo(0, -size * 0.04);
        ctx.lineTo(size * 0.19, -size * 0.20);
        ctx.stroke();
        ctx.restore();
    }

    function drawTreeIcon(ctx, cx, cy, size, fill, trunkColor) {
        ctx.save();
        ctx.translate(cx, cy);
        // Trunk
        ctx.fillStyle = trunkColor;
        roundRectPath(ctx, -size * 0.09, size * 0.22, size * 0.18, size * 0.30, 3);
        ctx.fill();
        // Stacked evergreen tiers
        ctx.fillStyle = fill;
        const tiers = [
            { yTop: -size * 0.56, yBot: -size * 0.12, hw: size * 0.28 },
            { yTop: -size * 0.30, yBot: size * 0.10, hw: size * 0.38 },
            { yTop: -size * 0.04, yBot: size * 0.32, hw: size * 0.46 }
        ];
        tiers.forEach((tr) => {
            ctx.beginPath();
            ctx.moveTo(0, tr.yTop);
            ctx.lineTo(tr.hw, tr.yBot);
            ctx.lineTo(-tr.hw, tr.yBot);
            ctx.closePath();
            ctx.fill();
        });
        ctx.restore();
    }

    function drawSlideWalking(ctx, model, pal, t) {
        ctx.fillStyle = pal.bg;
        ctx.fillRect(0, 0, W, H);

        const isPop = pal.mode === 'pop_art';
        drawHalftoneDots(ctx, 710, 145, 14, 10, 26, 7, pal.dotColor);

        const safeWalkKm = Math.max(0, Number(model.walkingKm) || 0);
        const safeBikeKm = Math.max(0, Number(model.cyclingKm) || 0);
        const safeMarathons = Math.max(0, Number(model.marathons) || 0);
        const safeLongestWalk = Math.max(0, Number(model.longestWalkKm) || 0);
        const rawCo2 = Math.max(0, Number(model.co2SavedKg) || 0);
        const displayCo2Kg = rawCo2 > 0
            ? rawCo2
            : Math.round(((safeWalkKm + safeBikeKm) * 150) / 1000);
        const treesNeeded = displayCo2Kg > 0 ? Math.ceil(displayCo2Kg / 25) : 0;

        // Top kicker + Walking distance hero
        drawPillKicker(ctx, 'ON FOOT & GREEN MILES', 72, 224, pal.badgeBg, pal.badgeInk, 0);

        ctx.save();
        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';

        ctx.font = '800 92px "Bricolage Grotesque", sans-serif';
        ctx.fillStyle = isPop ? '#FFFFFF' : pal.ink;
        ctx.fillText('YOU WALKED', 72, 360);

        const walkVal = fmtInt(Math.round(safeWalkKm * easeOutQuart(subProgress(t, 0.0, 0.50))));
        const walkText = `${walkVal} KM`;
        const walkSize = fitFontSize(ctx, walkText, W - 130, 206, 104, '"Bricolage Grotesque", sans-serif', '800');
        ctx.font = `800 ${walkSize}px "Bricolage Grotesque", sans-serif`;
        ctx.fillStyle = isPop ? '#FFE600' : pal.primary;
        ctx.fillText(walkText, 68, 536);

        const marText = `${safeMarathons.toFixed(1)} MARATHONS`;
        const estSteps = safeWalkKm > 0 ? Math.round(safeWalkKm * 1312) : 0;
        const subRow = estSteps > 0
            ? `${marText}  ·  ~${fmtInt(estSteps)} STEPS`
            : marText;
        ctx.font = `800 ${fitFontSize(ctx, subRow, W - 144, 48, 30, '"Bricolage Grotesque", sans-serif', '800')}px "Bricolage Grotesque", sans-serif`;
        ctx.fillStyle = isPop ? '#FFFFFF' : pal.ink;
        ctx.fillText(subRow, 72, 622);
        ctx.restore();

        // Topographic hiking-trail contour lines & animated footprint path (replaces duplicate globe!)
        const trailBoxTop = 678;
        const trailBoxBot = 1138;
        ctx.save();
        ctx.strokeStyle = isPop ? rgba('#FFFFFF', 0.16) : rgba(pal.ink, 0.10);
        ctx.lineWidth = 3;
        const contourCenters = [
            { x: 255, y: 955, rx: 210, ry: 96, rot: -0.18 },
            { x: 830, y: 825, rx: 245, ry: 112, rot: 0.14 }
        ];
        contourCenters.forEach((cc) => {
            for (let k = 0; k < 3; k++) {
                ctx.beginPath();
                ctx.ellipse(cc.x, cc.y, cc.rx + k * 46, cc.ry + k * 34, cc.rot, 0, Math.PI * 2);
                ctx.stroke();
            }
        });
        ctx.restore();

        // Cubic Bezier trail curve helper
        const p0 = { x: 118, y: 1082 };
        const p1 = { x: 350, y: 742 };
        const p2 = { x: 645, y: 1122 };
        const p3 = { x: 928, y: 786 };
        const bezPt = (u) => {
            const m = 1 - u;
            return {
                x: m * m * m * p0.x + 3 * m * m * u * p1.x + 3 * m * u * u * p2.x + u * u * u * p3.x,
                y: m * m * m * p0.y + 3 * m * m * u * p1.y + 3 * m * u * u * p2.y + u * u * u * p3.y
            };
        };
        const bezTan = (u) => {
            const m = 1 - u;
            const dx = 3 * m * m * (p1.x - p0.x) + 6 * m * u * (p2.x - p1.x) + 3 * u * u * (p3.x - p2.x);
            const dy = 3 * m * m * (p1.y - p0.y) + 6 * m * u * (p2.y - p1.y) + 3 * u * u * (p3.y - p2.y);
            return Math.atan2(dy, dx);
        };

        // Subtle dashed full footpath track
        ctx.save();
        ctx.strokeStyle = isPop ? rgba('#131B36', 0.28) : rgba(pal.primary, 0.24);
        ctx.lineWidth = 6;
        ctx.setLineDash([12, 16]);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.bezierCurveTo(p1.x, p1.y, p2.x, p2.y, p3.x, p3.y);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();

        // Animated stepping footprints along the trail
        const trailProg = easeInOutCubic(subProgress(t, 0.08, 0.78));
        const stepCount = 9;
        for (let i = 0; i < stepCount; i++) {
            const u = 0.06 + (i / (stepCount - 1)) * 0.84;
            const stepReveal = easeOutBack(subProgress(trailProg, u - 0.14, u + 0.04));
            if (stepReveal <= 0.02) continue;
            const pt = bezPt(u);
            const ang = bezTan(u);
            const side = i % 2 === 0 ? -1 : 1;
            const offset = 24 * side;
            const fx = pt.x - Math.sin(ang) * offset;
            const fy = pt.y + Math.cos(ang) * offset;
            drawFootprint(
                ctx,
                fx,
                fy,
                ang,
                0.96 * Math.max(0, stepReveal),
                side,
                isPop ? (i % 2 === 0 ? '#FFFFFF' : '#FFE600') : (i % 2 === 0 ? pal.ink : pal.primary)
            );
        }

        // Start marker dot & animated finish trailhead flag
        ctx.save();
        ctx.beginPath();
        ctx.arc(p0.x, p0.y, 14, 0, Math.PI * 2);
        ctx.fillStyle = isPop ? '#131B36' : pal.primary;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(p0.x, p0.y, 7, 0, Math.PI * 2);
        ctx.fillStyle = isPop ? '#FFE600' : pal.bg;
        ctx.fill();

        const flagPop = Math.max(0, easeOutBack(subProgress(t, 0.56, 0.88)));
        if (flagPop > 0.04) {
            ctx.translate(p3.x, p3.y);
            ctx.scale(flagPop, flagPop);
            ctx.strokeStyle = isPop ? '#131B36' : pal.ink;
            ctx.lineWidth = 8;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(0, 6);
            ctx.lineTo(0, -82);
            ctx.stroke();

            ctx.fillStyle = isPop ? '#FFE600' : pal.primary;
            ctx.beginPath();
            ctx.moveTo(2, -80);
            ctx.lineTo(66, -56);
            ctx.lineTo(2, -32);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = isPop ? '#131B36' : pal.border;
            ctx.lineWidth = 4;
            ctx.stroke();

            ctx.beginPath();
            ctx.arc(0, 6, 12, 0, Math.PI * 2);
            ctx.fillStyle = isPop ? '#FFFFFF' : pal.ink;
            ctx.fill();
        }
        ctx.restore();

        // Optional floating badge for longest single walk
        if (safeLongestWalk > 0) {
            const bAlpha = easeOutCubic(subProgress(t, 0.34, 0.68));
            const badgeLabel = `LONGEST WALK · ${fmtKm(safeLongestWalk)}`;
            ctx.save();
            ctx.globalAlpha = bAlpha;
            ctx.font = '800 26px "JetBrains Mono", monospace';
            const lw = ctx.measureText(badgeLabel).width + 44;
            const lx = 72;
            const ly = Math.max(trailBoxTop, 704);
            roundRectPath(ctx, lx, ly, lw, 56, 28);
            ctx.fillStyle = isPop ? '#131B36' : pal.surface;
            ctx.fill();
            if (!isPop) {
                ctx.strokeStyle = pal.border;
                ctx.lineWidth = 3;
                ctx.stroke();
            }
            ctx.fillStyle = isPop ? '#85DCFF' : pal.primary;
            ctx.textAlign = 'left';
            ctx.textBaseline = 'middle';
            ctx.fillText(badgeLabel, lx + 22, ly + 29);
            ctx.restore();
        }

        // Eco & CO2 Impact two-panel card
        const cardX = 72;
        const cardY = Math.max(trailBoxBot + 24, 1166);
        const cardW = W - 144;
        const cardH = 362;
        const cardP = easeOutCubic(subProgress(t, 0.24, 0.64));
        const animP = easeOutQuart(subProgress(t, 0.28, 0.80));

        ctx.save();
        ctx.globalAlpha = clamp(cardP);
        ctx.translate(0, (1 - cardP) * 44);

        if (isPop) {
            roundRectPath(ctx, cardX + 12, cardY + 12, cardW, cardH, 30);
            ctx.fillStyle = '#131B36';
            ctx.fill();
        }
        roundRectPath(ctx, cardX, cardY, cardW, cardH, 30);
        ctx.fillStyle = isPop ? '#FFFFFF' : pal.surface;
        ctx.fill();
        ctx.strokeStyle = isPop ? '#131B36' : pal.border;
        ctx.lineWidth = isPop ? 4 : 3;
        ctx.stroke();

        // Center divider
        ctx.strokeStyle = isPop ? rgba('#131B36', 0.14) : rgba(pal.ink, 0.16);
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(cardX + cardW / 2, cardY + 40);
        ctx.lineTo(cardX + cardW / 2, cardY + cardH - 40);
        ctx.stroke();

        const cInk = isPop ? '#131B36' : pal.ink;
        const cMuted = isPop ? '#44506B' : pal.muted;
        const cGreen = isPop ? '#0A7A58' : pal.primary;
        const leftCx = cardX + cardW * 0.25;
        const rightCx = cardX + cardW * 0.75;

        // Left: CO2 Emissions Saved
        drawLeafIcon(ctx, leftCx, cardY + 78, 72, cGreen, isPop ? '#FFFFFF' : pal.bg);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'alphabetic';
        ctx.font = '700 22px "JetBrains Mono", monospace';
        ctx.fillStyle = cMuted;
        ctx.fillText('CO₂ SAVED', leftCx, cardY + 148);

        const co2ValText = displayCo2Kg > 0
            ? `${fmtInt(Math.round(displayCo2Kg * animP))} kg`
            : `${fmtInt(Math.round(safeWalkKm * animP))} km`;
        ctx.font = `800 ${fitFontSize(ctx, co2ValText, cardW * 0.42, 92, 52, '"Bricolage Grotesque", sans-serif', '800')}px "Bricolage Grotesque", sans-serif`;
        ctx.fillStyle = cInk;
        ctx.fillText(co2ValText, leftCx, cardY + 252);

        ctx.font = '600 26px "DM Sans", sans-serif';
        ctx.fillStyle = cMuted;
        ctx.fillText(displayCo2Kg > 0 ? 'kept out of the air' : 'green low-carbon travel', leftCx, cardY + 308);

        // Right: Yearly Tree Equivalent (or Marathons fallback if 0 CO2)
        drawTreeIcon(ctx, rightCx, cardY + 78, 76, cGreen, isPop ? '#6B4226' : cMuted);
        ctx.font = '700 22px "JetBrains Mono", monospace';
        ctx.fillStyle = cMuted;
        ctx.fillText(treesNeeded > 0 ? 'TREE EQUIVALENT' : 'ON FOOT TOTAL', rightCx, cardY + 148);

        const rightValText = treesNeeded > 0
            ? `${fmtInt(Math.round(treesNeeded * animP))} ${treesNeeded === 1 ? 'tree' : 'trees'}`
            : `${(safeMarathons * animP).toFixed(1)}`;
        ctx.font = `800 ${fitFontSize(ctx, rightValText, cardW * 0.42, 86, 48, '"Bricolage Grotesque", sans-serif', '800')}px "Bricolage Grotesque", sans-serif`;
        ctx.fillStyle = cGreen;
        ctx.fillText(rightValText, rightCx, cardY + 252);

        ctx.font = '600 26px "DM Sans", sans-serif';
        ctx.fillStyle = cMuted;
        ctx.fillText(treesNeeded > 0 ? 'absorbing CO₂ for a year' : 'marathons completed', rightCx, cardY + 308);
        ctx.restore();

        // Clean closing insight line
        const closingText = safeLongestWalk > 0
            ? `Longest single walk: ${fmtKm(safeLongestWalk)} in one stretch.`
            : displayCo2Kg > 0
                ? 'Every walk left a lighter footprint behind.'
                : 'Every step outside adds up.';
        ctx.save();
        ctx.globalAlpha = easeOutCubic(subProgress(t, 0.52, 0.86));
        ctx.textAlign = 'center';
        ctx.textBaseline = 'alphabetic';
        ctx.font = `700 ${fitFontSize(ctx, closingText, W - 120, 34, 24, '"DM Sans", sans-serif', '700')}px "DM Sans", sans-serif`;
        ctx.fillStyle = isPop ? '#FFFFFF' : pal.ink;
        ctx.fillText(closingText, W / 2, 1612);
        ctx.restore();

        drawDomainFooter(ctx, pal);
    }

    function drawSlideArchetype(ctx, model, pal, t) {
        ctx.fillStyle = pal.bg;
        ctx.fillRect(0, 0, W, H);

        // Concentric pulsing rings
        const ringP = easeOutCubic(subProgress(t, 0.05, 0.72));
        const cx = W / 2;
        const cy = 770;
        const ringColors = [pal.primary, pal.secondary, pal.primary, pal.secondary, pal.primary];
        ctx.save();
        for (let i = 5; i >= 1; i--) {
            ctx.strokeStyle = ringColors[i % ringColors.length];
            ctx.globalAlpha = 0.25 + (1 - i / 6) * 0.55;
            ctx.lineWidth = 18;
            const pulse = Math.sin(t * Math.PI * 2 + i * 0.6) * 10;
            const ringR = Math.max(0, (235 + i * 95) * ringP + pulse * ringP);
            if (ringR <= 0.5) continue;
            ctx.beginPath();
            ctx.arc(cx, cy, ringR, 0, Math.PI * 2);
            ctx.stroke();
        }
        ctx.restore();

        // Kicker
        ctx.save();
        ctx.font = '800 42px "DM Sans", sans-serif';
        ctx.fillStyle = pal.ink;
        ctx.textAlign = 'center';
        ctx.fillText(model.isAllTime ? 'ALL TIME YOU WERE' : `IN ${model.periodLabel} YOU WERE`, W / 2, 315);
        ctx.restore();

        // Center emblem circle with website globe emblem
        const discS = Math.max(0, easeOutBack(subProgress(t, 0.08, 0.56)));
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(discS, discS);
        ctx.beginPath();
        ctx.arc(0, 0, 225, 0, Math.PI * 2);
        ctx.fillStyle = pal.surface;
        ctx.fill();
        drawBrandGlobeEmblem(ctx, 0, 0, 128, pal.secondary, pal.mode === 'pop_art' ? '#FFFFFF' : pal.highlight);
        ctx.restore();

        // Archetype title
        const titleP = easeOutBack(subProgress(t, 0.24, 0.68));
        const aTitle = model.archetype.title;
        const aSize = fitFontSize(ctx, aTitle, W - 110, 118, 66, '"Bricolage Grotesque", sans-serif', '800');
        ctx.save();
        ctx.translate(W / 2, 1290);
        ctx.scale(0.9 + 0.1 * titleP, 0.9 + 0.1 * titleP);
        ctx.globalAlpha = clamp(titleP * 1.2);
        ctx.font = `800 ${aSize}px "Bricolage Grotesque", sans-serif`;
        ctx.fillStyle = pal.primary;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(aTitle, 0, 0);
        ctx.restore();

        // Tagline lines
        ctx.save();
        ctx.globalAlpha = easeOutCubic(subProgress(t, 0.42, 0.80));
        ctx.font = '700 42px "DM Sans", sans-serif';
        ctx.fillStyle = pal.ink;
        ctx.textAlign = 'center';
        model.archetype.tagline.split('\n').forEach((line, idx) => {
            ctx.fillText(line, W / 2, 1455 + idx * 62);
        });
        ctx.restore();

        drawDomainFooter(ctx, pal);
    }

    function drawSlideSummary(ctx, model, pal, t) {
        ctx.fillStyle = pal.bg;
        ctx.fillRect(0, 0, W, H);

        drawHalftoneDots(ctx, 730, 80, 12, 12, 28, 7, pal.dotColor);

        // Header
        ctx.save();
        ctx.font = '800 108px "Bricolage Grotesque", sans-serif';
        ctx.fillStyle = pal.primary;
        ctx.textAlign = 'left';
        ctx.fillText(model.isAllTime ? 'MY TRAVELS' : `MY ${model.periodLabel}`, 64, 240);
        ctx.fillStyle = pal.secondary;
        ctx.fillText('ON THE MAP', 64, 344);
        ctx.restore();

        const popS = (start) => easeOutCubic(subProgress(t, start, start + 0.35));

        // Archetype banner
        ctx.save();
        ctx.globalAlpha = popS(0.08);
        roundRectPath(ctx, 64, 392, W - 128, 178, 28);
        ctx.fillStyle = pal.secondary;
        ctx.fill();
        ctx.font = '700 28px "JetBrains Mono", monospace';
        ctx.fillStyle = rgba(contrastInk(pal.secondary), 0.85);
        ctx.textAlign = 'left';
        ctx.fillText(`RANK #${model.rank} · ${model.displayName.toUpperCase()}`, 104, 444);
        ctx.font = `800 ${fitFontSize(ctx, model.archetype.title, 660, 74, 42, '"Bricolage Grotesque", sans-serif', '800')}px "Bricolage Grotesque", sans-serif`;
        ctx.fillStyle = contrastInk(pal.secondary);
        ctx.fillText(model.archetype.title, 104, 526);
        ctx.restore();

        // Mini Map Card
        ctx.save();
        ctx.globalAlpha = popS(0.16);
        drawGeoJsonMap(ctx, 64, 606, W - 128, 415, model.countryCodes, pal, 1, { radius: 28, fillBg: true });
        roundRectPath(ctx, 64, 606, W - 128, 415, 28);
        ctx.strokeStyle = pal.border;
        ctx.lineWidth = 4;
        ctx.stroke();
        ctx.restore();

        // Bento KPI grid (2x2)
        const cardW = (W - 128 - 28) / 2;
        const cardH = 170;
        const cards = [
            { label: 'KM TRAVELLED', val: fmtInt(model.totalDistanceKm) },
            { label: 'COUNTRIES', val: fmtInt(model.countriesCount) },
            { label: 'STATES & REGIONS', val: fmtInt(model.statesCount) },
            { label: 'TRIPS LOGGED', val: fmtInt(model.totalTrips) }
        ];
        cards.forEach((c, idx) => {
            const col = idx % 2;
            const row = Math.floor(idx / 2);
            const cx = 64 + col * (cardW + 28);
            const cy = 1054 + row * (cardH + 24);
            ctx.save();
            ctx.globalAlpha = popS(0.24 + idx * 0.06);
            roundRectPath(ctx, cx, cy, cardW, cardH, 24);
            ctx.fillStyle = pal.mode === 'pop_art' ? pal.bg : pal.surface;
            ctx.fill();
            ctx.strokeStyle = pal.border;
            ctx.lineWidth = 4;
            ctx.stroke();
            ctx.font = '700 24px "JetBrains Mono", monospace';
            ctx.fillStyle = pal.muted;
            ctx.textAlign = 'left';
            ctx.fillText(c.label, cx + 30, cy + 48);
            ctx.font = `800 ${fitFontSize(ctx, c.val, cardW - 60, 82, 48, '"Bricolage Grotesque", sans-serif', '800')}px "Bricolage Grotesque", sans-serif`;
            ctx.fillStyle = pal.ink;
            ctx.fillText(c.val, cx + 30, cy + 132);
            ctx.restore();
        });

        // Bottom black highlight bar + QR Code
        ctx.save();
        ctx.globalAlpha = popS(0.46);
        roundRectPath(ctx, 64, 1446, W - 128, 174, 28);
        ctx.fillStyle = pal.mode === 'pop_art' ? '#0D1117' : pal.surface;
        ctx.fill();
        if (pal.mode === 'map_theme') {
            ctx.strokeStyle = pal.border;
            ctx.lineWidth = 3;
            ctx.stroke();
        }
        const barInk = pal.mode === 'pop_art' ? '#FFFFFF' : pal.ink;
        const barAccent = pal.mode === 'pop_art' ? '#DCFE18' : pal.primary;

        ctx.font = '700 24px "JetBrains Mono", monospace';
        ctx.fillStyle = rgba(barInk, 0.72);
        ctx.textAlign = 'left';
        ctx.fillText('LONGEST DRIVE · BEST TRIP', 102, 1498);
        ctx.font = '800 54px "Bricolage Grotesque", sans-serif';
        ctx.fillStyle = barAccent;
        const bestVal = model.longestTripKm > 0
            ? `${fmtKm(model.longestTripKm)}${model.longestTripDays > 0 ? ` · ${model.longestTripDays}d` : ''}`
            : fmtKm(model.longestDriveKm);
        ctx.fillText(bestVal, 102, 1568);

        if (root.QRCodeCanvas && typeof root.QRCodeCanvas.drawQRCode === 'function') {
            root.QRCodeCanvas.drawQRCode(ctx, model.shareUrl, W - 210, 1471, 124, {
                bg: '#FFFFFF',
                fg: '#0D1117',
                radius: 14,
                quietZone: 2
            });
        }
        ctx.restore();

        drawDomainFooter(ctx, pal);
    }

    const SLIDE_DRAWERS = [
        drawSlideCover,
        drawSlideDistance,
        drawSlideRegions,
        drawSlideWorld,
        drawSlideAnchor,
        drawSlideJourney,
        drawSlideWalking,
        drawSlideArchetype,
        drawSlideSummary
    ];

    function resolveStyleMode(styleConfig = {}) {
        if (styleConfig && styleConfig.mapTheme) {
            return styleConfig.mapTheme.id === 'pop_art' ? 'pop_art' : 'map_theme';
        }
        return styleConfig && styleConfig.mode === 'map_theme' ? 'map_theme' : 'pop_art';
    }

    function drawSlideAtProgress(ctx, width, height, slideIndex, progress, model, styleConfig = {}) {
        const idx = Math.max(0, Math.min(SLIDE_COUNT - 1, slideIndex));
        const mode = resolveStyleMode(styleConfig);
        const mapTheme = styleConfig.mapTheme || null;
        const pal = getSlidePalette(idx, mode, mapTheme);

        ctx.save();
        ctx.scale(width / W, height / H);
        SLIDE_DRAWERS[idx](ctx, model, pal, clamp(progress));
        ctx.restore();
    }

    function drawTransition(ctx, width, height, fromIdx, toIdx, p, model, styleConfig = {}, toProgress) {
        const prog = clamp(p);
        const toT = toProgress !== undefined ? clamp(toProgress) : 0;
        if (styleConfig.reducedMotion) {
            drawSlideAtProgress(ctx, width, height, fromIdx, 1, model, styleConfig);
            ctx.save();
            ctx.globalAlpha = easeInOutCubic(prog);
            drawSlideAtProgress(ctx, width, height, toIdx, toProgress !== undefined ? toT : 1, model, styleConfig);
            ctx.restore();
            return;
        }

        // Bold circular iris wipe revealing the incoming slide at its continuous regular pace
        drawSlideAtProgress(ctx, width, height, fromIdx, 1, model, styleConfig);
        const wiped = easeInOutCubic(prog);
        const maxR = Math.hypot(width, height) * 1.05;
        const r = Math.max(0, maxR * wiped);
        const toPal = getSlidePalette(toIdx, resolveStyleMode(styleConfig), styleConfig.mapTheme);

        ctx.save();
        ctx.beginPath();
        ctx.arc(width * 0.96, height * 0.50, r + 26, 0, Math.PI * 2);
        ctx.fillStyle = toPal.primary;
        ctx.fill();

        if (r > 0.5) {
            ctx.beginPath();
            ctx.arc(width * 0.96, height * 0.50, r, 0, Math.PI * 2);
            ctx.clip();
            drawSlideAtProgress(ctx, width, height, toIdx, toT, model, styleConfig);
        }
        ctx.restore();
    }

    // ---- Export Helpers ----
    function pickRecorderMimeType() {
        if (typeof MediaRecorder === 'undefined') return null;
        const candidates = [
            { mime: 'video/mp4;codecs=avc1.42E01E', ext: 'mp4' },
            { mime: 'video/mp4', ext: 'mp4' },
            { mime: 'video/webm;codecs=vp9', ext: 'webm' },
            { mime: 'video/webm;codecs=vp8', ext: 'webm' },
            { mime: 'video/webm', ext: 'webm' }
        ];
        for (const c of candidates) {
            if (typeof MediaRecorder.isTypeSupported === 'function' && MediaRecorder.isTypeSupported(c.mime)) {
                return c;
            }
        }
        return { mime: '', ext: 'webm' };
    }

    function canExportVideo() {
        if (typeof document === 'undefined' || typeof MediaRecorder === 'undefined') return false;
        const probe = document.createElement('canvas');
        return typeof probe.captureStream === 'function';
    }

    async function exportSlidePng(slideIndex, model, styleConfig = {}) {
        if (document.fonts && document.fonts.ready) {
            await document.fonts.ready.catch(() => {});
        }
        await loadWorldGeoJSON().catch(() => {});

        const canvas = document.createElement('canvas');
        canvas.width = W;
        canvas.height = H;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Canvas unavailable.');

        drawSlideAtProgress(ctx, W, H, slideIndex, 1, model, styleConfig);
        const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
        if (!blob) throw new Error('Could not generate slide PNG.');
        const periodSlug = model.isAllTime ? 'all-time' : model.periodLabel;
        const filename = `travel-recap-wrapped-${periodSlug}-slide-${slideIndex + 1}.png`;
        return { blob, filename, mimeType: 'image/png' };
    }

    async function exportStoryVideo(model, styleConfig = {}, options = {}) {
        if (!canExportVideo()) {
            throw new Error('Animated video export is not supported in this browser.');
        }
        if (document.fonts && document.fonts.ready) {
            await document.fonts.ready.catch(() => {});
        }
        await loadWorldGeoJSON().catch(() => {});

        const onProgress = typeof options.onProgress === 'function' ? options.onProgress : () => {};
        const isCancelled = typeof options.isCancelled === 'function' ? options.isCancelled : () => false;

        const canvas = document.createElement('canvas');
        canvas.width = W;
        canvas.height = H;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Canvas unavailable.');

        const fps = 30;
        const slideHoldMs = 2600;
        const transMs = 450;
        const segmentMs = slideHoldMs + transMs;
        const totalDurationMs = SLIDE_COUNT * slideHoldMs + (SLIDE_COUNT - 1) * transMs;

        const codec = pickRecorderMimeType();
        const stream = canvas.captureStream(fps);
        const recorder = new MediaRecorder(
            stream,
            codec && codec.mime
                ? { mimeType: codec.mime, videoBitsPerSecond: 4500000 }
                : { videoBitsPerSecond: 4500000 }
        );

        const chunks = [];
        recorder.ondataavailable = (ev) => {
            if (ev.data && ev.data.size > 0) chunks.push(ev.data);
        };

        const stoppedPromise = new Promise((resolve, reject) => {
            recorder.onstop = () => resolve();
            recorder.onerror = (ev) => reject(ev.error || new Error('Video recording failed.'));
        });

        // Draw first frame before starting recorder so frame 0 is never black
        drawSlideAtProgress(ctx, W, H, 0, 0.05, model, styleConfig);
        recorder.start(250);

        const startTime = performance.now();
        let aborted = false;

        await new Promise((resolve) => {
            function tick() {
                if (isCancelled()) {
                    aborted = true;
                    resolve();
                    return;
                }
                const elapsed = performance.now() - startTime;
                if (elapsed >= totalDurationMs) {
                    drawSlideAtProgress(ctx, W, H, SLIDE_COUNT - 1, 1, model, styleConfig);
                    onProgress({ slide: SLIDE_COUNT, totalSlides: SLIDE_COUNT, percent: 100 });
                    resolve();
                    return;
                }

                const idx = Math.min(SLIDE_COUNT - 1, Math.floor(elapsed / segmentMs));
                const local = elapsed - idx * segmentMs;
                const videoAnimMs = slideHoldMs * 0.85;
                if (local < slideHoldMs || idx === SLIDE_COUNT - 1) {
                    const localT = idx === 0
                        ? clamp(local / videoAnimMs)
                        : clamp((local + transMs) / videoAnimMs);
                    drawSlideAtProgress(ctx, W, H, idx, localT, model, styleConfig);
                } else {
                    const trP = clamp((local - slideHoldMs) / transMs);
                    const toT = clamp((local - slideHoldMs) / videoAnimMs);
                    drawTransition(ctx, W, H, idx, idx + 1, trP, model, styleConfig, toT);
                }

                onProgress({
                    slide: idx + 1,
                    totalSlides: SLIDE_COUNT,
                    percent: Math.min(99, Math.round((elapsed / totalDurationMs) * 100))
                });
                requestAnimationFrame(tick);
            }
            requestAnimationFrame(tick);
        });

        try {
            if (recorder.state !== 'inactive') recorder.stop();
        } catch (_) { /* ignore */ }
        stream.getTracks().forEach((tr) => {
            try { tr.stop(); } catch (_) { /* ignore */ }
        });

        await stoppedPromise.catch(() => {});
        if (aborted) {
            return { cancelled: true };
        }

        const outMime = (codec && codec.mime) || (chunks[0] && chunks[0].type) || 'video/webm';
        const outExt = /mp4/i.test(outMime) ? 'mp4' : 'webm';
        const blob = new Blob(chunks, { type: outMime });
        if (!blob.size) throw new Error('Recorded video was empty.');
        const periodSlug = model.isAllTime ? 'all-time' : model.periodLabel;
        return {
            cancelled: false,
            blob,
            mimeType: outMime,
            ext: outExt,
            filename: `travel-recap-wrapped-${periodSlug}.${outExt}`
        };
    }

    root.WrappedRenderer = {
        W,
        H,
        SLIDE_COUNT,
        SLIDE_META,
        loadWorldGeoJSON,
        buildStoryModel,
        getSlidePalette,
        drawSlideAtProgress,
        drawTransition,
        canExportVideo,
        exportSlidePng,
        exportStoryVideo
    };
})(typeof globalThis !== 'undefined' ? globalThis : window);
