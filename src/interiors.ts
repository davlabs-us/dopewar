import Phaser from 'phaser';
import type { Theme } from './data.ts';

// House interiors: one screen per city with themed decor, a window onto the city,
// and the person who lives there. The room is 1100 x 620; the wall ends at
// BASEBOARD and people stand at FLOOR_Y.
type G = Phaser.GameObjects.Graphics;
export type Label = (x: number, y: number, text: string, size: number, color: string, glow?: string) => void;
export const FLOOR_Y = 548;
export const DOOR = { x: 40, w: 110 };
export const BASEBOARD = 450;
export const P = (x: number, y: number) => new Phaser.Geom.Point(x, y);

export function box(g: G, x: number, y: number, w: number, h: number, c: number, a = 1) { g.fillStyle(c, a); g.fillRect(x, y, w, h); }
export function star(g: G, cx: number, cy: number, r: number, c: number) {
    g.fillStyle(c);
    g.fillPoints(Array.from({ length: 10 }, (_, i) => {
        const a = -Math.PI / 2 + i * Math.PI / 5, d = i % 2 ? r * .42 : r;
        return P(cx + Math.cos(a) * d, cy + Math.sin(a) * d);
    }), true);
}
export function shell(g: G, wall: number, trim: number, floor: number, seam: number) {
    box(g, 0, 0, 1100, BASEBOARD, wall);
    box(g, 0, 0, 1100, 16, trim);
    box(g, 0, BASEBOARD, 1100, 170, floor);
    for (let y = BASEBOARD + 22; y < 620; y += 26 + (y - BASEBOARD) * .12)
        box(g, 0, y, 1100, 2, seam);
    box(g, 0, BASEBOARD - 12, 1100, 14, trim);
}
export function door(g: G, color: number, label: Label) {
    const { x, w } = DOOR;
    box(g, x - 8, 232, w + 16, BASEBOARD - 232, 0x2a2420);
    box(g, x, 240, w, BASEBOARD - 240, color);
    g.fillStyle(0x000000, .12);
    g.fillRect(x + 12, 254, w - 24, 76);
    g.fillRect(x + 12, 344, w - 24, 90);
    g.fillStyle(0xd8c070);
    g.fillCircle(x + w - 16, 350, 5);
    g.fillStyle(0x14221a, .85);
    g.fillRoundedRect(x + 4, 206, 72, 24, 5);
    label(x + 12, 210, '← OUT', 12, '#f4efe0');
}
export function plant(g: G, x: number, big = false) {
    const s = big ? 1.5 : 1;
    box(g, x - 16 * s, BASEBOARD + 30 - 34 * s, 32 * s, 34 * s, 0xb4643c);
    g.fillStyle(0x3f7a4f);
    for (let i = 0; i < 7; i++)
        g.fillEllipse(x + Math.cos(i * .9) * 20 * s, BASEBOARD + 30 - 34 * s - 18 * s + Math.sin(i * .9) * 10 * s - 10 * s, 26 * s, 14 * s);
}
export function frame(g: G, x: number, y: number, w: number, h: number, edge: number, inner: (x: number, y: number, w: number, h: number) => void) {
    box(g, x - 7, y - 7, w + 14, h + 14, edge);
    inner(x, y, w, h);
}
function sofa(g: G, x: number, w: number, color: number, cushion: number) {
    const y = BASEBOARD + 30;
    g.fillStyle(0x000000, .2);
    g.fillEllipse(x + w / 2, y + 4, w + 20, 14);
    box(g, x, y - 100, w, 60, color);
    box(g, x - 14, y - 66, 24, 66, color);
    box(g, x + w - 10, y - 66, 24, 66, color);
    box(g, x + 8, y - 48, w - 16, 30, cushion);
    box(g, x, y - 18, w, 14, color);
    box(g, x + 4, y - 4, 6, 6, 0x2a2420);
    box(g, x + w - 10, y - 4, 6, 6, 0x2a2420);
}
// Sky bands, then city-specific shapes, then the window frame on top.
export function windowView(g: G, theme: Theme, x: number, y: number, w: number, h: number, frameColor: number, mullions = 1) {
    const skies: Record<Theme, [number, number]> = {
        pines: [0x9dbcc0, 0xd2e0d8], hills: [0x9fbccc, 0xe0e8e2], palms: [0xe88f68, 0xf7dba0], neon: [0x16122e, 0x4a2b58],
        peaks: [0x9fbccb, 0xe3ebe8], rockies: [0x6f9cc4, 0xd7e4ea], lake: [0x3a4f78, 0xd99a7a], texas: [0x5f9fd0, 0xf2deb0],
        beach: [0x4fb6cf, 0xbfeaf0], capitol: [0xa7b8c9, 0xece6d6], metro: [0xb48f86, 0xedd2ac]
    };
    const [top, bottom] = skies[theme];
    const a = Phaser.Display.Color.ValueToColor(top), b = Phaser.Display.Color.ValueToColor(bottom);
    for (let i = 0; i < 12; i++) {
        const c = Phaser.Display.Color.Interpolate.ColorWithColor(a, b, 11, i);
        box(g, x, y + i * h / 12, w, h / 12 + 1, Phaser.Display.Color.GetColor(c.r, c.g, c.b));
    }
    const base = y + h;
    const tri = (cx: number, peak: number, half: number, c: number) => { g.fillStyle(c); g.fillTriangle(cx - half, base, cx, peak, cx + half, base); };
    const towers = (heights: number[], c: number, lit: number) => {
        heights.forEach((t, i) => {
            const bw = w / heights.length;
            box(g, x + i * bw + 2, base - t * h, bw - 4, t * h, c);
            for (let wy = base - t * h + 8; wy < base - 6; wy += 12)
                box(g, x + i * bw + 7, wy, 4, 5, lit, .8);
        });
    };
    switch (theme) {
        case 'pines':
            tri(x + w * .6, y + h * .2, w * .4, 0xa3b6c0);
            g.fillStyle(0xf4f7f5);
            g.fillTriangle(x + w * .6 - 26, y + h * .2 + 30, x + w * .6, y + h * .2, x + w * .6 + 26, y + h * .2 + 30);
            for (let i = 0; i < 9; i++)
                tri(x + 18 + i * (w - 36) / 8, base - 60 - (i % 3) * 18, 16, 0x3e6b55);
            break;
        case 'hills': {
            box(g, x, base - h * .3, w, h * .3, 0x6e97a8);
            g.fillStyle(0xc0452e);
            box(g, x, base - h * .38, w, 6, 0xc0452e);
            for (const t of [x + w * .28, x + w * .72]) {
                box(g, t - 8, y + h * .18, 5, h * .5, 0xc0452e);
                box(g, t + 3, y + h * .18, 5, h * .5, 0xc0452e);
                box(g, t - 8, y + h * .3, 16, 4, 0xc0452e);
            }
            g.lineStyle(2, 0xc0452e);
            g.beginPath();
            for (let i = 0; i <= 20; i++) {
                const px = x + w * .28 + i / 20 * w * .44, t = (i - 10) / 10;
                const py = y + h * .2 + (1 - t * t) * h * .38;
                if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
            }
            g.strokePath();
            break;
        }
        case 'palms': {
            g.fillStyle(0xffe1a0);
            g.fillCircle(x + w * .7, base - h * .25, h * .12);
            // The hill is the top half of an ellipse, kept inside the glass.
            g.fillStyle(0xb07a5a);
            g.fillPoints([...Array.from({ length: 21 }, (_, i) => {
                const t = Math.PI * i / 20;
                return P(Phaser.Math.Clamp(x + w * .3 - Math.cos(t) * w * .45, x, x + w), base - Math.sin(t) * h * .25);
            }), P(x + w * .75, base)], true);
            for (let i = 0; i < 9; i++)
                box(g, x + w * .08 + i * w * .052, base - h * .23, w * .04, h * .045, 0xf6f1e4);
            for (const px of [x + w * .12, x + w * .85, x + w * .62]) {
                box(g, px, base - h * .55, 4, h * .55, 0x5a3e30);
                g.fillStyle(0x3d3a2c);
                for (let j = 0; j < 6; j++)
                    g.fillEllipse(px + 2 + Math.cos(j * 1.05) * 16, base - h * .55 + Math.sin(j * 1.05) * 6, 34, 7);
            }
            break;
        }
        case 'neon': {
            towers([.5, .8, .6, .95, .7, .55], 0x2c2347, 0xffd77a);
            const neon = [0xff4fd8, 0x4ff0ff, 0xffe14f];
            [.2, .45, .7].forEach((f, i) => box(g, x + w * f, base - h * .7, 3, h * .5, neon[i]));
            break;
        }
        case 'peaks':
        case 'rockies':
            for (let i = 0; i < 3; i++) {
                const cx = x + w * (.18 + i * .32), peak = y + h * (.15 + (i % 2) * .15);
                tri(cx, peak, w * .18, theme === 'peaks' ? 0x899baa : 0x7584a8);
                g.fillStyle(0xf2f5f6);
                g.fillTriangle(cx - 22, peak + 26, cx, peak, cx + 22, peak + 26);
            }
            if (theme === 'rockies')
                for (let i = 0; i < 10; i++)
                    tri(x + 14 + i * (w - 28) / 9, base - 30 - (i % 2) * 14, 11, 0x35604a);
            break;
        case 'lake':
            box(g, x, base - h * .28, w, h * .28, 0x2e5468);
            towers([.4, .6, .9, .5, .7, .45, .55], 0x1f2a3a, 0xf2d48a);
            box(g, x + w / 7 * 2 + 18, base - h * .9 - 22, 3, 22, 0x1f2a3a);
            box(g, x + w / 7 * 3 - 22, base - h * .9 - 22, 3, 22, 0x1f2a3a);
            box(g, x, base - h * .28, w, h * .28, 0x2e5468, .55);
            break;
        case 'texas':
            box(g, x, base - h * .22, w, h * .22, 0xc9b48a);
            g.fillStyle(0x6d5a48);
            g.fillTriangle(x + w * .3 - 12, base - h * .1, x + w * .3, base - h * .38, x + w * .3 + 12, base - h * .1);
            box(g, x + w * .3 - 30, base - h * .4, 50, 6, 0x6d5a48);
            box(g, x + w * .7 - 4, base - h * .7, 8, h * .6, 0x8c8f8a);
            g.fillStyle(0x8c8f8a);
            g.fillCircle(x + w * .7, base - h * .72, 20);
            break;
        case 'beach':
            box(g, x, base - h * .42, w, h * .3, 0x2ea6bf);
            for (let i = 0; i < 6; i++)
                box(g, x + 20 + i * w / 6, base - h * .36 + (i % 2) * 14, 30, 3, 0xbfeef2);
            box(g, x, base - h * .12, w, h * .12, 0xf2dfb2);
            box(g, x + w * .8, base - h * .7, 5, h * .62, 0x7a5a40);
            g.fillStyle(0x4c8a4a);
            for (let j = 0; j < 6; j++)
                g.fillEllipse(x + w * .8 + 2 + Math.cos(j * 1.05) * 20, base - h * .7 + Math.sin(j * 1.05) * 7, 44, 9);
            break;
        case 'capitol': {
            const cx = x + w / 2;
            box(g, x, base - h * .15, w, h * .15, 0x9db09a);
            box(g, cx - w * .32, base - h * .38, w * .64, h * .24, 0xf2ede0);
            box(g, cx - w * .12, base - h * .55, w * .24, h * .17, 0xf2ede0);
            g.fillStyle(0xf2ede0);
            g.fillCircle(cx, base - h * .55, w * .11);
            box(g, cx - 4, base - h * .78, 8, h * .12, 0xf2ede0);
            for (let px = cx - w * .3; px < cx + w * .3; px += 12)
                box(g, px, base - h * .34, 4, h * .18, 0xc9c2b0);
            break;
        }
        case 'metro':
            towers([.55, .75, .5, .95, .65, .8, .45], 0x7e7076, 0xf0d898);
            box(g, x + w / 7 * 3 + w / 14 - 2, y + h * .02, 4, h * .05, 0x7e7076);
            for (const f of [.12, .62]) {
                box(g, x + w * f, base - h * .62, 22, 18, 0x5e5253);
                g.fillStyle(0x5e5253);
                g.fillTriangle(x + w * f - 3, base - h * .62, x + w * f + 11, base - h * .62 - 12, x + w * f + 25, base - h * .62);
            }
            break;
    }
    g.lineStyle(10, frameColor);
    g.strokeRect(x, y, w, h);
    g.lineStyle(6, frameColor);
    for (let i = 1; i <= mullions; i++)
        g.lineBetween(x + w * i / (mullions + 1), y, x + w * i / (mullions + 1), y + h);
    g.lineBetween(x, y + h * .5, x + w, y + h * .5);
    box(g, x - 16, y + h + 4, w + 32, 10, frameColor);
}

