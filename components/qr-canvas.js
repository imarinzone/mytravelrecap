/**
 * Zero-dependency ISO/IEC 18004 QR Code Generator (Byte Mode, Error Correction Level M, Versions 1–12)
 * Renders crisp, scannable QR codes onto HTML5 Canvas for the Digital Passport passbook.
 */
(function (root, factory) {
    if (typeof module === 'object' && module.exports) {
        module.exports = factory();
    } else {
        root.QRCodeCanvas = factory();
    }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof self !== 'undefined' ? self : this), function () {
    'use strict';

    // GF(256) lookup tables with primitive polynomial 0x11D
    const EXP = new Uint8Array(512);
    const LOG = new Uint8Array(256);
    (function initGalois() {
        let x = 1;
        for (let i = 0; i < 255; i++) {
            EXP[i] = x;
            LOG[x] = i;
            x <<= 1;
            if (x & 0x100) x ^= 0x11d;
        }
        for (let i = 255; i < 512; i++) {
            EXP[i] = EXP[i - 255];
        }
    })();

    function gfMul(a, b) {
        if (a === 0 || b === 0) return 0;
        return EXP[LOG[a] + LOG[b]];
    }

    function rsGeneratorPoly(degree) {
        let poly = [1];
        for (let i = 0; i < degree; i++) {
            const next = new Array(poly.length + 1).fill(0);
            const factor = EXP[i];
            for (let j = 0; j < poly.length; j++) {
                next[j] ^= poly[j];
                next[j + 1] ^= gfMul(poly[j], factor);
            }
            poly = next;
        }
        return poly;
    }

    function rsRemainder(dataBytes, ecCount) {
        const gen = rsGeneratorPoly(ecCount);
        const rem = new Uint8Array(ecCount);
        for (let i = 0; i < dataBytes.length; i++) {
            const factor = dataBytes[i] ^ rem[0];
            rem.copyWithin(0, 1);
            rem[ecCount - 1] = 0;
            if (factor !== 0) {
                for (let j = 0; j < ecCount; j++) {
                    rem[j] ^= gfMul(gen[j + 1], factor);
                }
            }
        }
        return rem;
    }

    // ISO/IEC 18004 Table 9 — Error Correction Level M, Versions 1..12
    // [version, dataCodewords, ecPerBlock, g1Blocks, g1Data, g2Blocks, g2Data, alignCenters]
    const VERSION_SPECS = [
        null,
        [1, 16, 10, 1, 16, 0, 0, []],
        [2, 28, 16, 1, 28, 0, 0, [6, 18]],
        [3, 44, 26, 1, 44, 0, 0, [6, 22]],
        [4, 64, 18, 2, 32, 0, 0, [6, 26]],
        [5, 86, 24, 2, 43, 0, 0, [6, 30]],
        [6, 108, 16, 4, 27, 0, 0, [6, 34]],
        [7, 124, 18, 4, 31, 0, 0, [6, 22, 38]],
        [8, 154, 22, 2, 38, 2, 39, [6, 24, 42]],
        [9, 182, 22, 3, 36, 2, 37, [6, 26, 46]],
        [10, 216, 26, 4, 43, 1, 44, [6, 28, 50]],
        [11, 254, 30, 1, 50, 4, 51, [6, 30, 54]],
        [12, 290, 22, 6, 36, 2, 37, [6, 32, 58]]
    ];

    function utf8Bytes(str) {
        if (typeof TextEncoder !== 'undefined') {
            return Array.from(new TextEncoder().encode(String(str || '')));
        }
        const out = [];
        const s = String(str || '');
        for (let i = 0; i < s.length; i++) {
            const c = s.charCodeAt(i);
            if (c < 0x80) out.push(c);
            else if (c < 0x800) {
                out.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f));
            } else {
                out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
            }
        }
        return out;
    }

    function pickVersion(byteLen) {
        for (let v = 1; v < VERSION_SPECS.length; v++) {
            const spec = VERSION_SPECS[v];
            const dataCapBytes = spec[1];
            const headerBits = 4 + (v <= 9 ? 8 : 16);
            const maxBytes = Math.floor((dataCapBytes * 8 - headerBits) / 8);
            if (byteLen <= maxBytes) return v;
        }
        return VERSION_SPECS.length - 1;
    }

    function buildCodewords(bytes, version) {
        const spec = VERSION_SPECS[version];
        const dataCap = spec[1];
        const ecPerBlock = spec[2];
        const g1Blocks = spec[3];
        const g1Data = spec[4];
        const g2Blocks = spec[5];
        const g2Data = spec[6];

        const bits = [];
        const pushBits = (val, len) => {
            for (let i = len - 1; i >= 0; i--) {
                bits.push((val >>> i) & 1);
            }
        };

        const countBits = version <= 9 ? 8 : 16;
        const maxBytes = Math.floor((dataCap * 8 - (4 + countBits)) / 8);
        const payload = bytes.slice(0, maxBytes);

        // Mode indicator: Byte (0100)
        pushBits(0b0100, 4);
        pushBits(payload.length, countBits);
        for (let i = 0; i < payload.length; i++) {
            pushBits(payload[i], 8);
        }

        const totalDataBits = dataCap * 8;
        const termLen = Math.min(4, totalDataBits - bits.length);
        for (let i = 0; i < termLen; i++) bits.push(0);
        while (bits.length % 8 !== 0) bits.push(0);

        const dataCW = [];
        for (let i = 0; i < bits.length; i += 8) {
            let b = 0;
            for (let k = 0; k < 8; k++) b = (b << 1) | bits[i + k];
            dataCW.push(b);
        }

        const padBytes = [0xec, 0x11];
        let pIdx = 0;
        while (dataCW.length < dataCap) {
            dataCW.push(padBytes[pIdx & 1]);
            pIdx++;
        }

        // Split into RS blocks & compute ECC
        const dataBlocks = [];
        const ecBlocks = [];
        let offset = 0;
        for (let i = 0; i < g1Blocks; i++) {
            const blk = dataCW.slice(offset, offset + g1Data);
            offset += g1Data;
            dataBlocks.push(blk);
            ecBlocks.push(rsRemainder(blk, ecPerBlock));
        }
        for (let i = 0; i < g2Blocks; i++) {
            const blk = dataCW.slice(offset, offset + g2Data);
            offset += g2Data;
            dataBlocks.push(blk);
            ecBlocks.push(rsRemainder(blk, ecPerBlock));
        }

        // Interleave data codewords, then EC codewords
        const finalCW = [];
        const maxDataLen = Math.max(g1Data, g2Data);
        for (let i = 0; i < maxDataLen; i++) {
            for (let b = 0; b < dataBlocks.length; b++) {
                if (i < dataBlocks[b].length) finalCW.push(dataBlocks[b][i]);
            }
        }
        for (let i = 0; i < ecPerBlock; i++) {
            for (let b = 0; b < ecBlocks.length; b++) {
                finalCW.push(ecBlocks[b][i]);
            }
        }
        return finalCW;
    }

    function computeFormatBits(mask) {
        // EC Level M = 00
        const data = mask & 0x7;
        let rem = data << 10;
        for (let i = 4; i >= 0; i--) {
            if ((rem >>> (i + 10)) & 1) {
                rem ^= 0x537 << i;
            }
        }
        return ((data << 10) | rem) ^ 0x5412;
    }

    function computeVersionBits(version) {
        let rem = version << 12;
        for (let i = 5; i >= 0; i--) {
            if ((rem >>> (i + 12)) & 1) {
                rem ^= 0x1f25 << i;
            }
        }
        return (version << 12) | rem;
    }

    function maskBit(mask, r, c) {
        switch (mask) {
            case 0: return (r + c) % 2 === 0;
            case 1: return r % 2 === 0;
            case 2: return c % 3 === 0;
            case 3: return (r + c) % 3 === 0;
            case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
            case 5: return ((r * c) % 2) + ((r * c) % 3) === 0;
            case 6: return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
            case 7: return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
            default: return false;
        }
    }

    function createBaseMatrix(version) {
        const size = version * 4 + 17;
        const modules = Array.from({ length: size }, () => new Uint8Array(size));
        const isFunc = Array.from({ length: size }, () => new Uint8Array(size));

        const setFunc = (r, c, dark) => {
            if (r < 0 || r >= size || c < 0 || c >= size) return;
            modules[r][c] = dark ? 1 : 0;
            isFunc[r][c] = 1;
        };

        // Finder patterns + separators
        const drawFinder = (tr, tc) => {
            for (let dr = -1; dr <= 7; dr++) {
                for (let dc = -1; dc <= 7; dc++) {
                    const r = tr + dr;
                    const c = tc + dc;
                    if (r < 0 || r >= size || c < 0 || c >= size) continue;
                    const dist = Math.max(Math.abs(dr - 3), Math.abs(dc - 3));
                    const dark = dist !== 2 && dist !== 4;
                    setFunc(r, c, dark);
                }
            }
        };
        drawFinder(0, 0);
        drawFinder(0, size - 7);
        drawFinder(size - 7, 0);

        // Timing patterns
        for (let i = 8; i < size - 8; i++) {
            setFunc(6, i, i % 2 === 0);
            setFunc(i, 6, i % 2 === 0);
        }

        // Alignment patterns
        const centers = VERSION_SPECS[version][7];
        for (let i = 0; i < centers.length; i++) {
            for (let j = 0; j < centers.length; j++) {
                const cr = centers[i];
                const cc = centers[j];
                if (isFunc[cr][cc]) continue;
                for (let dr = -2; dr <= 2; dr++) {
                    for (let dc = -2; dc <= 2; dc++) {
                        const dist = Math.max(Math.abs(dr), Math.abs(dc));
                        setFunc(cr + dr, cc + dc, dist !== 1);
                    }
                }
            }
        }

        // Reserve format info cells + dark module
        for (let i = 0; i <= 8; i++) {
            if (i !== 6) {
                setFunc(8, i, false);
                setFunc(i, 8, false);
            }
        }
        for (let i = 0; i < 8; i++) {
            setFunc(8, size - 1 - i, false);
        }
        for (let i = 0; i < 7; i++) {
            setFunc(size - 1 - i, 8, false);
        }
        setFunc(size - 8, 8, true); // Dark module

        // Version info for versions >= 7
        if (version >= 7) {
            const vBits = computeVersionBits(version);
            for (let i = 0; i < 18; i++) {
                const dark = ((vBits >>> i) & 1) === 1;
                const a = Math.floor(i / 3);
                const b = (i % 3) + size - 11;
                setFunc(a, b, dark);
                setFunc(b, a, dark);
            }
        }

        return { size, modules, isFunc };
    }

    function placeDataAndApplyMask(base, codewords, mask) {
        const size = base.size;
        const modules = base.modules.map((row) => new Uint8Array(row));
        const isFunc = base.isFunc;

        let bitIdx = 0;
        const totalBits = codewords.length * 8;
        let upward = true;

        for (let right = size - 1; right >= 1; right -= 2) {
            if (right === 6) right = 5;
            for (let step = 0; step < size; step++) {
                const r = upward ? size - 1 - step : step;
                for (let dx = 0; dx < 2; dx++) {
                    const c = right - dx;
                    if (isFunc[r][c]) continue;
                    let dark = false;
                    if (bitIdx < totalBits) {
                        const cw = codewords[bitIdx >>> 3];
                        dark = ((cw >>> (7 - (bitIdx & 7))) & 1) === 1;
                        bitIdx++;
                    }
                    if (maskBit(mask, r, c)) dark = !dark;
                    modules[r][c] = dark ? 1 : 0;
                }
            }
            upward = !upward;
        }

        // Write format bits
        const fmt = computeFormatBits(mask);
        const topLeftCoords = [
            [8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5], [8, 7], [8, 8],
            [7, 8], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8]
        ];
        for (let i = 0; i < 15; i++) {
            const bit = (fmt >>> (14 - i)) & 1;
            modules[topLeftCoords[i][0]][topLeftCoords[i][1]] = bit;
            if (i < 7) {
                modules[size - 1 - i][8] = bit;
            } else {
                modules[8][size - 15 + i] = bit;
            }
        }

        return modules;
    }

    function scorePenalty(modules) {
        const size = modules.length;
        let penalty = 0;

        // N1: adjacent same-color runs
        for (let r = 0; r < size; r++) {
            let runColor = modules[r][0];
            let runLen = 1;
            for (let c = 1; c < size; c++) {
                if (modules[r][c] === runColor) {
                    runLen++;
                } else {
                    if (runLen >= 5) penalty += 3 + (runLen - 5);
                    runColor = modules[r][c];
                    runLen = 1;
                }
            }
            if (runLen >= 5) penalty += 3 + (runLen - 5);
        }
        for (let c = 0; c < size; c++) {
            let runColor = modules[0][c];
            let runLen = 1;
            for (let r = 1; r < size; r++) {
                if (modules[r][c] === runColor) {
                    runLen++;
                } else {
                    if (runLen >= 5) penalty += 3 + (runLen - 5);
                    runColor = modules[r][c];
                    runLen = 1;
                }
            }
            if (runLen >= 5) penalty += 3 + (runLen - 5);
        }

        // N2: 2x2 blocks
        for (let r = 0; r < size - 1; r++) {
            for (let c = 0; c < size - 1; c++) {
                const v = modules[r][c];
                if (v === modules[r][c + 1] && v === modules[r + 1][c] && v === modules[r + 1][c + 1]) {
                    penalty += 3;
                }
            }
        }

        // N4: dark ratio balance
        let darkCount = 0;
        for (let r = 0; r < size; r++) {
            for (let c = 0; c < size; c++) darkCount += modules[r][c];
        }
        const pct = (darkCount * 100) / (size * size);
        penalty += Math.floor(Math.abs(pct - 50) / 5) * 10;

        return penalty;
    }

    function encodeQRMatrix(text) {
        const bytes = utf8Bytes(text);
        const version = pickVersion(bytes.length);
        const codewords = buildCodewords(bytes, version);
        const base = createBaseMatrix(version);

        let bestMask = 0;
        let bestScore = Infinity;
        let bestModules = null;
        for (let m = 0; m < 8; m++) {
            const candidate = placeDataAndApplyMask(base, codewords, m);
            const score = scorePenalty(candidate);
            if (score < bestScore) {
                bestScore = score;
                bestMask = m;
                bestModules = candidate;
            }
        }
        return {
            version,
            mask: bestMask,
            size: base.size,
            modules: bestModules
        };
    }

    function drawQRCode(ctx, text, x, y, size, opts = {}) {
        const qr = encodeQRMatrix(text);
        const quiet = opts.quietModules != null ? opts.quietModules : 3;
        const totalModules = qr.size + quiet * 2;
        const cell = size / totalModules;
        const bg = opts.bg || '#FFFFFF';
        const fg = opts.fg || '#182233';
        const radius = opts.radius || 0;

        ctx.save();
        if (radius > 0) {
            const r = Math.min(radius, size / 2);
            ctx.beginPath();
            ctx.moveTo(x + r, y);
            ctx.lineTo(x + size - r, y);
            ctx.quadraticCurveTo(x + size, y, x + size, y + r);
            ctx.lineTo(x + size, y + size - r);
            ctx.quadraticCurveTo(x + size, y + size, x + size - r, y + size);
            ctx.lineTo(x + r, y + size);
            ctx.quadraticCurveTo(x, y + size, x, y + size - r);
            ctx.lineTo(x, y + r);
            ctx.quadraticCurveTo(x, y, x + r, y);
            ctx.closePath();
            ctx.fillStyle = bg;
            ctx.fill();
            ctx.clip();
        } else {
            ctx.fillStyle = bg;
            ctx.fillRect(x, y, size, size);
        }

        ctx.fillStyle = fg;
        // Slight overlap (0.04*cell) prevents subpixel hairlines when scaled
        const drawW = cell + Math.min(0.4, cell * 0.04);
        for (let r = 0; r < qr.size; r++) {
            const py = y + (r + quiet) * cell;
            for (let c = 0; c < qr.size; c++) {
                if (qr.modules[r][c]) {
                    const px = x + (c + quiet) * cell;
                    ctx.fillRect(px, py, drawW, drawW);
                }
            }
        }
        ctx.restore();
        return qr;
    }

    return {
        encodeQRMatrix,
        drawQRCode
    };
});
