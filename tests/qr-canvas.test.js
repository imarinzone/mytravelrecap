const QRCodeCanvas = require('../components/qr-canvas');

function assertFinderPattern(matrix, top, left) {
    for (let r = 0; r < 7; r++) {
        for (let c = 0; c < 7; c++) {
            const onOuter = r === 0 || r === 6 || c === 0 || c === 6;
            const onInner = r >= 2 && r <= 4 && c >= 2 && c <= 4;
            const expected = onOuter || onInner ? 1 : 0;
            expect(matrix[top + r][left + c]).toBe(expected);
        }
    }
}

describe('QRCodeCanvas ISO/IEC 18004 encoder', () => {
    test('encodes short text with valid finder, timing, and dark module', () => {
        const res = QRCodeCanvas.encodeQRMatrix('https://mytravelrecap.app');
        expect(res.version).toBeGreaterThanOrEqual(2);
        expect(res.size).toBe(res.version * 4 + 17);
        expect(res.modules.length).toBe(res.size);
        expect(res.modules[0].length).toBe(res.size);

        assertFinderPattern(res.modules, 0, 0);
        assertFinderPattern(res.modules, 0, res.size - 7);
        assertFinderPattern(res.modules, res.size - 7, 0);

        // Dark module always at (4*version + 9, 8) == (size - 8, 8)
        expect(res.modules[res.size - 8][8]).toBe(1);

        // Alternating timing pattern along row 6 and col 6 between finders
        for (let i = 8; i < res.size - 8; i++) {
            const expected = i % 2 === 0 ? 1 : 0;
            expect(res.modules[6][i]).toBe(expected);
            expect(res.modules[i][6]).toBe(expected);
        }
    });

    test('encodes long leaderboard URL with userId query parameter cleanly', () => {
        const url = 'https://ais-pre-jofrstehsg4wsd4bzv7r6j-625863514397.asia-southeast1.run.app/leaderboard?userId=42';
        const res = QRCodeCanvas.encodeQRMatrix(url);
        expect(res.version).toBeGreaterThanOrEqual(5);
        expect(res.version).toBeLessThanOrEqual(12);
        expect(res.size).toBe(res.version * 4 + 17);

        assertFinderPattern(res.modules, 0, 0);
        assertFinderPattern(res.modules, 0, res.size - 7);
        assertFinderPattern(res.modules, res.size - 7, 0);
        expect(res.modules[res.size - 8][8]).toBe(1);
    });

    test('produces distinct matrices for different userId values', () => {
        const a = QRCodeCanvas.encodeQRMatrix('https://example.com/leaderboard?userId=1');
        const b = QRCodeCanvas.encodeQRMatrix('https://example.com/leaderboard?userId=2');
        expect(a.size).toBe(b.size);
        let diffs = 0;
        for (let r = 0; r < a.size; r++) {
            for (let c = 0; c < a.size; c++) {
                if (a.modules[r][c] !== b.modules[r][c]) diffs++;
            }
        }
        expect(diffs).toBeGreaterThan(10);
    });

    test('drawQRCode paints quiet zone and dark modules onto a 2D context', () => {
        const fillRects = [];
        const mockCtx = {
            save: jest.fn(),
            restore: jest.fn(),
            fillStyle: '',
            fillRect: jest.fn((x, y, w, h) => fillRects.push({ x, y, w, h }))
        };

        const qr = QRCodeCanvas.drawQRCode(mockCtx, 'https://example.com/leaderboard?userId=7', 10, 20, 160, {
            fg: '#0B1B34',
            bg: '#FFFFFF',
            quietModules: 2
        });

        expect(qr).toBeTruthy();
        expect(qr.size).toBeGreaterThanOrEqual(21);
        expect(fillRects.length).toBeGreaterThan(50);
        // First fillRect is background quiet zone
        expect(fillRects[0]).toEqual({ x: 10, y: 20, w: 160, h: 160 });
    });
});