export function drawRoom(g: G, theme: Theme, label: Label) {
    switch (theme) {
        case 'pines': {
            // Log cabin: stacked logs, wood stove, antlers, plaid armchair.
            shell(g, 0x8a5a36, 0x5d3a22, 0x6b4426, 0x553420);
            for (let y = 16; y < BASEBOARD - 12; y += 30) {
                box(g, 0, y, 1100, 28, y % 60 < 30 ? 0x94643c : 0x84552f);
                box(g, 0, y + 26, 1100, 3, 0x5d3a22);
            }
            windowView(g, theme, 420, 90, 260, 200, 0x4a2e1a);
            door(g, 0x6e4226, label);
            g.lineStyle(6, 0xe8dcc0);
            for (const s of [-1, 1]) {
                g.lineBetween(560 + s * 10, 52, 560 + s * 50, 30);
                g.lineBetween(560 + s * 34, 40, 560 + s * 42, 18);
                g.lineBetween(560 + s * 46, 32, 560 + s * 66, 22);
            }
            box(g, 548, 46, 24, 18, 0x4a2e1a);
            box(g, 905, 40, 22, 300, 0x26262a);
            box(g, 870, 330, 92, 110, 0x26262a);
            box(g, 885, 350, 62, 46, 0x111114);
            g.fillStyle(0xf08a2a);
            g.fillEllipse(916, 384, 44, 22);
            g.fillStyle(0xffd060);
            g.fillEllipse(916, 388, 22, 12);
            for (let i = 0; i < 12; i++) {
                g.fillStyle(0x9a6b3c);
                g.fillCircle(990 + (i % 4) * 22, 470 - Math.floor(i / 4) * 20, 10);
                g.fillStyle(0xd9b07a);
                g.fillCircle(990 + (i % 4) * 22, 470 - Math.floor(i / 4) * 20, 5);
            }
            g.fillStyle(0xa2453a);
            g.fillEllipse(560, 540, 360, 60);
            g.fillStyle(0x3c5a44);
            g.fillEllipse(560, 540, 260, 40);
            g.fillStyle(0xd9b07a);
            g.fillEllipse(560, 540, 150, 22);
            sofa(g, 200, 150, 0x5d3a24, 0x7a4c2e);
            for (let i = 0; i < 6; i++)
                for (let j = 0; j < 3; j++)
                    box(g, 214 + i * 20, 392 + j * 14, 20, 14, (i + j) % 2 ? 0xb3312c : 0x1d1d1d);
            break;
        }
        case 'hills': {
            // Victorian painted lady: striped wallpaper, wainscoting, a disco ball, a pride flag.
            shell(g, 0xe9d8c4, 0xf6efe5, 0x8a5a3a, 0x6e4628);
            for (let x = 0; x < 1100; x += 24)
                box(g, x, 16, 10, 320, 0xdec8b0);
            box(g, 0, 330, 1100, 108, 0x6e3b52);
            for (let x = 10; x < 1100; x += 110) {
                g.lineStyle(2, 0x8e5670);
                g.strokeRect(x, 346, 90, 76);
            }
            windowView(g, theme, 400, 70, 300, 220, 0xf6efe5, 2);
            door(g, 0x6e3b52, label);
            frame(g, 190, 90, 120, 80, 0x3a2418, (x, y, w, h) => {
                [0xe0402e, 0xf08a2a, 0xf2d03a, 0x3fa04a, 0x2f5fbf, 0x7a3a9a].forEach((c, i) => box(g, x, y + i * h / 6, w, h / 6 + 1, c));
            });
            g.lineStyle(2, 0x8a8a8a);
            g.lineBetween(790, 16, 790, 90);
            g.fillStyle(0xc9ccd2);
            g.fillCircle(790, 110, 22);
            g.fillStyle(0xffffff);
            for (let i = 0; i < 12; i++)
                g.fillRect(776 + (i % 4) * 8, 96 + Math.floor(i / 4) * 9, 5, 5);
            sofa(g, 840, 210, 0x2a1810, 0x3a2418);
            g.fillStyle(0x1a0e08);
            for (let i = 0; i < 8; i++)
                g.fillCircle(866 + i * 22, 410, 2.5);
            box(g, 200, 400, 100, 8, 0x3a2418);
            box(g, 214, 408, 8, 72, 0x3a2418);
            box(g, 278, 408, 8, 72, 0x3a2418);
            box(g, 214, 380, 72, 20, 0x2a2a2a);
            g.fillStyle(0x111111);
            g.fillCircle(250, 386, 14);
            plant(g, 360);
            break;
        }
        case 'palms': {
            // Hollywood hills loft: floor-to-ceiling glass, ring light, neon sign.
            shell(g, 0xf4f1ea, 0xe4ded2, 0xd9cbb3, 0xcdbea4);
            windowView(g, theme, 380, 40, 400, 390, 0x2a2a2a, 2);
            door(g, 0xd8cfc0, label);
            label(170, 100, 'GOOD VIBES', 30, '#ff6fb5', '#ff6fb5');
            sofa(g, 170, 180, 0xf8f6f0, 0xeae6dc);
            box(g, 190, 400, 40, 26, 0xf6b8c8);
            box(g, 300, 400, 40, 26, 0xa8e3d2);
            g.lineStyle(3, 0x2a2a2a);
            g.lineBetween(900, 470, 900, 230);
            g.lineBetween(900, 470, 870, 480);
            g.lineBetween(900, 470, 930, 480);
            g.fillStyle(0xffffff, .25);
            g.fillCircle(900, 200, 64);
            g.lineStyle(12, 0xfffbf0);
            g.strokeCircle(900, 200, 44);
            plant(g, 1030, true);
            break;
        }
        case 'neon': {
            // Vegas lounge: velvet walls, casino carpet, slot machine, LUCKY sign.
            shell(g, 0x5a1530, 0xc9a43a, 0x2a1440, 0x1e0e30);
            for (let x = 0; x < 1100; x += 40)
                box(g, x, 16, 2, 422, 0x7a2448);
            const carpet = [0xc0282d, 0x2fa3a3, 0xe8c040];
            for (let x = 0; x < 1100; x += 36)
                for (let y = 470; y < 620; y += 30) {
                    g.fillStyle(carpet[(x / 36 + y / 30) % 3 | 0], .7);
                    g.fillTriangle(x + 18, y, x + 8, y + 10, x + 28, y + 10);
                }
            windowView(g, theme, 420, 80, 280, 220, 0xc9a43a);
            door(g, 0x3a0c20, label);
            label(170, 90, 'LUCKY', 44, '#ffe14f', '#ffb000');
            star(g, 330, 112, 16, 0xff4fd8);
            sofa(g, 170, 190, 0xa0182c, 0xc0283c);
            box(g, 166, 470, 200, 4, 0xc9a43a);
            box(g, 900, 270, 120, 200, 0xc0282d);
            box(g, 900, 250, 120, 26, 0xe8c040);
            box(g, 914, 310, 92, 60, 0xf4f1e2);
            for (let i = 0; i < 3; i++)
                label(922 + i * 30, 318, '7', 34, '#c0282d');
            box(g, 914, 390, 92, 20, 0x2a1440);
            box(g, 1020, 300, 10, 70, 0xc9cfd2);
            g.fillStyle(0xe03030);
            g.fillCircle(1025, 296, 10);
            break;
        }
        case 'peaks': {
            // Family home: floral wallpaper, a big quilt, a table of casseroles and Jell-O.
            shell(g, 0xf1e6cf, 0xb48a5e, 0x9b6b42, 0x7e5432);
            for (let x = 12; x < 1100; x += 40)
                for (let y = 30; y < 330; y += 40) {
                    g.fillStyle(0xd9a8a0, .7);
                    g.fillCircle(x + (y / 40 % 2) * 20, y, 4);
                }
            box(g, 0, 330, 1100, 108, 0xc49a6c);
            windowView(g, theme, 400, 80, 240, 190, 0xffffff);
            door(g, 0x8a6040, label);
            frame(g, 700, 60, 300, 150, 0x8a6040, (x, y, w, h) => {
                const quilt = [0xe8c1d2, 0xb7cbe8, 0xcfe3c0, 0xefe2b0, 0xf0a8a0];
                for (let i = 0; i < 10; i++)
                    for (let j = 0; j < 5; j++)
                        box(g, x + i * w / 10, y + j * h / 5, w / 10, h / 5, quilt[(i * 2 + j) % 5]);
            });
            frame(g, 190, 80, 110, 110, 0xb48a5e, (x, y, w, h) => {
                box(g, x, y, w, h, 0xfaf4e4);
                g.fillStyle(0xe2b240);
                for (let i = 0; i < 4; i++)
                    g.fillEllipse(x + w / 2, y + 28 + i * 14, 34 + i * 10, 14);
                label(x + 22, y + 88, 'GATHER', 11, '#6e4a2a');
            });
            box(g, 160, 400, 260, 12, 0x7e5432);
            box(g, 172, 412, 10, 68, 0x7e5432);
            box(g, 398, 412, 10, 68, 0x7e5432);
            for (let i = 0; i < 3; i++) {
                box(g, 176 + i * 62, 384, 50, 16, 0xf2ede0);
                box(g, 180 + i * 62, 380, 42, 6, 0xc98a4a);
            }
            // Lime, cherry, orange, and grape Jell-O on a side shelf.
            box(g, 440, 330, 200, 8, 0x7e5432);
            [0x6fd06a, 0xe0404a, 0xf0a030, 0x9a5ad0].forEach((c, i) => {
                g.fillStyle(c, .85);
                g.fillEllipse(470 + i * 46, 318, 36, 26);
                box(g, 452 + i * 46, 318, 36, 12, c, .85);
            });
            break;
        }
        case 'rockies': {
            // Ski chalet: knotty pine, A-frame beams, stone fireplace, crossed skis.
            shell(g, 0xc8935a, 0x6e4222, 0x7a4a2a, 0x5e3820);
            for (let x = 0; x < 1100; x += 34) {
                box(g, x, 16, 2, 422, 0xa87440);
                g.fillStyle(0x8a5a30, .6);
                g.fillEllipse(x + 17, 60 + (x * 7) % 300, 6, 9);
            }
            g.lineStyle(14, 0x5e3820);
            g.lineBetween(0, 300, 550, 16);
            g.lineBetween(1100, 300, 550, 16);
            windowView(g, theme, 440, 110, 220, 190, 0x5e3820);
            door(g, 0x6e4222, label);
            const ski = (x: number, tilt: number, c: number) => {
                g.fillStyle(c);
                g.fillPoints([P(x - tilt, 60), P(x - tilt + 10, 60), P(x + tilt + 10, 300), P(x + tilt, 300)], true);
            };
            ski(330, 40, 0xd8443a);
            ski(330, -40, 0x2f5fbf);
            const rand = (i: number) => (i * 37) % 11;
            for (let y = 200; y < 440; y += 24)
                for (let x = 860; x < 1060; x += 40)
                    box(g, x + (y / 24 % 2) * 14 + rand(x + y), y, 36, 21, [0x8f8f8a, 0x7a7a76, 0xa3a39c][(x + y) % 3]);
            box(g, 840, 186, 240, 16, 0x5e3820);
            box(g, 900, 360, 120, 80, 0x1a1412);
            g.fillStyle(0xf08a2a);
            g.fillTriangle(925, 440, 945, 380, 965, 440);
            g.fillTriangle(950, 440, 975, 392, 995, 440);
            g.fillStyle(0xffd060);
            g.fillTriangle(940, 440, 955, 405, 970, 440);
            sofa(g, 180, 170, 0x8a3a2a, 0xa04a36);
            box(g, 430, 470, 90, 8, 0x5e3820);
            box(g, 466, 452, 16, 18, 0xf4f1e2);
            g.fillStyle(0xffffff, .7);
            g.fillCircle(474, 448, 4);
            break;
        }
        case 'lake': {
            // High-rise apartment: deep teal walls, skyline glass, a grand piano.
            shell(g, 0x24474f, 0x16303a, 0x4a3426, 0x3a281c);
            windowView(g, theme, 360, 50, 420, 370, 0x111a1e, 2);
            door(g, 0x16303a, label);
            frame(g, 190, 90, 90, 120, 0xc9a03a, (x, y, w, h) => {
                box(g, x, y, w, h, 0xf2ead8);
                g.fillStyle(0xd8443a);
                g.fillCircle(x + 30, y + 40, 20);
                g.fillStyle(0x2f5fbf);
                g.fillRect(x + 40, y + 60, 40, 46);
            });
            sofa(g, 150, 180, 0xc9a03a, 0xd8b04a);
            g.lineStyle(4, 0xc9a03a);
            g.beginPath();
            g.arc(410, 200, 70, Math.PI, Math.PI * 1.6);
            g.strokePath();
            g.lineBetween(340, 200, 340, 480);
            g.fillStyle(0xfff0c0);
            g.fillCircle(452, 148, 14);
            g.fillStyle(0x0c0c0e);
            g.fillPoints([P(880, 380), P(1060, 380), P(1080, 420), P(1040, 440), P(880, 440)], true);
            g.fillPoints([P(884, 380), P(1000, 300), P(1010, 306), P(900, 380)], true);
            box(g, 890, 440, 8, 40, 0x0c0c0e);
            box(g, 1040, 440, 8, 40, 0x0c0c0e);
            box(g, 884, 384, 70, 8, 0xf4f1e2);
            for (let i = 0; i < 7; i++)
                box(g, 888 + i * 10, 384, 4, 5, 0x0c0c0e);
            break;
        }
        case 'texas': {
            // Ranch house: plank walls, longhorn skull, lone star, cowhide rug, saddle.
            shell(g, 0xb07c4c, 0x6a4528, 0x8a5a34, 0x6e4628);
            for (let x = 0; x < 1100; x += 46)
                box(g, x, 16, 3, 422, 0x8a5e36);
            windowView(g, theme, 420, 90, 260, 200, 0x6a4528);
            door(g, 0x6a4528, label);
            g.lineStyle(9, 0xe8dcc0);
            g.beginPath();
            g.moveTo(250, 110); g.lineTo(200, 104); g.lineTo(176, 84);
            g.moveTo(290, 110); g.lineTo(340, 104); g.lineTo(364, 84);
            g.strokePath();
            g.fillStyle(0xf2ead8);
            g.fillPoints([P(250, 96), P(290, 96), P(284, 140), P(270, 160), P(256, 140)], true);
            g.fillStyle(0x3a2a1e);
            g.fillCircle(260, 112, 4);
            g.fillCircle(280, 112, 4);
            star(g, 960, 120, 56, 0x8c8f8a);
            star(g, 960, 120, 40, 0xa8aca6);
            g.fillStyle(0xf4f1e8);
            g.fillPoints([P(420, 520), P(470, 500), P(560, 506), P(650, 498), P(700, 520), P(660, 560), P(560, 570), P(450, 560)], true);
            g.fillStyle(0x2a1e16);
            g.fillEllipse(500, 520, 50, 26);
            g.fillEllipse(600, 540, 60, 22);
            g.fillEllipse(650, 512, 24, 14);
            box(g, 880, 420, 140, 10, 0x5a3a22);
            box(g, 890, 430, 8, 50, 0x5a3a22);
            box(g, 1004, 430, 8, 50, 0x5a3a22);
            g.fillStyle(0x7a4a26);
            g.fillPoints([P(900, 420), P(920, 380), P(960, 394), P(1000, 372), P(1012, 420)], true);
            box(g, 940, 420, 24, 40, 0x6a3e1e);
            break;
        }
        case 'beach': {
            // Miami Beach: pink and mint deco walls, terrazzo, ceiling fan, a flamingo.
            shell(g, 0xf6c5d3, 0xffffff, 0xf0e8dc, 0xe2d8c8);
            box(g, 0, 300, 1100, 138, 0x9fe0d0);
            box(g, 0, 296, 1100, 6, 0xffffff);
            const chips = [0xf6a8c0, 0x6fc8c0, 0xf2d06a, 0x9a9a9a];
            for (let i = 0; i < 160; i++)
                box(g, (i * 97) % 1100, 466 + (i * 53) % 150, 4, 3, chips[i % 4]);
            windowView(g, theme, 400, 70, 300, 210, 0xffffff, 2);
            door(g, 0x6fc8c0, label);
            label(170, 110, 'MIAMI', 40, '#2fd3c8', '#2fd3c8');
            box(g, 548, 16, 4, 30, 0xf4f1e8);
            g.fillStyle(0xf4f1e8);
            g.fillEllipse(490, 50, 100, 10);
            g.fillEllipse(610, 50, 100, 10);
            g.fillCircle(550, 50, 10);
            g.fillStyle(0xc9a46a);
            g.fillRect(180, 380, 130, 90);
            for (let y = 384; y < 466; y += 8)
                box(g, 180, y, 130, 2, 0xa8844a);
            box(g, 190, 340, 110, 50, 0xc9a46a);
            box(g, 200, 380, 90, 20, 0xf6a8c0);
            g.fillStyle(0xf47aa0);
            g.fillEllipse(970, 380, 60, 34);
            g.lineStyle(6, 0xf47aa0);
            g.beginPath();
            g.moveTo(990, 372); g.lineTo(1004, 340); g.lineTo(994, 316);
            g.strokePath();
            g.fillCircle(996, 312, 9);
            g.fillStyle(0x2a2a2a);
            g.fillTriangle(1002, 310, 1016, 316, 1004, 318);
            g.lineStyle(3, 0xd05a80);
            g.lineBetween(964, 396, 964, 480);
            g.lineBetween(976, 396, 984, 440);
            g.lineBetween(984, 440, 974, 480);
            plant(g, 1060, true);
            break;
        }
        case 'capitol': {
            // Georgetown study: navy wallpaper, bookshelves, a desk, the flag.
            shell(g, 0x1f3354, 0xf2ede0, 0x5a3a24, 0x46301e);
            box(g, 0, 300, 1100, 138, 0xe8e0cc);
            for (let x = 10; x < 1100; x += 100) {
                g.lineStyle(2, 0xc9c0a8);
                g.strokeRect(x, 316, 80, 106);
            }
            windowView(g, theme, 420, 70, 260, 200, 0xf2ede0);
            door(g, 0x3a2418, label);
            box(g, 170, 40, 200, 410, 0x3a2418);
            const spines = [0x8a2a2a, 0x2a4a6a, 0x3a6a3a, 0xc9a03a, 0x5a3a6a, 0x9a6a3a];
            for (let shelf = 0; shelf < 5; shelf++) {
                box(g, 176, 116 + shelf * 76, 188, 6, 0x2a180e);
                for (let x = 180; x < 356; x += 12)
                    box(g, x, 66 + shelf * 76 + (x % 5) * 2, 10, 50 - (x % 5) * 2, spines[(x / 12 + shelf) % 6 | 0]);
            }
            frame(g, 860, 90, 90, 110, 0xc9a03a, (x, y, w, h) => {
                box(g, x, y, w, h, 0x4a3a2a);
                g.fillStyle(0xd8b08a);
                g.fillCircle(x + w / 2, y + 44, 20);
                box(g, x + 22, y + 70, 46, 40, 0x1a1a2a);
            });
            box(g, 800, 400, 200, 14, 0x3a2418);
            box(g, 810, 414, 50, 66, 0x3a2418);
            box(g, 940, 414, 50, 66, 0x3a2418);
            box(g, 830, 386, 30, 14, 0xf4f1e2);
            box(g, 960, 370, 4, 30, 0xc9a03a);
            g.fillStyle(0x2f7a4a);
            g.fillEllipse(962, 368, 34, 14);
            box(g, 1050, 60, 4, 420, 0xc9a03a);
            for (let i = 0; i < 7; i++)
                box(g, 1054, 70 + i * 12, 40, 6, i % 2 ? 0xffffff : 0xc0282d);
            box(g, 1054, 70, 18, 36, 0x1f3a7a);
            break;
        }
        case 'metro': {
            // SoHo loft: exposed brick, factory windows, a wall bike, a stock-ticker desk.
            shell(g, 0x9a4a36, 0x3a3434, 0x6a4a34, 0x543a28);
            for (let y = 16; y < 438; y += 16) {
                box(g, 0, y + 14, 1100, 2, 0x7a3a2a);
                for (let x = (y / 16 % 2) * 22; x < 1100; x += 44)
                    box(g, x, y, 2, 16, 0x7a3a2a);
            }
            windowView(g, theme, 360, 40, 400, 340, 0x1e1e1e, 3);
            box(g, 390, 400, 340, 36, 0xd2d2c8);
            for (let x = 396; x < 724; x += 14)
                box(g, x, 400, 6, 36, 0xbcbcb0);
            door(g, 0x3a3434, label);
            g.lineStyle(4, 0x1e1e1e);
            g.strokeCircle(200, 210, 36);
            g.strokeCircle(310, 210, 36);
            g.lineStyle(5, 0xd8443a);
            g.lineBetween(200, 210, 245, 160);
            g.lineBetween(245, 160, 290, 160);
            g.lineBetween(290, 160, 310, 210);
            g.lineBetween(245, 160, 255, 210);
            g.lineBetween(200, 210, 255, 210);
            g.lineBetween(255, 210, 290, 160);
            box(g, 840, 400, 220, 12, 0x1e1e1e);
            box(g, 850, 412, 8, 68, 0x1e1e1e);
            box(g, 1042, 412, 8, 68, 0x1e1e1e);
            for (let i = 0; i < 3; i++) {
                const sx = 850 + i * 70;
                box(g, sx, 330, 62, 44, 0x111418);
                box(g, sx + 28, 374, 6, 26, 0x1e1e1e);
                g.lineStyle(2, i === 1 ? 0xe04040 : 0x40e070);
                g.beginPath();
                for (let k = 0; k <= 6; k++) {
                    const px = sx + 6 + k * 8.3, py = 362 - (i === 1 ? -k : k) * 3 - ((k * 7) % 5) * 2;
                    if (k === 0) g.moveTo(px, py); else g.lineTo(px, py);
                }
                g.strokePath();
            }
            break;
        }
    }
}

