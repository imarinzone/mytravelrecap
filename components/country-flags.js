/**
 * Country metadata, flag emoji converter, state/region normalization,
 * and crisp high-DPI Canvas flag renderer (ensuring vibrant flags on all OSes & exported PNGs).
 */
(function (root) {
    'use strict';

    // [ISO2, Canonical Name, Known States/Provinces/Regions Count, Aliases...]
    const COUNTRY_LIST = [
        ['US', 'United States', 50, 'usa', 'united states of america', 'u.s.', 'u.s.a.', 'america'],
        ['IN', 'India', 28, 'bharat', 'republic of india'],
        ['GB', 'United Kingdom', 4, 'uk', 'great britain', 'britain', 'england', 'scotland', 'wales', 'northern ireland'],
        ['CA', 'Canada', 13],
        ['AU', 'Australia', 8],
        ['JP', 'Japan', 47, 'nippon'],
        ['FR', 'France', 18, 'french republic'],
        ['DE', 'Germany', 16, 'deutschland'],
        ['IT', 'Italy', 20, 'italia'],
        ['ES', 'Spain', 17, 'españa', 'espana'],
        ['PT', 'Portugal', 18],
        ['NL', 'Netherlands', 12, 'holland', 'the netherlands'],
        ['BE', 'Belgium', 3],
        ['CH', 'Switzerland', 26, 'schweiz', 'suisse'],
        ['AT', 'Austria', 9, 'österreich', 'osterreich'],
        ['SE', 'Sweden', 21, 'sverige'],
        ['NO', 'Norway', 15, 'norge'],
        ['DK', 'Denmark', 5, 'danmark'],
        ['FI', 'Finland', 19, 'suomi'],
        ['IS', 'Iceland', 8],
        ['IE', 'Ireland', 26, 'republic of ireland'],
        ['GR', 'Greece', 13, 'hellas'],
        ['TR', 'Turkey', 81, 'türkiye', 'turkiye'],
        ['PL', 'Poland', 16, 'polska'],
        ['CZ', 'Czech Republic', 14, 'czechia'],
        ['HU', 'Hungary', 19],
        ['HR', 'Croatia', 20],
        ['RO', 'Romania', 41],
        ['BG', 'Bulgaria', 28],
        ['SK', 'Slovakia', 8],
        ['SI', 'Slovenia', 12],
        ['RS', 'Serbia', 29],
        ['UA', 'Ukraine', 24],
        ['RU', 'Russia', 83, 'russian federation'],
        ['CN', 'China', 34, "people's republic of china", 'prc'],
        ['KR', 'South Korea', 17, 'korea', 'republic of korea', 'korea, south'],
        ['TW', 'Taiwan', 22],
        ['HK', 'Hong Kong', 18],
        ['MO', 'Macau', 2, 'macao'],
        ['SG', 'Singapore', 5],
        ['MY', 'Malaysia', 16],
        ['TH', 'Thailand', 77],
        ['VN', 'Vietnam', 63, 'viet nam'],
        ['ID', 'Indonesia', 38],
        ['PH', 'Philippines', 82],
        ['KH', 'Cambodia', 25],
        ['LA', 'Laos', 18],
        ['MM', 'Myanmar', 15, 'burma'],
        ['NP', 'Nepal', 7],
        ['LK', 'Sri Lanka', 9],
        ['BD', 'Bangladesh', 8],
        ['PK', 'Pakistan', 7],
        ['BT', 'Bhutan', 20],
        ['MV', 'Maldives', 21],
        ['AE', 'United Arab Emirates', 7, 'uae', 'dubai', 'abu dhabi'],
        ['SA', 'Saudi Arabia', 13],
        ['QA', 'Qatar', 8],
        ['OM', 'Oman', 11],
        ['BH', 'Bahrain', 4],
        ['KW', 'Kuwait', 6],
        ['JO', 'Jordan', 12],
        ['IL', 'Israel', 6],
        ['EG', 'Egypt', 27],
        ['MA', 'Morocco', 12],
        ['ZA', 'South Africa', 9],
        ['KE', 'Kenya', 47],
        ['TZ', 'Tanzania', 31],
        ['NG', 'Nigeria', 36],
        ['GH', 'Ghana', 16],
        ['ET', 'Ethiopia', 12],
        ['MU', 'Mauritius', 9],
        ['SC', 'Seychelles', 26],
        ['TN', 'Tunisia', 24],
        ['MX', 'Mexico', 32, 'méxico'],
        ['BR', 'Brazil', 27, 'brasil'],
        ['AR', 'Argentina', 24],
        ['CL', 'Chile', 16],
        ['PE', 'Peru', 25, 'perú'],
        ['CO', 'Colombia', 32],
        ['EC', 'Ecuador', 24],
        ['UY', 'Uruguay', 19],
        ['BO', 'Bolivia', 9],
        ['CR', 'Costa Rica', 7],
        ['PA', 'Panama', 10],
        ['JM', 'Jamaica', 14],
        ['DO', 'Dominican Republic', 32],
        ['CU', 'Cuba', 15],
        ['PR', 'Puerto Rico', 78],
        ['NZ', 'New Zealand', 16],
        ['FJ', 'Fiji', 4],
        ['LU', 'Luxembourg', 12],
        ['MC', 'Monaco', 1],
        ['MT', 'Malta', 5],
        ['CY', 'Cyprus', 6],
        ['EE', 'Estonia', 15],
        ['LV', 'Latvia', 43],
        ['LT', 'Lithuania', 10],
        ['GE', 'Georgia', 12],
        ['AM', 'Armenia', 11],
        ['AZ', 'Azerbaijan', 10],
        ['KZ', 'Kazakhstan', 17],
        ['UZ', 'Uzbekistan', 14],
        ['MN', 'Mongolia', 21]
    ];

    const BY_CODE = new Map();
    const BY_NAME = new Map();

    function codeToFlagEmoji(code) {
        const clean = String(code || '').trim().toUpperCase();
        if (!/^[A-Z]{2}$/.test(clean)) return '🌍';
        return String.fromCodePoint(
            127397 + clean.charCodeAt(0),
            127397 + clean.charCodeAt(1)
        );
    }

    COUNTRY_LIST.forEach((entry) => {
        const [code, name, totalStates, ...aliases] = entry;
        const meta = {
            code,
            name,
            totalStates: totalStates || null,
            flag: codeToFlagEmoji(code)
        };
        BY_CODE.set(code, meta);
        BY_NAME.set(name.toLowerCase(), meta);
        BY_NAME.set(code.toLowerCase(), meta);
        aliases.forEach((alias) => BY_NAME.set(String(alias).toLowerCase(), meta));
    });

    function getCountryMeta(nameOrCode) {
        if (!nameOrCode) {
            return { code: '', name: 'Unknown', totalStates: null, flag: '🌍' };
        }
        const raw = String(nameOrCode).trim();
        const lower = raw.toLowerCase();
        if (BY_NAME.has(lower)) return BY_NAME.get(lower);
        const upper = raw.toUpperCase();
        if (BY_CODE.has(upper)) return BY_CODE.get(upper);
        // Fuzzy contains fallback for names like "United States of America"
        for (const [k, meta] of BY_NAME.entries()) {
            if (k.length >= 4 && (lower.includes(k) || k.includes(lower))) {
                return meta;
            }
        }
        return {
            code: '',
            name: raw,
            totalStates: null,
            flag: '🌍'
        };
    }

    function getCountryMetaByCode(code) {
        const upper = String(code || '').trim().toUpperCase();
        if (BY_CODE.has(upper)) return BY_CODE.get(upper);
        if (/^[A-Z]{2}$/.test(upper)) {
            return {
                code: upper,
                name: upper,
                totalStates: null,
                flag: codeToFlagEmoji(upper)
            };
        }
        return { code: '', name: 'Unknown', totalStates: null, flag: '🌍' };
    }

    // Crisp vector flag specifications for Canvas rendering (works identically on Linux/Windows/macOS/iOS)
    // Types: 'h3' (3 horizontal bands), 'v3' (3 vertical bands), 'h2' (2 horizontal bands),
    // 'cross' (Nordic/centered cross), 'circle' (centered circle on bg), 'custom'
    const FLAG_DESIGNS = {
        IN: { type: 'h3', colors: ['#FF9933', '#FFFFFF', '#138808'], emblem: 'chakra' },
        US: { type: 'us' },
        GB: { type: 'uk' },
        JP: { type: 'circle', bg: '#FFFFFF', dot: '#BC002D', r: 0.3 },
        FR: { type: 'v3', colors: ['#002395', '#FFFFFF', '#ED2939'] },
        DE: { type: 'h3', colors: ['#111111', '#DD0000', '#FFCE00'] },
        IT: { type: 'v3', colors: ['#009246', '#FFFFFF', '#CE2B37'] },
        ES: { type: 'h3', colors: ['#AA151B', '#F1BF00', '#AA151B'], weights: [0.25, 0.5, 0.25] },
        PT: { type: 'v2', colors: ['#006600', '#FF0000'], split: 0.4, dot: '#FFCC00' },
        NL: { type: 'h3', colors: ['#AE1C28', '#FFFFFF', '#21468B'] },
        BE: { type: 'v3', colors: ['#111111', '#FAE042', '#ED2939'] },
        CH: { type: 'swiss' },
        AT: { type: 'h3', colors: ['#ED2939', '#FFFFFF', '#ED2939'] },
        SE: { type: 'nordic', bg: '#006AA7', cross: '#FECC00' },
        NO: { type: 'nordic', bg: '#BA0C2F', cross: '#00205B', border: '#FFFFFF' },
        DK: { type: 'nordic', bg: '#C60C30', cross: '#FFFFFF' },
        FI: { type: 'nordic', bg: '#FFFFFF', cross: '#003580' },
        IS: { type: 'nordic', bg: '#02529C', cross: '#DC1E35', border: '#FFFFFF' },
        IE: { type: 'v3', colors: ['#169B62', '#FFFFFF', '#FF883E'] },
        GR: { type: 'greece' },
        TR: { type: 'crescent', bg: '#E30A17', fg: '#FFFFFF' },
        PL: { type: 'h2', colors: ['#FFFFFF', '#DC143C'] },
        CZ: { type: 'chevron', top: '#FFFFFF', bottom: '#D7141A', tri: '#11457E' },
        HU: { type: 'h3', colors: ['#CD2A3E', '#FFFFFF', '#436F4D'] },
        HR: { type: 'h3', colors: ['#FF0000', '#FFFFFF', '#171796'] },
        RO: { type: 'v3', colors: ['#002B7F', '#FCD116', '#CE1126'] },
        BG: { type: 'h3', colors: ['#FFFFFF', '#00966E', '#D62612'] },
        UA: { type: 'h2', colors: ['#005BBB', '#FFD500'] },
        RU: { type: 'h3', colors: ['#FFFFFF', '#0039A6', '#D52B1E'] },
        CA: { type: 'v3', colors: ['#FF0000', '#FFFFFF', '#FF0000'], weights: [0.25, 0.5, 0.25], dot: '#FF0000' },
        AU: { type: 'canton', bg: '#00008B', canton: '#012169', stars: '#FFFFFF' },
        NZ: { type: 'canton', bg: '#00247D', canton: '#012169', stars: '#CC142B' },
        CN: { type: 'cantonStar', bg: '#DE2910', star: '#FFDE00' },
        KR: { type: 'circle', bg: '#FFFFFF', dot: '#CD2E3A', dot2: '#0047A0', r: 0.27 },
        TW: { type: 'canton', bg: '#FE0000', canton: '#000095', stars: '#FFFFFF' },
        HK: { type: 'circle', bg: '#DE2910', dot: '#FFFFFF', r: 0.22 },
        SG: { type: 'h2', colors: ['#EF3340', '#FFFFFF'], crescentTop: true },
        MY: { type: 'us', canton: '#010066', stripe1: '#CC0001' },
        TH: { type: 'h5', colors: ['#A51931', '#F4F5F8', '#2D2A4A', '#F4F5F8', '#A51931'], weights: [1 / 6, 1 / 6, 2 / 6, 1 / 6, 1 / 6] },
        VN: { type: 'centerStar', bg: '#DA251D', star: '#FFFF00' },
        ID: { type: 'h2', colors: ['#CE1126', '#FFFFFF'] },
        PH: { type: 'chevron', top: '#0038A8', bottom: '#CE1126', tri: '#FFFFFF' },
        AE: { type: 'uae' },
        SA: { type: 'circle', bg: '#006C35', dot: '#FFFFFF', r: 0.16 },
        QA: { type: 'v2', colors: ['#FFFFFF', '#8D1B3D'], split: 0.34 },
        EG: { type: 'h3', colors: ['#CE1126', '#FFFFFF', '#111111'] },
        MA: { type: 'centerStar', bg: '#C1272D', star: '#006233' },
        ZA: { type: 'h3', colors: ['#E03C31', '#007749', '#001489'] },
        KE: { type: 'h3', colors: ['#111111', '#BB0000', '#006600'] },
        MX: { type: 'v3', colors: ['#006847', '#FFFFFF', '#CE1126'], dot: '#7C5A3A' },
        BR: { type: 'brazil' },
        AR: { type: 'h3', colors: ['#74ACDF', '#FFFFFF', '#74ACDF'], dot: '#F6B40E' },
        CL: { type: 'h2', colors: ['#FFFFFF', '#D52B1E'], cantonLeft: '#0039A6' },
        PE: { type: 'v3', colors: ['#D91023', '#FFFFFF', '#D91023'] },
        CO: { type: 'h3', colors: ['#FCD116', '#003893', '#CE1126'], weights: [0.5, 0.25, 0.25] },
        NP: { type: 'h2', colors: ['#DC143C', '#003893'] },
        LK: { type: 'v2', colors: ['#FFBE29', '#8D153A'], split: 0.3 },
        BD: { type: 'circle', bg: '#006A4E', dot: '#F42A41', r: 0.28 },
        PK: { type: 'v2', colors: ['#FFFFFF', '#01411C'], split: 0.27, dot: '#FFFFFF' },
        LU: { type: 'h3', colors: ['#EF3340', '#FFFFFF', '#00A1DE'] },
        EE: { type: 'h3', colors: ['#0072CE', '#111111', '#FFFFFF'] },
        LV: { type: 'h3', colors: ['#9E3039', '#FFFFFF', '#9E3039'], weights: [0.4, 0.2, 0.4] },
        LT: { type: 'h3', colors: ['#FDB913', '#006A44', '#C1272D'] }
    };

    function roundRectPath(ctx, x, y, w, h, r) {
        const radius = Math.min(r || 0, w / 2, h / 2);
        ctx.beginPath();
        ctx.moveTo(x + radius, y);
        ctx.lineTo(x + w - radius, y);
        ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
        ctx.lineTo(x + w, y + h - radius);
        ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
        ctx.lineTo(x + radius, y + h);
        ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
        ctx.lineTo(x, y + radius);
        ctx.quadraticCurveTo(x, y, x + radius, y);
        ctx.closePath();
    }

    function drawStar(ctx, cx, cy, r, color) {
        ctx.save();
        ctx.fillStyle = color;
        ctx.beginPath();
        for (let i = 0; i < 5; i++) {
            const a1 = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
            const a2 = a1 + Math.PI / 5;
            const x1 = cx + Math.cos(a1) * r;
            const y1 = cy + Math.sin(a1) * r;
            const x2 = cx + Math.cos(a2) * (r * 0.42);
            const y2 = cy + Math.sin(a2) * (r * 0.42);
            if (i === 0) ctx.moveTo(x1, y1);
            else ctx.lineTo(x1, y1);
            ctx.lineTo(x2, y2);
        }
        ctx.closePath();
        ctx.fill();
        ctx.restore();
    }

    /**
     * Draw a crisp country flag on Canvas at (x, y, w, h) with optional corner radius.
     */
    function drawCountryFlag(ctx, countryCode, x, y, w, h, radius = 4) {
        const code = String(countryCode || '').trim().toUpperCase();
        const spec = FLAG_DESIGNS[code];

        ctx.save();
        roundRectPath(ctx, x, y, w, h, radius);
        ctx.clip();

        if (!spec) {
            // Deterministic tasteful palette fallback + crisp ISO code
            const hash = (code.charCodeAt(0) || 65) * 31 + (code.charCodeAt(1) || 66) * 17;
            const hues = ['#1d4ed8', '#0f766e', '#b45309', '#be123c', '#4338ca', '#15803d', '#0369a1'];
            ctx.fillStyle = hues[hash % hues.length];
            ctx.fillRect(x, y, w, h);
            ctx.fillStyle = 'rgba(255,255,255,0.16)';
            ctx.fillRect(x, y + h * 0.55, w, h * 0.45);
            ctx.fillStyle = '#FFFFFF';
            ctx.font = `700 ${Math.max(9, Math.round(h * 0.48))}px "JetBrains Mono", monospace`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(code || 'GL', x + w / 2, y + h / 2 + 0.5);
        } else if (spec.type === 'h3' || spec.type === 'h2' || spec.type === 'h5') {
            const colors = spec.colors;
            const weights = spec.weights || colors.map(() => 1 / colors.length);
            let cy = y;
            colors.forEach((col, i) => {
                const bh = h * weights[i];
                ctx.fillStyle = col;
                ctx.fillRect(x, cy, w, bh + 0.6);
                cy += bh;
            });
            if (spec.emblem === 'chakra') {
                ctx.strokeStyle = '#000080';
                ctx.lineWidth = Math.max(1, h * 0.045);
                ctx.beginPath();
                ctx.arc(x + w / 2, y + h / 2, h * 0.13, 0, Math.PI * 2);
                ctx.stroke();
            }
            if (spec.dot) {
                ctx.fillStyle = spec.dot;
                ctx.beginPath();
                ctx.arc(x + w / 2, y + h / 2, h * 0.11, 0, Math.PI * 2);
                ctx.fill();
            }
            if (spec.cantonLeft) {
                ctx.fillStyle = spec.cantonLeft;
                ctx.fillRect(x, y, w * 0.36, h * 0.5);
                drawStar(ctx, x + w * 0.18, y + h * 0.25, h * 0.12, '#FFFFFF');
            }
            if (spec.crescentTop) {
                ctx.fillStyle = '#FFFFFF';
                ctx.beginPath();
                ctx.arc(x + w * 0.24, y + h * 0.25, h * 0.15, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#EF3340';
                ctx.beginPath();
                ctx.arc(x + w * 0.28, y + h * 0.25, h * 0.13, 0, Math.PI * 2);
                ctx.fill();
            }
        } else if (spec.type === 'v3') {
            const colors = spec.colors;
            const weights = spec.weights || [1 / 3, 1 / 3, 1 / 3];
            let cx = x;
            colors.forEach((col, i) => {
                const bw = w * weights[i];
                ctx.fillStyle = col;
                ctx.fillRect(cx, y, bw + 0.6, h);
                cx += bw;
            });
            if (spec.dot) {
                ctx.fillStyle = spec.dot;
                ctx.beginPath();
                ctx.arc(x + w / 2, y + h / 2, h * 0.15, 0, Math.PI * 2);
                ctx.fill();
            }
        } else if (spec.type === 'v2') {
            const split = spec.split || 0.4;
            ctx.fillStyle = spec.colors[0];
            ctx.fillRect(x, y, w * split + 0.5, h);
            ctx.fillStyle = spec.colors[1];
            ctx.fillRect(x + w * split, y, w * (1 - split), h);
            if (spec.dot) {
                ctx.fillStyle = spec.dot;
                ctx.beginPath();
                ctx.arc(x + w * (split > 0.35 ? split : 0.64), y + h / 2, h * 0.15, 0, Math.PI * 2);
                ctx.fill();
            }
        } else if (spec.type === 'circle') {
            ctx.fillStyle = spec.bg;
            ctx.fillRect(x, y, w, h);
            const r = h * (spec.r || 0.28);
            ctx.fillStyle = spec.dot;
            ctx.beginPath();
            ctx.arc(x + w / 2, y + h / 2, r, 0, Math.PI * 2);
            ctx.fill();
            if (spec.dot2) {
                ctx.fillStyle = spec.dot2;
                ctx.beginPath();
                ctx.arc(x + w / 2, y + h / 2, r, 0, Math.PI);
                ctx.fill();
            }
        } else if (spec.type === 'us') {
            const stripes = 13;
            const sh = h / stripes;
            for (let i = 0; i < stripes; i++) {
                ctx.fillStyle = i % 2 === 0 ? (spec.stripe1 || '#B22234') : '#FFFFFF';
                ctx.fillRect(x, y + i * sh, w, sh + 0.5);
            }
            ctx.fillStyle = spec.canton || '#3C3B6E';
            ctx.fillRect(x, y, w * 0.44, sh * 7);
            ctx.fillStyle = '#FFFFFF';
            for (let row = 0; row < 3; row++) {
                for (let col = 0; col < 4; col++) {
                    ctx.beginPath();
                    ctx.arc(x + w * (0.07 + col * 0.1), y + h * (0.1 + row * 0.16), Math.max(0.9, h * 0.03), 0, Math.PI * 2);
                    ctx.fill();
                }
            }
        } else if (spec.type === 'uk') {
            ctx.fillStyle = '#012169';
            ctx.fillRect(x, y, w, h);
            ctx.strokeStyle = '#FFFFFF';
            ctx.lineWidth = h * 0.2;
            ctx.beginPath();
            ctx.moveTo(x, y); ctx.lineTo(x + w, y + h);
            ctx.moveTo(x + w, y); ctx.lineTo(x, y + h);
            ctx.stroke();
            ctx.strokeStyle = '#C8102E';
            ctx.lineWidth = h * 0.08;
            ctx.beginPath();
            ctx.moveTo(x, y); ctx.lineTo(x + w, y + h);
            ctx.moveTo(x + w, y); ctx.lineTo(x, y + h);
            ctx.stroke();
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(x + w * 0.41, y, w * 0.18, h);
            ctx.fillRect(x, y + h * 0.36, w, h * 0.28);
            ctx.fillStyle = '#C8102E';
            ctx.fillRect(x + w * 0.45, y, w * 0.1, h);
            ctx.fillRect(x, y + h * 0.42, w, h * 0.16);
        } else if (spec.type === 'swiss') {
            ctx.fillStyle = '#DA291C';
            ctx.fillRect(x, y, w, h);
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(x + w * 0.42, y + h * 0.2, w * 0.16, h * 0.6);
            ctx.fillRect(x + w * 0.26, y + h * 0.39, w * 0.48, h * 0.22);
        } else if (spec.type === 'nordic') {
            ctx.fillStyle = spec.bg;
            ctx.fillRect(x, y, w, h);
            if (spec.border) {
                ctx.fillStyle = spec.border;
                ctx.fillRect(x + w * 0.28, y, w * 0.18, h);
                ctx.fillRect(x, y + h * 0.36, w, h * 0.28);
            }
            ctx.fillStyle = spec.cross;
            ctx.fillRect(x + w * 0.32, y, w * 0.1, h);
            ctx.fillRect(x, y + h * 0.42, w, h * 0.16);
        } else if (spec.type === 'greece') {
            const sh = h / 9;
            for (let i = 0; i < 9; i++) {
                ctx.fillStyle = i % 2 === 0 ? '#0D5EAF' : '#FFFFFF';
                ctx.fillRect(x, y + i * sh, w, sh + 0.5);
            }
            ctx.fillStyle = '#0D5EAF';
            ctx.fillRect(x, y, w * 0.4, sh * 5);
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(x + w * 0.16, y, w * 0.08, sh * 5);
            ctx.fillRect(x, y + sh * 2, w * 0.4, sh);
        } else if (spec.type === 'crescent') {
            ctx.fillStyle = spec.bg;
            ctx.fillRect(x, y, w, h);
            ctx.fillStyle = spec.fg;
            ctx.beginPath();
            ctx.arc(x + w * 0.42, y + h / 2, h * 0.24, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = spec.bg;
            ctx.beginPath();
            ctx.arc(x + w * 0.47, y + h / 2, h * 0.19, 0, Math.PI * 2);
            ctx.fill();
            drawStar(ctx, x + w * 0.62, y + h / 2, h * 0.11, spec.fg);
        } else if (spec.type === 'chevron') {
            ctx.fillStyle = spec.top;
            ctx.fillRect(x, y, w, h / 2 + 0.5);
            ctx.fillStyle = spec.bottom;
            ctx.fillRect(x, y + h / 2, w, h / 2);
            ctx.fillStyle = spec.tri;
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(x + w * 0.46, y + h / 2);
            ctx.lineTo(x, y + h);
            ctx.closePath();
            ctx.fill();
        } else if (spec.type === 'canton') {
            ctx.fillStyle = spec.bg;
            ctx.fillRect(x, y, w, h);
            ctx.fillStyle = spec.canton;
            ctx.fillRect(x, y, w * 0.46, h * 0.5);
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(x + w * 0.19, y, w * 0.08, h * 0.5);
            ctx.fillRect(x, y + h * 0.2, w * 0.46, h * 0.1);
            drawStar(ctx, x + w * 0.74, y + h * 0.34, h * 0.1, spec.stars);
            drawStar(ctx, x + w * 0.82, y + h * 0.65, h * 0.08, spec.stars);
            drawStar(ctx, x + w * 0.64, y + h * 0.72, h * 0.08, spec.stars);
        } else if (spec.type === 'cantonStar') {
            ctx.fillStyle = spec.bg;
            ctx.fillRect(x, y, w, h);
            drawStar(ctx, x + w * 0.22, y + h * 0.32, h * 0.18, spec.star);
        } else if (spec.type === 'centerStar') {
            ctx.fillStyle = spec.bg;
            ctx.fillRect(x, y, w, h);
            drawStar(ctx, x + w / 2, y + h / 2, h * 0.24, spec.star);
        } else if (spec.type === 'uae') {
            ctx.fillStyle = '#00732F';
            ctx.fillRect(x + w * 0.26, y, w * 0.74, h / 3 + 0.5);
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(x + w * 0.26, y + h / 3, w * 0.74, h / 3 + 0.5);
            ctx.fillStyle = '#111111';
            ctx.fillRect(x + w * 0.26, y + (h * 2) / 3, w * 0.74, h / 3 + 0.5);
            ctx.fillStyle = '#FF0000';
            ctx.fillRect(x, y, w * 0.26, h);
        } else if (spec.type === 'brazil') {
            ctx.fillStyle = '#009B3A';
            ctx.fillRect(x, y, w, h);
            ctx.fillStyle = '#FEDF00';
            ctx.beginPath();
            ctx.moveTo(x + w / 2, y + h * 0.12);
            ctx.lineTo(x + w * 0.88, y + h / 2);
            ctx.lineTo(x + w / 2, y + h * 0.88);
            ctx.lineTo(x + w * 0.12, y + h / 2);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#002776';
            ctx.beginPath();
            ctx.arc(x + w / 2, y + h / 2, h * 0.2, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.restore();

        // Crisp subtle border around flag so white edges stay defined on light themes
        ctx.save();
        roundRectPath(ctx, x, y, w, h, radius);
        ctx.strokeStyle = 'rgba(128, 128, 128, 0.28)';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.restore();
    }

    /**
     * Build a crisp inline SVG data URL or SVG string for HTML flag rendering
     * so flags also look sharp in DOM cards on Windows/Linux.
     */
    function createFlagCanvasElement(countryCode, width = 42, height = 28, radius = 4) {
        const canvas = document.createElement('canvas');
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
        canvas.style.width = `${width}px`;
        canvas.style.height = `${height}px`;
        canvas.className = 'inline-block shrink-0 align-middle rounded-[4px]';
        canvas.setAttribute('aria-hidden', 'true');
        const ctx = canvas.getContext('2d');
        if (ctx) {
            ctx.scale(dpr, dpr);
            drawCountryFlag(ctx, countryCode, 0, 0, width, height, radius);
        }
        return canvas;
    }

    const api = {
        codeToFlagEmoji,
        getCountryMeta,
        getCountryMetaByCode,
        drawCountryFlag,
        createFlagCanvasElement
    };

    if (typeof module !== 'undefined' && module.exports) {
        module.exports = api;
    } else {
        root.CountryFlags = api;
    }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof self !== 'undefined' ? self : this));
