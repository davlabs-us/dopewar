import Phaser from 'phaser';
import type { Theme } from './data.ts';

// Street scenery, drawn in parallax layers:
//   sky (fixed) → far landmarks (0.35) → mid skyline (0.65) → street (1.0).
// A layer with scroll factor f must cover VIEW + (STREET - VIEW) * f pixels.
type G = Phaser.GameObjects.Graphics;
export const VIEW_WIDTH = 1100;
export const STREET_WIDTH = 2000;
export const FAR_FACTOR = .35;
export const MID_FACTOR = .65;
const farWidth = VIEW_WIDTH + (STREET_WIDTH - VIEW_WIDTH) * FAR_FACTOR + 60;
const midWidth = VIEW_WIDTH + (STREET_WIDTH - VIEW_WIDTH) * MID_FACTOR + 60;
export const night = (theme: Theme) => theme === 'neon';

export function groundAt(theme: Theme, x: number) {
    return theme === 'hills' ? 480 - 40 * Math.sin(x / 240) : 480;
}

// Small deterministic PRNG so every visit to a city looks the same.
export function seeded(seed: number) {
    return () => {
        seed = (seed + 0x6D2B79F5) | 0;
        let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

export function drawSky(g: G, theme: Theme, [top, bottom]: [number, number]) {
    const a = Phaser.Display.Color.ValueToColor(top), b = Phaser.Display.Color.ValueToColor(bottom);
    const bands = 32;
    for (let i = 0; i < bands; i++) {
        const c = Phaser.Display.Color.Interpolate.ColorWithColor(a, b, bands - 1, i);
        g.fillStyle(Phaser.Display.Color.GetColor(c.r, c.g, c.b));
        g.fillRect(0, i * 500 / bands, VIEW_WIDTH, 500 / bands + 1);
    }
    if (night(theme)) {
        const rand = seeded(7);
        for (let i = 0; i < 90; i++) {
            g.fillStyle(0xffffff, .3 + rand() * .6);
            g.fillCircle(rand() * VIEW_WIDTH, rand() * 300, rand() < .1 ? 1.6 : .9);
        }
        g.fillStyle(0xf3ead2);
        g.fillCircle(930, 95, 30);
        g.fillStyle(top);
        g.fillCircle(944, 86, 26);
    }
    else if (theme === 'palms') {
        g.fillStyle(0xffe6a8, .35);
        g.fillCircle(820, 330, 120);
        g.fillStyle(0xffd27a);
        g.fillCircle(820, 330, 70);
    }
    else {
        g.fillStyle(0xffffff, .25);
        g.fillCircle(960, 95, 62);
        g.fillStyle(0xf6f1dc);
        g.fillCircle(960, 95, 40);
    }
}

export function drawCloud(g: G, scale: number) {
    g.fillStyle(0xffffff, .55);
    g.fillEllipse(0, 0, 120 * scale, 34 * scale);
    g.fillEllipse(-30 * scale, -12 * scale, 60 * scale, 36 * scale);
    g.fillEllipse(22 * scale, -16 * scale, 70 * scale, 44 * scale);
}

function ridge(g: G, color: number, base: number, peaks: [number, number][], snow?: number) {
    const pts = [new Phaser.Geom.Point(-20, base), ...peaks.map(([x, y]) => new Phaser.Geom.Point(x, y)), new Phaser.Geom.Point(farWidth + 20, base), new Phaser.Geom.Point(farWidth + 20, 560), new Phaser.Geom.Point(-20, 560)];
    g.fillStyle(color);
    g.fillPoints(pts, true);
    if (snow === undefined)
        return;
    g.fillStyle(snow);
    for (const [x, y] of peaks) {
        if (y > base - 90)
            continue;
        const d = (base - y) * .22;
        g.fillTriangle(x, y, x - d, y + d * 1.1, x + d, y + d * 1.1);
    }
}
function jagged(seed: number, base: number, min: number, max: number, step: number): [number, number][] {
    const rand = seeded(seed);
    const pts: [number, number][] = [];
    for (let x = 0; x <= farWidth; x += step * (.6 + rand() * .8))
        pts.push([x, base - min - rand() * (max - min)]);
    return pts;
}

export function drawFar(g: G, theme: Theme) {
    switch (theme) {
        case 'pines': {
            ridge(g, 0x8aa7a8, 430, jagged(1, 430, 30, 80, 90));
            g.fillStyle(0x93abb5);
            g.fillTriangle(560, 430, 860, 150, 1160, 430);
            g.fillStyle(0xeef3f1);
            g.fillPoints([new Phaser.Geom.Point(860, 150), new Phaser.Geom.Point(920, 206), new Phaser.Geom.Point(890, 200), new Phaser.Geom.Point(868, 222), new Phaser.Geom.Point(842, 198), new Phaser.Geom.Point(800, 206)], true);
            const rand = seeded(2);
            g.fillStyle(0x5f8677);
            for (let x = 0; x < farWidth; x += 14) {
                const h = 30 + rand() * 40;
                g.fillTriangle(x, 440 - h, x - 10, 450, x + 10, 450);
            }
            break;
        }
        case 'hills': {
            ridge(g, 0x8fa59a, 400, [[0, 360], [200, 330], [420, 350], [700, 320], [1000, 345], [1300, 325], [farWidth, 350]]);
            g.fillStyle(0x7ea3b4);
            g.fillRect(-20, 380, farWidth + 40, 180);
            // Suspension bridge: two towers, deck, main cable, hangers.
            const towers = [420, 920], deck = 360, top = 160, sag = 330;
            const cable = (x: number) => {
                if (x < towers[0])
                    return top + (towers[0] - x) / towers[0] * (deck - 20 - top);
                if (x > towers[1])
                    return top + (x - towers[1]) / (farWidth - towers[1]) * (deck - 20 - top);
                const t = (x - (towers[0] + towers[1]) / 2) / ((towers[1] - towers[0]) / 2);
                return sag - (sag - top) * t * t;
            };
            g.lineStyle(1.5, 0xb84a34, .9);
            for (let x = 0; x < farWidth; x += 18)
                g.lineBetween(x, cable(x), x, deck);
            g.lineStyle(3, 0xc0452e);
            g.beginPath();
            g.moveTo(0, cable(0));
            for (let x = 0; x <= farWidth; x += 10)
                g.lineTo(x, cable(x));
            g.strokePath();
            g.fillStyle(0xc0452e);
            g.fillRect(-20, deck, farWidth + 40, 9);
            for (const x of towers) {
                g.fillRect(x - 16, top - 10, 9, 300);
                g.fillRect(x + 7, top - 10, 9, 300);
                for (const y of [top + 10, top + 80, top + 150])
                    g.fillRect(x - 16, y, 32, 7);
            }
            g.fillStyle(0xffffff, .35);
            for (let x = -40; x < farWidth; x += 150)
                g.fillEllipse(x + 60, 395, 220, 34);
            break;
        }
        case 'palms': {
            ridge(g, 0xc99a74, 440, [[0, 400], [180, 360], [330, 385], [520, 340], [760, 380], [980, 350], [1200, 390], [farWidth, 370]]);
            const rand = seeded(3);
            for (let i = 0; i < 9; i++) {
                const x = 80 + i * 160 + rand() * 60, h = 90 + rand() * 50;
                g.fillStyle(0x9c6e55);
                g.fillRect(x, 450 - h, 4, h);
                for (let j = 0; j < 5; j++)
                    g.fillEllipse(x + 2 + Math.cos(j * 1.3) * 14, 450 - h + Math.sin(j * 1.3) * 5, 40, 8);
            }
            break;
        }
        case 'neon':
            ridge(g, 0x2c2347, 430, jagged(4, 430, 40, 110, 120));
            ridge(g, 0x231c3a, 450, jagged(5, 450, 10, 50, 80));
            break;
        case 'peaks':
            for (let i = 0; i < 5; i++) {
                const x = i * 330 - 60, peak = 130 + i % 2 * 40;
                g.fillStyle(0x899baa);
                g.fillTriangle(x, 430, x + 210, peak, x + 450, 430);
                g.fillStyle(0xe4ebe6);
                g.fillTriangle(x + 150, peak + 70, x + 210, peak, x + 276, peak + 70);
            }
            break;
        case 'rockies':
            ridge(g, 0x8392b4, 430, jagged(6, 430, 140, 260, 110), 0xeef2f5);
            ridge(g, 0x5f7390, 450, jagged(8, 450, 50, 130, 90));
            break;
        case 'lake': {
            g.fillStyle(0x6a9dae);
            g.fillRect(-20, 340, farWidth + 40, 220);
            g.fillStyle(0xa6cbd1);
            for (let x = 0; x < farWidth; x += 90)
                g.fillRect(x, 362 + (x / 90 % 3) * 14, 42, 3);
            const rand = seeded(9);
            for (let i = 0; i < 4; i++) {
                const x = 100 + i * 330 + rand() * 80;
                g.fillStyle(0xf4f6f0);
                g.fillTriangle(x, 330, x, 360, x + 20, 360);
                g.fillStyle(0x5a4a3c);
                g.fillRect(x - 8, 360, 30, 5);
            }
            break;
        }
        case 'texas': {
            // Flat plains, pumpjacks, and a tower with a lit ball on top.
            g.fillStyle(0xc9b48a);
            g.fillRect(-20, 420, farWidth + 40, 140);
            ridge(g, 0xb7a27a, 425, [[0, 415], [300, 408], [520, 395], [560, 395], [600, 410], [1000, 405], [1060, 388], [1130, 388], [1170, 405], [farWidth, 412]]);
            const pump = (x: number) => {
                g.fillStyle(0x6d5a48);
                g.fillTriangle(x - 14, 425, x, 385, x + 14, 425);
                g.fillRect(x - 30, 380, 52, 6);
                g.fillTriangle(x - 30, 378, x - 40, 392, x - 26, 396);
                g.fillRect(x - 36, 392, 2, 33);
            };
            [150, 420, 880, 1300].forEach(pump);
            const tx = 700;
            g.fillStyle(0x8c8f8a);
            g.fillRect(tx - 6, 180, 12, 245);
            g.fillRect(tx - 18, 410, 36, 15);
            g.fillCircle(tx, 175, 34);
            g.fillStyle(0xf3ead2, .8);
            for (let a = 0; a < Math.PI * 2; a += Math.PI / 6)
                for (const r of [12, 24])
                    g.fillCircle(tx + Math.cos(a) * r, 175 + Math.sin(a) * r, 2.2);
            break;
        }
        case 'beach': {
            // Open ocean with a cruise ship and a speedboat, sand in front.
            g.fillStyle(0x3fa3b8);
            g.fillRect(-20, 330, farWidth + 40, 230);
            g.fillStyle(0x8fd3dc);
            for (let x = 0; x < farWidth; x += 70)
                g.fillRect(x + (x / 70 % 2) * 30, 350 + (x / 70 % 4) * 16, 36, 3);
            const ship = 380;
            g.fillStyle(0xf4f4ee);
            g.fillPoints([new Phaser.Geom.Point(ship, 300), new Phaser.Geom.Point(ship + 260, 300), new Phaser.Geom.Point(ship + 240, 330), new Phaser.Geom.Point(ship + 14, 330)], true);
            g.fillRect(ship + 30, 280, 190, 20);
            g.fillRect(ship + 60, 262, 130, 18);
            g.fillStyle(0x2f6b86);
            for (let x = ship + 36; x < ship + 214; x += 12)
                g.fillRect(x, 286, 6, 5);
            g.fillStyle(0xd8443a);
            g.fillRect(ship + 150, 240, 22, 22);
            g.fillStyle(0xffffff);
            g.fillTriangle(1080, 352, 1130, 352, 1124, 362);
            g.fillStyle(0xffffff, .6);
            g.fillRect(1020, 358, 60, 2);
            g.fillStyle(0xf2dfb2);
            g.fillRect(-20, 420, farWidth + 40, 140);
            break;
        }
        case 'capitol': {
            ridge(g, 0x9db09a, 430, [[0, 410], [400, 400], [900, 410], [farWidth, 400]]);
            const cx = 620;
            g.fillStyle(0xeae5d7);
            g.fillRect(cx - 190, 330, 380, 100);
            g.fillRect(cx - 80, 280, 160, 50);
            g.fillRect(cx - 60, 230, 120, 50);
            g.fillCircle(cx, 230, 62);
            g.fillRect(cx - 9, 150, 18, 30);
            g.fillTriangle(cx - 8, 150, cx, 132, cx + 8, 150);
            g.fillStyle(0xc9c2b0);
            for (let x = cx - 180; x < cx + 180; x += 18)
                g.fillRect(x, 345, 6, 80);
            for (let x = cx - 54; x < cx + 54; x += 14)
                g.fillRect(x, 238, 5, 38);
            // Obelisk.
            const ox = 1150;
            g.fillStyle(0xe2dccb);
            g.fillPoints([new Phaser.Geom.Point(ox - 16, 430), new Phaser.Geom.Point(ox - 9, 120), new Phaser.Geom.Point(ox + 9, 120), new Phaser.Geom.Point(ox + 16, 430)], true);
            g.fillTriangle(ox - 9, 120, ox, 98, ox + 9, 120);
            g.fillStyle(0xc9c2b0);
            g.fillRect(ox + 4, 130, 4, 300);
            break;
        }
        case 'metro': {
            const rand = seeded(10);
            g.fillStyle(0xa9958f);
            for (let x = 0; x < farWidth; x += 50) {
                const h = 120 + rand() * 170;
                g.fillRect(x, 440 - h, 44, h);
            }
            // A stepped art-deco spire.
            const sx = 760;
            g.fillStyle(0x8e7f80);
            g.fillRect(sx - 70, 220, 140, 220);
            g.fillRect(sx - 50, 160, 100, 60);
            g.fillRect(sx - 34, 110, 68, 50);
            g.fillRect(sx - 20, 70, 40, 40);
            g.fillRect(sx - 8, 40, 16, 30);
            g.fillRect(sx - 2, 0, 4, 40);
            g.fillStyle(0xd8c48c, .7);
            for (let y = 120; y < 430; y += 16)
                for (let x = sx - 60; x < sx + 60; x += 14)
                    if (y > 220 || Math.abs(x - sx) < (y > 160 ? 45 : 28))
                        g.fillRect(x, y, 5, 7);
            break;
        }
    }
}

interface SkylineStyle { colors: number[]; spacing: number; width: number; min: number; max: number; lit: number; windowColor: number }
const skylineStyles: Record<Theme, SkylineStyle> = {
    pines: { colors: [0x6f8f8c, 0x7a9894], spacing: 140, width: 110, min: 140, max: 230, lit: .15, windowColor: 0x9db5b1 },
    hills: { colors: [0xd8b9a0, 0xb9c6c9, 0xe2d2b3, 0xc89f8e], spacing: 95, width: 85, min: 110, max: 200, lit: .1, windowColor: 0xf4ecdd },
    palms: { colors: [0xe8c9a9, 0xd9a98a, 0xf0dcbc], spacing: 150, width: 130, min: 90, max: 170, lit: .1, windowColor: 0xfff2d6 },
    neon: { colors: [0x3b2f5c, 0x47306a, 0x2f2a4f], spacing: 120, width: 100, min: 200, max: 330, lit: .65, windowColor: 0xffd77a },
    peaks: { colors: [0xb6ada0, 0xa79e92], spacing: 135, width: 110, min: 130, max: 220, lit: .15, windowColor: 0x9db5b1 },
    rockies: { colors: [0x9b8a7c, 0x8c9aa8, 0xa89584], spacing: 120, width: 100, min: 150, max: 260, lit: .15, windowColor: 0xc9d6dc },
    lake: { colors: [0x627e91, 0x55707f, 0x6c8797], spacing: 100, width: 90, min: 220, max: 340, lit: .25, windowColor: 0xd0c6a5 },
    texas: { colors: [0x6f8fa0, 0x5c7d8f, 0x8aa0a8, 0x4f7a7a], spacing: 115, width: 95, min: 180, max: 320, lit: .3, windowColor: 0xbfe6e0 },
    beach: { colors: [0xf6b8c8, 0xa8e3d2, 0xfbe6a2, 0xf4f1e6, 0xb9d8f2], spacing: 125, width: 115, min: 90, max: 190, lit: .2, windowColor: 0x5fb3c2 },
    capitol: { colors: [0xc6bba5, 0xb3a891], spacing: 160, width: 140, min: 90, max: 140, lit: .1, windowColor: 0xefe8d8 },
    metro: { colors: [0x847e88, 0x6e6773, 0x9a8b84], spacing: 95, width: 88, min: 230, max: 360, lit: .35, windowColor: 0xe9d39a }
};
const neonColors = [0xff4fd8, 0x4ff0ff, 0xffe14f, 0x7dff6a];

export function drawSkyline(g: G, theme: Theme) {
    const style = skylineStyles[theme];
    const rand = seeded(theme.length * 97 + style.spacing);
    for (let x = -20; x < midWidth; x += style.spacing * (.85 + rand() * .3)) {
        const h = style.min + rand() * (style.max - style.min), top = 480 - h, w = style.width * (.8 + rand() * .4);
        const color = style.colors[Math.floor(rand() * style.colors.length)];
        g.fillStyle(color);
        g.fillRect(x, top, w, 120 + h);
        for (let y = top + 16; y < 470; y += 26)
            for (let wx = x + 10; wx < x + w - 12; wx += 18) {
                g.fillStyle(rand() < style.lit ? style.windowColor : Phaser.Display.Color.IntegerToColor(color).darken(15).color, 1);
                g.fillRect(wx, y, 8, 14);
            }
        if (theme === 'neon') {
            const n = neonColors[Math.floor(rand() * neonColors.length)];
            g.fillStyle(n, .9);
            g.fillRect(x + 4, top + 6, 3, h - 30);
            g.fillRect(x, top - 3, w, 3);
            g.fillStyle(n, .18);
            g.fillRect(x - 6, top - 9, w + 12, 14);
        }
        if (theme === 'metro' && rand() < .45) {
            g.fillStyle(0x5e5253);
            g.fillRect(x + 20, top - 30, 30, 24);
            g.fillTriangle(x + 16, top - 30, x + 35, top - 42, x + 54, top - 30);
            g.fillStyle(0x463f47);
            g.fillRect(x + 23, top - 6, 3, 6);
            g.fillRect(x + 44, top - 6, 3, 6);
        }
        if (theme === 'metro' && rand() < .5) {
            g.fillStyle(0x453f47);
            for (let y = top + 30; y < 440; y += 50) {
                g.fillRect(x + w * .3, y, w * .4, 3);
                g.fillRect(x + w * .3, y, 2, 50);
            }
        }
        if (theme === 'beach') {
            // Art-deco trim: a stepped crown and a coloured band.
            g.fillStyle(color);
            g.fillRect(x + w * .3, top - 16, w * .4, 16);
            g.fillRect(x + w * .42, top - 28, w * .16, 12);
            g.fillStyle(neonColors[Math.floor(rand() * 2)], .75);
            g.fillRect(x, top + 4, w, 3);
        }
        if (theme === 'texas' && rand() < .35) {
            // Green outline lights on a glass tower.
            g.lineStyle(2, 0x6dff9a, .8);
            g.strokeRect(x + 1, top + 1, w - 2, h);
        }
        if ((theme === 'lake' || theme === 'rockies' || theme === 'texas') && rand() < .3) {
            g.fillStyle(color);
            g.fillRect(x + w / 2 - 2, top - 40, 4, 40);
        }
    }
}

export function drawTree(g: G, x: number, y: number, kind: 'pine' | 'palm' | 'round') {
    if (kind === 'palm') {
        g.fillStyle(0x7a6448);
        for (let i = 0; i < 12; i++)
            g.fillRect(x + Math.sin(i / 4) * 4, y - i * 10 - 10, 7, 11);
        g.fillStyle(0x648754);
        for (let j = 0; j < 6; j++)
            g.fillEllipse(x + 4 + Math.cos(j * 1.05) * 22, y - 128 + Math.sin(j * 1.05) * 9, 64, 12);
        return;
    }
    g.fillStyle(0x685d43);
    g.fillRect(x, y - 60, 7, 60);
    if (kind === 'pine') {
        g.fillStyle(0x3e7257);
        g.fillTriangle(x + 3, y - 160, x - 28, y - 80, x + 34, y - 80);
        g.fillTriangle(x + 3, y - 125, x - 34, y - 45, x + 40, y - 45);
        g.fillStyle(0x346349);
        g.fillTriangle(x + 3, y - 160, x + 3, y - 80, x + 34, y - 80);
    }
    else {
        g.fillStyle(0x4f8455);
        g.fillCircle(x + 3, y - 80, 34);
        g.fillCircle(x - 18, y - 62, 24);
        g.fillCircle(x + 26, y - 62, 24);
        g.fillStyle(0x5f9663);
        g.fillCircle(x - 6, y - 92, 16);
    }
}
const trees: Partial<Record<Theme, 'pine' | 'palm' | 'round'>> = { pines: 'pine', peaks: 'pine', rockies: 'pine', palms: 'palm', beach: 'palm', hills: 'round', texas: 'round', capitol: 'round' };
export function treeKind(theme: Theme) { return trees[theme] ?? null; }