// ---------- Residents ----------
// People share the player's proportions: feet at (x, y), head top near y - 73,
// drawn at scale s. Arms hang at the sides; extras go on top.
export interface Painter { r(dx: number, dy: number, w: number, h: number, c: number, a?: number): void; c(dx: number, dy: number, rad: number, c: number): void; g: G; s: number; x: number; y: number }
export function painter(g: G, x: number, y: number, s: number): Painter {
    return {
        g, s, x, y,
        r: (dx, dy, w, h, c, a = 1) => { g.fillStyle(c, a); g.fillRect(x + dx * s, y + dy * s, w * s, h * s); },
        c: (dx, dy, rad, c) => { g.fillStyle(c); g.fillCircle(x + dx * s, y + dy * s, rad * s); }
    };
}
export type Hair = 'short' | 'long' | 'bob' | 'bun' | 'braid' | 'pomp' | 'curls' | 'slick' | 'updo';
export interface Look { skin: number; hair: number; style: Hair; top: number; sleeves?: number; bottom: number; shoes: number; dress?: number; dressLength?: number; lips?: number }
export function person(p: Painter, o: Look) {
    const { r, c } = p;
    if (o.style === 'long' || o.style === 'braid')
        r(-10, -70, 21, o.style === 'long' ? 30 : 8, o.hair);
    if (o.style === 'curls') {
        for (const [dx, dy, rad] of [[-9, -66, 8], [10, -66, 8], [0, -74, 10], [-10, -55, 7], [11, -55, 7], [-6, -76, 6], [7, -76, 6]])
            c(dx, dy, rad, o.hair);
    }
    if (o.dress !== undefined) {
        const len = o.dressLength ?? 26;
        r(-7, -30 + len, 5, 30 - len, o.skin);
        r(2, -30 + len, 5, 30 - len, o.skin);
        p.g.fillStyle(o.dress);
        p.g.fillPoints([P(p.x - 11 * p.s, p.y - 32 * p.s), P(p.x + 12 * p.s, p.y - 32 * p.s), P(p.x + 15 * p.s, p.y + (-30 + len) * p.s), P(p.x - 14 * p.s, p.y + (-30 + len) * p.s)], true);
        r(-8, -4, 7, 4, o.shoes);
        r(2, -4, 7, 4, o.shoes);
    }
    else {
        r(-8, -29, 7, 29, o.bottom);
        r(1, -29, 7, 29, o.bottom);
        r(-9, -4, 9, 4, o.shoes);
        r(1, -4, 10, 4, o.shoes);
    }
    r(-11, -53, 23, 24, o.top);
    const sleeve = o.sleeves ?? o.top;
    r(-15, -50, 5, 22, o.skin);
    r(12, -50, 5, 22, o.skin);
    if (sleeve !== o.skin) {
        r(-15, -51, 5, 16, sleeve);
        r(12, -51, 5, 16, sleeve);
    }
    r(-3, -56, 7, 4, o.skin);
    r(-7, -70, 15, 16, o.skin);
    r(-4, -64, 2, 2.5, 0x1b1b1b);
    r(3, -64, 2, 2.5, 0x1b1b1b);
    r(-2, -58, 5, 1.5, o.lips ?? 0x8a4a3a);
    switch (o.style) {
        case 'short': r(-8, -73, 17, 6, o.hair); r(-8, -70, 3, 6, o.hair); r(6, -70, 3, 5, o.hair); break;
        case 'long': case 'braid': r(-8, -74, 17, 7, o.hair); r(-8, -70, 3, 8, o.hair); r(6, -70, 3, 8, o.hair); if (o.style === 'braid') { r(8, -66, 5, 32, o.hair); r(8, -36, 5, 3, 0x2f5d3a); } break;
        case 'bob': r(-9, -74, 19, 7, o.hair); r(-10, -70, 4, 14, o.hair); r(7, -70, 4, 14, o.hair); break;
        case 'bun': r(-8, -73, 17, 6, o.hair); c(0, -76, 5, o.hair); break;
        case 'updo': r(-9, -76, 19, 9, o.hair); c(0, -79, 6, o.hair); r(-9, -70, 3, 5, o.hair); r(7, -70, 3, 5, o.hair); break;
        case 'pomp': r(-8, -80, 18, 11, o.hair); r(-9, -76, 4, 6, o.hair); r(-8, -67, 3, 9, o.hair); r(6, -67, 3, 9, o.hair); break;
        case 'slick': r(-8, -74, 17, 6, o.hair); r(-8, -71, 3, 4, o.hair); break;
        case 'curls': break;
    }
}
export function plaid(p: Painter, x: number, y: number, w: number, h: number) {
    for (let i = 0; i < w; i += 6)
        p.r(x + i, y, 2, h, 0x111111, .55);
    for (let j = 0; j < h; j += 6)
        p.r(x, y + j, w, 2, 0x111111, .55);
}

// `after` is what a house resident says once you have spent the evening together.
export interface Resident { name: string; lines: string[]; after?: string; width: number; draw(g: G, x: number, y: number): void }
const S = 1.6;
export const residents: Record<Theme, Resident> = {
    pines: {
        name: 'Jo', width: 70,
        after: 'Well. That beat splitting firewood.',
        lines: ['Hey, you made it! The wood stove is going.', 'Split two cords of firewood this morning. Before coffee.', 'Farmers market at nine. I need more flannel.'],
        draw(g, x, y) {
            const p = painter(g, x, y, S);
            person(p, { skin: 0xe0b08f, hair: 0x8a3b1f, style: 'braid', top: 0xb3312c, bottom: 0x3b5a85, shoes: 0x5a3a22 });
            plaid(p, -11, -53, 23, 24);
            plaid(p, -15, -51, 5, 16);
            plaid(p, 12, -51, 5, 16);
            p.r(-9, -78, 19, 8, 0x2f5d3a);
            p.c(0, -80, 3, 0xe8dcc0);
            p.r(-6, -50, 2, 21, 0x6a4a2a);
            p.r(5, -50, 2, 21, 0x6a4a2a);
            p.r(18, -64, 3, 42, 0x9a6b3c);
            p.r(14, -66, 11, 8, 0x9aa3a6);
        }
    },
    hills: {
        name: 'Dale', width: 70,
        after: 'Mm. Now that is how you come home, sweetheart.',
        lines: ['Welcome home, sweetheart. Boots by the door.', 'I polished the leather couch. And the vest. And the cap.', 'Brunch in the Castro on Sunday. You are coming.'],
        draw(g, x, y) {
            const p = painter(g, x, y, S);
            person(p, { skin: 0xd8a982, hair: 0x5a5a5a, style: 'short', top: 0xf2f2ee, sleeves: 0xd8a982, bottom: 0x34507a, shoes: 0x111111 });
            p.r(-11, -53, 8, 24, 0x161616);
            p.r(4, -53, 8, 24, 0x161616);
            p.r(-11, -30, 23, 3, 0x111111);
            p.r(-2, -31, 5, 4, 0xc9cfd2);
            p.r(-9, -27, 4, 23, 0x161616);
            p.r(6, -27, 4, 23, 0x161616);
            p.r(-9, -77, 19, 6, 0x111111);
            p.r(-11, -72, 23, 2, 0x111111);
            p.r(-1, -76, 3, 3, 0xc9b45a);
            p.r(-6, -66, 5, 3, 0x1b1b1b);
            p.r(2, -66, 5, 3, 0x1b1b1b);
            p.r(-1, -66, 3, 1, 0x1b1b1b);
            p.r(-5, -61, 11, 3, 0x3a3a3a);
        }
    },
    palms: {
        name: 'Skye', width: 70,
        after: 'Not posting that one. Some things are just for us.',
        lines: ['Omg hi! Say hi to my followers!', 'Green juice? Kale, celery, and pure intention.', 'The ring light stays on. Always.'],
        draw(g, x, y) {
            const p = painter(g, x, y, S);
            person(p, { skin: 0xd9a07a, hair: 0xe8c66a, style: 'long', top: 0xf28db2, sleeves: 0xd9a07a, bottom: 0x2b2b3a, shoes: 0xf4f4f4, lips: 0xd0506a });
            p.r(-11, -39, 23, 10, 0xd9a07a);
            p.r(-7, -73, 15, 3, 0x222222);
            p.r(15, -54, 5, 9, 0x222222);
            p.r(-19, -38, 6, 10, 0x8ad05a);
            p.r(-17, -42, 1.5, 5, 0xffffff);
        }
    },
    neon: {
        name: 'The King', width: 80,
        after: 'Uh-huh-huh. Thank you very, very much.',
        lines: ['Thank you. Thank you very much.', 'Welcome to the Heartbreak Hotel, baby.', 'Rehearsal is at midnight. The show is at two.'],
        draw(g, x, y) {
            const p = painter(g, x, y, S);
            p.r(-17, -55, 35, 42, 0xf0ece0);
            p.r(-17, -15, 35, 3, 0xd4af37);
            person(p, { skin: 0xe2b48f, hair: 0x111111, style: 'pomp', top: 0xf6f3ea, bottom: 0xf6f3ea, shoes: 0xf6f3ea });
            p.r(-11, -8, 10, 6, 0xf6f3ea);
            p.r(1, -8, 11, 6, 0xf6f3ea);
            p.r(-9, -58, 19, 5, 0xf6f3ea);
            for (let i = 0; i < 4; i++)
                for (let j = 0; j < 3; j++)
                    p.c(-7 + i * 5, -48 + j * 6, 1.1, 0xd4af37);
            p.r(-11, -31, 23, 4, 0xd4af37);
            p.r(-6, -66, 5, 3, 0xd4af37);
            p.r(2, -66, 5, 3, 0xd4af37);
            p.r(16, -52, 2, 12, 0x333333);
            p.c(17, -53, 3, 0x777777);
        }
    },
    peaks: {
        name: 'The Sister Wives', width: 240,
        after: 'What a lovely evening. Breakfast is at seven. Four kinds of pancakes.',
        lines: ['Welcome home! We made funeral potatoes.', 'Four casseroles in the oven. One from each of us.', 'Jell-O is in the fridge: lime, cherry, orange, and grape.'],
        draw(g, x, y) {
            const wives = [
                { dress: 0xb7cbe8, hair: 0xd9b26a, scale: 1 },
                { dress: 0xe8c1d2, hair: 0x6b4a2e, scale: .95 },
                { dress: 0xcfe3c0, hair: 0xa65a2e, scale: 1.02 },
                { dress: 0xefe2b0, hair: 0x3a2a1e, scale: .93 }
            ];
            wives.forEach((w, i) => {
                const p = painter(g, x + (i - 1.5) * 52, y, S * w.scale);
                person(p, { skin: [0xf0c8a8, 0xe8bc98, 0xf2d0b4, 0xdcae8a][i], hair: w.hair, style: 'updo', top: w.dress, bottom: w.dress, shoes: 0x5a4a3a, dress: w.dress, dressLength: 27 });
                p.r(-5, -55, 11, 3, 0xffffff);
                p.r(-8, -32, 17, 2, 0xffffff, .7);
            });
        }
    },
    rockies: {
        name: 'Kai', width: 80,
        after: 'Dude. Better than fresh powder.',
        lines: ['Dude! Fresh powder at Breckenridge.', 'Up I-70 tomorrow? Traffic is only like four hours.', 'Cocoa is on the stove. Extra marshmallows.'],
        draw(g, x, y) {
            const p = painter(g, x, y, S);
            p.r(20, -82, 10, 82, 0xe8d14a);
            p.r(20, -60, 10, 8, 0x2f5fbf);
            person(p, { skin: 0xd9a982, hair: 0x7a5230, style: 'short', top: 0x2fa3a3, bottom: 0x3a3f6a, shoes: 0x2a2a2a });
            for (let j = 0; j < 4; j++)
                p.r(-11, -50 + j * 6, 23, 1.5, 0x1f7a7a);
            p.r(-11, -70, 4, 9, 0x7a5230);
            p.r(8, -70, 4, 9, 0x7a5230);
            p.r(-9, -79, 19, 9, 0xe86a3a);
            p.r(-9, -74, 19, 3, 0x222222);
            p.r(-6, -76, 13, 5, 0x7fd0e8);
        }
    },
    lake: {
        name: 'Simone', width: 70,
        after: 'Mm. Stay for coffee in the morning?',
        lines: ['There you are. The lake looked gorgeous tonight.', 'I saved you a slice of deep dish. Do not tell anyone.', 'Jazz at the Green Mill later? I will wear the red one.'],
        draw(g, x, y) {
            const p = painter(g, x, y, S);
            person(p, { skin: 0x7a4a2c, hair: 0x1a1110, style: 'curls', top: 0xb3202d, sleeves: 0x7a4a2c, bottom: 0xb3202d, shoes: 0x111111, dress: 0xb3202d, dressLength: 18, lips: 0xc0282d });
            p.r(-4, -55, 9, 1.5, 0xd4af37);
            p.c(-8, -59, 2.2, 0xd4af37);
            p.c(9, -59, 2.2, 0xd4af37);
            p.r(-5, -65.5, 4, 1, 0x1a1110);
            p.r(2, -65.5, 4, 1, 0x1a1110);
            p.r(-11, -33, 23, 2, 0x8a1822);
            p.r(-1, -2, 2, 2, 0x111111);
            p.r(7, -2, 2, 2, 0x111111);
        }
    },
    texas: {
        name: 'Hank', width: 80,
        after: 'Well, partner. Reckon you can stay the night.',
        lines: ['Howdy, partner. Boots off the cowhide.', 'Brisket has been smokin\' since four in the mornin\'.', 'Everything is bigger in Texas. Except the parking spots.'],
        draw(g, x, y) {
            const p = painter(g, x, y, S);
            person(p, { skin: 0xd29a6e, hair: 0x7a6a5a, style: 'short', top: 0x4a6fa5, bottom: 0x34507a, shoes: 0x6a3e1e });
            plaid(p, -11, -53, 23, 24);
            p.r(-1, -50, 2, 20, 0xf2ead8);
            p.r(-5, -32, 11, 6, 0xd8c070);
            p.r(-8, -10, 18, 6, 0x6a3e1e);
            p.r(-5, -61, 11, 3, 0x7a6a5a);
            p.r(-17, -73, 35, 3, 0xa87a4a);
            p.r(-9, -84, 19, 12, 0xa87a4a);
            p.r(-9, -76, 19, 2, 0x5a3a22);
            p.g.lineStyle(1.6 * S, 0xc9a46a);
            p.g.strokeCircle(x - 15 * S, y - 26 * S, 6 * S);
        }
    },
    beach: {
        name: 'Rosa', width: 80,
        after: 'Ay, I needed that. Now sit down and eat something.',
        lines: ['Ay, there you are! Sit, eat. You are too skinny.', 'Cafecito? It is strong. Like me.', 'Salsa night at the club. Do not wait up.'],
        draw(g, x, y) {
            const p = painter(g, x, y, S);
            person(p, { skin: 0xc58c63, hair: 0xcfcfd4, style: 'bob', top: 0x2ab3b0, sleeves: 0xc58c63, bottom: 0x2ab3b0, shoes: 0xd8b08a, dress: 0x2ab3b0, dressLength: 24, lips: 0xd0506a });
            for (let i = 0; i < 8; i++)
                p.c(-8 + (i % 4) * 6, -48 + Math.floor(i / 4) * 14 + (i % 2) * 4, 1.8, 0xf47aa0);
            p.r(-16, -74, 33, 3, 0xf2a2c0);
            p.r(-8, -81, 17, 8, 0xf2a2c0);
            p.r(-7, -67, 6, 4, 0xfafafa);
            p.r(2, -67, 6, 4, 0xfafafa);
            p.r(15, -44, 4, 4, 0xffffff);
        }
    },
    capitol: {
        name: 'Senator Pat', width: 80,
        after: 'That stays off the record.',
        lines: ['I will be brief. I am never brief.', 'Off the record? Everything in this house is off the record.', 'Vote early. Vote for me.'],
        draw(g, x, y) {
            const p = painter(g, x, y, S);
            person(p, { skin: 0xe8c0a0, hair: 0xb8b8b8, style: 'bob', top: 0x1f2d4f, bottom: 0x1f2d4f, shoes: 0x111111 });
            p.g.fillStyle(0xffffff);
            p.g.fillTriangle(x - 4 * S, y - 53 * S, x + 5 * S, y - 53 * S, x + .5 * S, y - 44 * S);
            for (let i = 0; i < 5; i++)
                p.c(-4 + i * 2.2, -53 + Math.abs(i - 2) * -.6 + 2, .9, 0xf4f1e8);
            p.r(-8, -49, 3, 2, 0xc0282d);
            p.r(-24, -32, 12, 10, 0x4a2f1f);
            p.r(-20, -34, 4, 2, 0x4a2f1f);
        }
    },
    metro: {
        name: 'Chad', width: 70,
        after: 'Bro. That was bullish.',
        lines: ['Bro. The market is up. I think.', 'This vest? It is basically a business suit.', 'Rent here is six grand. For the closet.'],
        draw(g, x, y) {
            const p = painter(g, x, y, S);
            person(p, { skin: 0xe6bc98, hair: 0x4a3420, style: 'slick', top: 0x9cc3e8, bottom: 0xc9b48a, shoes: 0x6a3e1e });
            p.r(-11, -53, 9, 24, 0x22324f);
            p.r(3, -53, 9, 24, 0x22324f);
            p.r(-9, -48, 4, 2, 0xc9cfd2);
            p.r(8, -63, 2, 3, 0xffffff);
            p.r(15, -42, 5, 9, 0xf4f1e8);
            p.r(15, -39, 5, 3, 0x2f7a4a);
        }
    }
};
