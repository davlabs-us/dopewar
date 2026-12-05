import Phaser from 'phaser';
import type { Theme } from './data.ts';
import { box, shell, door, plant, windowView, painter, person, plaid, star, BASEBOARD, FLOOR_Y, type Label, type Resident } from './interiors.ts';

// Business interiors: the same one-screen room as a house, but with a counter.
// The worker stands behind it, so a shop draws in two passes: `back` (walls,
// shelves, everything behind the worker) and `front` (the counter and what sits on it).
type G = Phaser.GameObjects.Graphics;
export const WORKER_X = 830;
// Standing a step back, behind the counter.
export const WORKER_Y = FLOOR_Y - 40;
const COUNTER = { x: 640, w: 400, top: 470 };

function counter(front: G, top: number, body: number, trim?: number) {
    const { x, w } = COUNTER;
    box(front, x + 10, COUNTER.top + 12, w - 20, FLOOR_Y - COUNTER.top - 8, body);
    if (trim !== undefined)
        box(front, x + 10, COUNTER.top + 40, w - 20, 6, trim);
    box(front, x, COUNTER.top, w, 14, top);
    front.fillStyle(0x000000, .18);
    front.fillRect(x + 10, COUNTER.top + 14, w - 20, 6);
}
// A menu board on the back wall, above the worker.
function board(g: G, label: Label, lines: string[], color = 0x1e2a26, text = '#f4f1e2') {
    box(g, 686, 96, 288, 124, 0x5a3a22);
    box(g, 692, 102, 276, 112, color);
    lines.forEach((line, i) => label(708, 112 + i * 24, line, 14, text));
}
// Each shop shows the city through its window, like the houses do.
function base(g: G, theme: Theme, label: Label, wall: number, trim: number, floor: number, seam: number, doorColor: number, frameColor: number, decor = () => {}) {
    shell(g, wall, trim, floor, seam);
    decor();
    windowView(g, theme, 190, 96, 180, 150, frameColor);
    door(g, doorColor, label);
}

export function drawShop(back: G, front: G, theme: Theme, label: Label) {
    switch (theme) {
        case 'pines': {
            // Rose City Cafe: sage walls, hanging plants, espresso and a donut case.
            base(back, theme, label, 0x8fae94, 0x5d4a36, 0x7a5a3a, 0x604428, 0x5d4a36, 0x3e3226);
            board(back, label, ['ESPRESSO ....... $3', 'DRIP .......... $2', 'VEGAN DONUT ... $4', 'OAT MILK .... +$1']);
            for (const x of [420, 560, 1010]) {
                back.lineStyle(2, 0x3e3226);
                back.lineBetween(x, 16, x, 70);
                box(back, x - 14, 70, 28, 20, 0xb4643c);
                back.fillStyle(0x3f7a4f);
                for (let i = 0; i < 6; i++)
                    back.fillEllipse(x + Math.cos(i) * 18, 98 + i * 6, 14, 26);
            }
            box(back, 430, 420, 120, 10, 0x5d4a36);
            box(back, 484, 430, 12, 50, 0x5d4a36);
            counter(front, 0x3e3226, 0x6e5a40);
            box(front, 670, 410, 80, 60, 0xc9cfd2);
            box(front, 682, 444, 20, 12, 0x2a2a2a);
            box(front, 716, 444, 20, 12, 0x2a2a2a);
            box(front, 670, 404, 80, 8, 0x8a8f92);
            box(front, 920, 420, 100, 50, 0xd8eef0, .45);
            [0xe8a0b0, 0xd8a050, 0x8a5a3a, 0xe8a0b0].forEach((c, i) => {
                front.fillStyle(c);
                front.fillCircle(938 + i * 22, 452, 9);
                front.fillStyle(0xf4efe0);
                front.fillCircle(938 + i * 22, 452, 3);
            });
            break;
        }
        case 'hills': {
            // Bay Laundromat: tiled walls, a row of washers, stacked dryers.
            base(back, theme, label, 0xcfe4e2, 0x8ab0b0, 0xd8d2c4, 0xc4bcac, 0x6e9a9a, 0x6e9a9a, () => {
                for (let x = 0; x < 1100; x += 30)
                    box(back, x, 16, 2, 422, 0xb8d2d0);
                for (let y = 46; y < 438; y += 30)
                    box(back, 0, y, 1100, 2, 0xb8d2d0);
            });
            board(back, label, ['WASH ......... $3', 'DRY ...... 25¢/8min', 'SOAP ......... $1', 'NO DYEING. PLEASE.'], 0x26404a);
            for (let i = 0; i < 4; i++) {
                const x = 400 + i * 62;
                box(back, x, 380, 56, 100, 0xf4f4ee);
                back.fillStyle(0x6a8a92);
                back.fillCircle(x + 28, 432, 19);
                back.fillStyle(0x9fd4e8);
                back.fillCircle(x + 28, 432, 14);
                box(back, x + 6, 386, 20, 6, 0x8ab0b0);
            }
            for (let j = 0; j < 2; j++)
                for (let i = 0; i < 4; i++) {
                    const x = 680 + i * 80, y = 250 + j * 80;
                    box(back, x, y, 72, 74, 0xe4e4dc);
                    back.fillStyle(0x3a3a3a);
                    back.fillCircle(x + 36, y + 40, 22);
                    back.fillStyle(0x5a5a5a);
                    back.fillCircle(x + 36, y + 40, 16);
                }
            counter(front, 0x8ab0b0, 0xf4f4ee, 0x6e9a9a);
            box(front, 680, 430, 30, 40, 0xf08a2a);
            box(front, 714, 436, 24, 34, 0x2f5fbf);
            box(front, 940, 440, 70, 30, 0xd8c8a8);
            box(front, 946, 432, 58, 10, 0xe8a0b0);
            break;
        }
        case 'palms': {
            // Sunset Diner: checkerboard floor, chrome stools, pie case, DINER neon.
            base(back, theme, label, 0xf4ead8, 0xc0282d, 0xf4f1e8, 0xf4f1e8, 0xc0282d, 0xc9cfd2, () => {
                for (let x = 0; x < 1100; x += 40)
                    for (let y = BASEBOARD + 2; y < 620; y += 40)
                        if ((x + y) / 40 % 2 < 1)
                            box(back, x, y, 40, 40, 0x1e1e1e);
                box(back, 0, 300, 1100, 20, 0xc0282d);
            });
            label(420, 110, 'DINER', 54, '#ff5a6a', '#ff2a3a');
            board(back, label, ['BURGER ........ $8', 'MALT .......... $5', 'CHERRY PIE .... $4', 'COFFEE ... BOTTOMLESS'], 0xc0282d);
            for (const x of [430, 520]) {
                box(back, x, 370, 70, 70, 0xc0282d);
                box(back, x + 66, 400, 8, 80, 0xc9cfd2);
            }
            counter(front, 0xc9cfd2, 0xc0282d, 0xf4f1e8);
            for (const x of [680, 760, 980]) {
                front.fillStyle(0xc0282d);
                front.fillEllipse(x, 498, 46, 14);
                box(front, x - 3, 504, 6, 40, 0xc9cfd2);
                front.fillStyle(0xc9cfd2);
                front.fillEllipse(x, 546, 30, 6);
            }
            box(front, 900, 418, 110, 52, 0xd8eef0, .45);
            front.fillStyle(0xd8a050);
            front.fillEllipse(930, 456, 40, 14);
            front.fillStyle(0xc0282d);
            front.fillEllipse(930, 452, 32, 8);
            front.fillStyle(0xd8a050);
            front.fillEllipse(980, 456, 40, 14);
            break;
        }
        case 'neon': {
            // Neon Arcade: dark room, glowing cabinets, a prize counter.
            base(back, theme, label, 0x1e1238, 0xff4fd8, 0x140c26, 0x2a1a46, 0x2a1a46, 0xff4fd8, () => {
                for (let x = 0; x < 1100; x += 80)
                    box(back, x, 300, 40, 4, 0x4ff0ff, .6);
            });
            label(410, 100, 'GAME ON', 40, '#4ff0ff', '#4ff0ff');
            board(back, label, ['1 TOKEN ....... 25¢', '20 TOKENS ...... $5', 'HIGH SCORE: PIXEL', 'NO FOOD ON CABINETS'], 0x0c0618, '#ffe14f');
            const screens = [0x4ff0ff, 0xff4fd8, 0x7dff6a];
            screens.forEach((c, i) => {
                const x = 400 + i * 80;
                box(back, x, 320, 66, 160, [0x2f5fbf, 0xc0282d, 0x3a8a3a][i]);
                box(back, x + 8, 336, 50, 40, c);
                box(back, x + 8, 336, 50, 40, 0x000000, .35);
                box(back, x + 18, 348, 8, 8, 0xffffff);
                box(back, x + 36, 356, 10, 6, 0xffffff);
                box(back, x + 4, 392, 58, 12, 0x1a1a1a);
                back.fillStyle(0xe03030);
                back.fillCircle(x + 20, 398, 4);
                back.fillCircle(x + 40, 398, 4);
            });
            counter(front, 0xff4fd8, 0x2a1a46, 0x4ff0ff);
            [0xf2d03a, 0x7dff6a, 0xff8ad8, 0x8ab8ff].forEach((c, i) => {
                front.fillStyle(c);
                front.fillCircle(680 + i * 24, 452, 12);
                front.fillCircle(674 + i * 24, 440, 5);
                front.fillCircle(686 + i * 24, 440, 5);
            });
            box(front, 930, 420, 70, 50, 0x8a8f92);
            box(front, 940, 430, 50, 16, 0xffe14f);
            break;
        }
        case 'peaks': {
            // Wasatch Books: tall shelves, a reading chair, a rolling ladder.
            base(back, theme, label, 0xe8d8b8, 0x6e4a2a, 0x8a5a34, 0x6e4628, 0x6e4a2a, 0x6e4a2a);
            const spines = [0x8a2a2a, 0x2a4a6a, 0x3a6a3a, 0xc9a03a, 0x5a3a6a, 0x9a6a3a, 0xd8c8a8];
            for (const [x0, x1] of [[400, 620], [670, 1080]])
                for (let shelfY = 120; shelfY < 440; shelfY += 64) {
                    box(back, x0, shelfY + 50, x1 - x0, 8, 0x5a3a22);
                    for (let x = x0 + 4; x < x1 - 10; x += 11)
                        box(back, x, shelfY + 6 + (x % 7) * 2, 9, 44 - (x % 7) * 2, spines[(x / 11 + shelfY) % 7 | 0]);
                }
            box(back, 670, 96, 300, 130, 0xe8d8b8);
            board(back, label, ['STAFF PICKS', 'HIKING THE WASATCH', 'SKI UTAH, 1972', 'QUIET PLEASE'], 0x3a4a3a);
            back.lineStyle(4, 0x5a3a22);
            back.lineBetween(600, 120, 570, 480);
            back.lineBetween(630, 120, 600, 480);
            for (let y = 150; y < 480; y += 40)
                back.lineBetween(600 - (y - 120) * .083, y, 630 - (y - 120) * .083, y);
            counter(front, 0x5a3a22, 0x8a5a34);
            box(front, 670, 440, 60, 30, 0x2a4a6a);
            box(front, 676, 432, 50, 10, 0x8a2a2a);
            box(front, 950, 430, 50, 40, 0x3a3a3a);
            box(front, 956, 436, 38, 14, 0x9fd4a0);
            break;
        }
        case 'rockies': {
            // Mile High Bikes: bikes on wall hooks, a tire rack, a workstand.
            base(back, theme, label, 0xd8d0c0, 0x3a4a5a, 0x5a5e62, 0x4a4e52, 0x3a4a5a, 0x3a4a5a);
            board(back, label, ['TUNE-UP ....... $60', 'FLAT FIX ...... $15', 'RENTALS ... $40/DAY', 'TRAIL MAPS: FREE'], 0x2a3a4a);
            const bike = (x: number, y: number, c: number) => {
                back.lineStyle(3, 0x1e1e1e);
                back.strokeCircle(x, y, 22);
                back.strokeCircle(x + 70, y, 22);
                back.lineStyle(4, c);
                back.lineBetween(x, y, x + 28, y - 30);
                back.lineBetween(x + 28, y - 30, x + 56, y - 30);
                back.lineBetween(x + 56, y - 30, x + 70, y);
                back.lineBetween(x + 28, y - 30, x + 34, y);
                back.lineBetween(x, y, x + 34, y);
                back.lineBetween(x + 34, y, x + 56, y - 30);
            };
            bike(420, 150, 0xd8443a);
            bike(420, 260, 0x2fa3a3);
            bike(540, 205, 0xe8d14a);
            for (let i = 0; i < 5; i++) {
                back.lineStyle(6, 0x1e1e1e);
                back.strokeCircle(720 + i * 60, 280, 24);
            }
            box(back, 700, 310, 300, 6, 0x3a4a5a);
            box(back, 500, 380, 6, 100, 0x3a4a5a);
            bike(470, 360, 0x8a5aa0);
            counter(front, 0x3a4a5a, 0x6a6e72, 0xe86a3a);
            box(front, 670, 440, 70, 30, 0xc0282d);
            box(front, 676, 432, 24, 10, 0x8a8f92);
            box(front, 950, 436, 60, 34, 0x3a3a3a);
            break;
        }
        case 'lake': {
            // Windy City Pizza: red brick, a wood-fired oven, a deep dish on the counter.
            base(back, theme, label, 0x9a4a36, 0x2a2a2a, 0x3a2a22, 0x2a1e18, 0x2a2a2a, 0x2a2a2a, () => {
                for (let y = 16; y < 438; y += 16) {
                    box(back, 0, y + 14, 1100, 2, 0x7a3a2a);
                    for (let x = (y / 16 % 2) * 22; x < 1100; x += 44)
                        box(back, x, y, 2, 16, 0x7a3a2a);
                }
            });
            board(back, label, ['DEEP DISH ..... $24', 'TAVERN CUT .... $18', 'ITALIAN BEEF .. $11', 'NO KETCHUP. EVER.'], 0x1a1a1a);
            box(back, 410, 280, 180, 200, 0x8a8a84);
            back.fillStyle(0x1a1412);
            back.fillEllipse(500, 400, 110, 90);
            box(back, 445, 400, 110, 50, 0x1a1412);
            back.fillStyle(0xf08a2a);
            back.fillTriangle(470, 450, 490, 400, 510, 450);
            back.fillTriangle(495, 450, 515, 410, 535, 450);
            back.fillStyle(0xffd060);
            back.fillTriangle(485, 450, 500, 420, 515, 450);
            box(back, 480, 120, 40, 160, 0x8a8a84);
            back.fillStyle(0x2f5fbf);
            back.fillTriangle(220, 290, 340, 310, 220, 330);
            label(232, 300, 'CHI', 14, '#f4f1e2');
            counter(front, 0x2a2a2a, 0x7a3a2a, 0xc9a03a);
            front.fillStyle(0x6a4a2a);
            front.fillEllipse(700, 462, 90, 22);
            front.fillStyle(0xd8a050);
            front.fillEllipse(700, 456, 80, 18);
            front.fillStyle(0xc0282d);
            front.fillEllipse(700, 453, 66, 12);
            box(front, 940, 430, 60, 40, 0x3a3a3a);
            break;
        }
        case 'texas': {
            // Lone Star BBQ: plank walls, a big smoker, brisket on the board.
            base(back, theme, label, 0xa87444, 0x5a3a22, 0x7a4a2a, 0x5e3820, 0x5a3a22, 0x5a3a22, () => {
                for (let x = 0; x < 1100; x += 40)
                    box(back, x, 16, 3, 422, 0x8a5a32);
            });
            label(420, 100, 'BBQ', 54, '#ffb24a', '#ff7a00');
            star(back, 600, 130, 30, 0xf4f1e2);
            board(back, label, ['BRISKET .. $28/LB', 'RIBS ...... $22/LB', 'SAUSAGE ....... $6', 'SAUCE ON THE SIDE'], 0x2a1a12);
            box(back, 400, 360, 200, 90, 0x1e1e1e);
            back.fillStyle(0x1e1e1e);
            back.fillEllipse(500, 360, 200, 50);
            box(back, 560, 260, 20, 100, 0x1e1e1e);
            back.fillStyle(0xd8d4cc, .5);
            back.fillCircle(574, 240, 16);
            back.fillCircle(590, 214, 20);
            back.fillCircle(578, 184, 14);
            box(back, 420, 450, 12, 30, 0x1e1e1e);
            box(back, 568, 450, 12, 30, 0x1e1e1e);
            counter(front, 0x5a3a22, 0x8a5a32);
            box(front, 670, 452, 110, 18, 0xc9a46a);
            front.fillStyle(0x4a2414);
            front.fillEllipse(725, 450, 80, 20);
            front.fillStyle(0xc06a4a);
            for (let i = 0; i < 4; i++)
                front.fillRect(694 + i * 16, 444, 3, 12);
            box(front, 940, 440, 16, 30, 0xc0282d);
            box(front, 962, 440, 16, 30, 0xd8a030);
            break;
        }
        case 'beach': {
            // Ocean Drive Smoothies: pastel stripes, blenders, a fruit bowl.
            base(back, theme, label, 0xfbe6a2, 0xffffff, 0xf0e8dc, 0xe2d8c8, 0x6fc8c0, 0xffffff, () => {
                for (let x = 0; x < 1100; x += 60)
                    box(back, x, 16, 30, 280, 0xf6c5d3);
                box(back, 0, 296, 1100, 142, 0x9fe0d0);
            });
            label(420, 110, 'SMOOTHIES', 34, '#ff6fb5', '#ff6fb5');
            board(back, label, ['MANGO TANGO ..... $8', 'PIÑA PARADISE ... $8', 'ACAI BOWL ...... $11', 'ADD PROTEIN ... +$2'], 0x2a8a8a);
            plant(back, 560, true);
            plant(back, 440);
            counter(front, 0xffffff, 0xf6a8c0, 0x6fc8c0);
            for (const [x, c] of [[680, 0xf2a030], [730, 0xe0405a]] as const) {
                box(front, x, 420, 30, 40, c, .8);
                box(front, x - 4, 460, 38, 10, 0x3a3a3a);
            }
            front.fillStyle(0xd8b08a);
            front.fillEllipse(960, 462, 80, 20);
            [[940, 0xf2a030], [960, 0xf2d03a], [980, 0xe0405a], [952, 0x7ad05a]].forEach(([x, c], i) => {
                front.fillStyle(c);
                front.fillCircle(x, 450 - (i === 3 ? 10 : 0), 9);
            });
            break;
        }
        case 'capitol': {
            // Capitol Coffee: dark wood panels, a newspaper rack, an espresso bar.
            base(back, theme, label, 0x2a3a2e, 0xc9a03a, 0x5a3a24, 0x46301e, 0x1e2a22, 0xf2ede0, () => {
                box(back, 0, 300, 1100, 138, 0x4a3020);
                for (let x = 10; x < 1100; x += 100) {
                    back.lineStyle(2, 0x6a4830);
                    back.strokeRect(x, 316, 80, 106);
                }
            });
            board(back, label, ['FILIBUSTER ROAST . $4', 'OAT LATTE ....... $6', 'CLOTURE COLD BREW $5', 'TAB: LOBBYISTS PAY'], 0x14201a, '#e8d8a8');
            box(back, 420, 320, 140, 160, 0x3a2418);
            for (let i = 0; i < 3; i++) {
                box(back, 426, 330 + i * 50, 128, 4, 0x2a180e);
                for (let j = 0; j < 4; j++)
                    box(back, 432 + j * 30, 340 + i * 50, 24, 34, 0xece6d6);
            }
            label(424, 296, 'TODAY\'S PAPERS', 10, '#e8d8a8');
            counter(front, 0x2a180e, 0x5a3a24, 0xc9a03a);
            box(front, 670, 410, 90, 60, 0xc9a03a);
            box(front, 684, 444, 20, 12, 0x2a2a2a);
            box(front, 720, 444, 20, 12, 0x2a2a2a);
            for (let i = 0; i < 4; i++)
                box(front, 940, 458 - i * 10, 22, 10, 0xf4f1e2);
            break;
        }
        case 'metro': {
            // Empire Deli: white subway tile, hanging salamis, a meat slicer.
            base(back, theme, label, 0xf2f2ec, 0x2a5a3a, 0x8a3a2a, 0x6a2a1e, 0x2a5a3a, 0x2a5a3a, () => {
                for (let y = 16; y < 438; y += 14) {
                    box(back, 0, y + 12, 1100, 2, 0xd8d8d0);
                    for (let x = (y / 14 % 2) * 14; x < 1100; x += 28)
                        box(back, x, y, 2, 14, 0xd8d8d0);
                }
            });
            board(back, label, ['PASTRAMI ON RYE . $19', 'REUBEN ......... $18', 'KNISH ........... $5', 'PICKLE: NOT OPTIONAL'], 0x1e2a22);
            box(back, 400, 120, 220, 6, 0x5a3a22);
            for (let i = 0; i < 7; i++) {
                back.lineStyle(2, 0xd8c8a8);
                back.lineBetween(412 + i * 30, 126, 412 + i * 30, 144);
                back.fillStyle(i % 2 ? 0x8a2a2a : 0xa04a3a);
                back.fillEllipse(412 + i * 30, 176, 16, 64);
            }
            box(back, 400, 380, 200, 100, 0xd8eef0, .4);
            box(back, 400, 380, 200, 4, 0xc9cfd2);
            [0xc06a5a, 0xf2d06a, 0x7a9a4a, 0xe8c8a8].forEach((c, i) => box(back, 412 + i * 46, 430, 38, 30, c));
            counter(front, 0xc9cfd2, 0xf2f2ec, 0x2a5a3a);
            front.fillStyle(0xc9cfd2);
            front.fillCircle(700, 440, 24);
            box(front, 670, 452, 70, 18, 0x8a8f92);
            front.fillStyle(0x7a9a4a);
            front.fillEllipse(960, 458, 50, 18);
            box(front, 1000, 420, 18, 50, 0xf4f1e2);
            break;
        }
    }
}

// ---------- Workers ----------
const S = 1.6;
function apron(p: ReturnType<typeof painter>, c = 0xf4f1e8) {
    p.r(-9, -50, 19, 26, c);
    p.r(-9, -51, 1.5, 4, c);
    p.r(8, -51, 1.5, 4, c);
}
export const workers: Record<Theme, Resident> = {
    pines: {
        name: 'Moss', width: 70,
        lines: ['Oat milk is extra. Good vibes are free.', 'The tip jar covers your rent. Mostly.', 'We compost the coffee grounds. And the customers who ask for decaf.'],
        draw(g, x, y) {
            const p = painter(g, x, y, S);
            person(p, { skin: 0xe0b896, hair: 0x6a4a2a, style: 'short', top: 0x3a5a4a, bottom: 0x3a3a3a, shoes: 0x3a2a1e });
            apron(p, 0x8a6a4a);
            p.r(-6, -61, 13, 6, 0x6a4a2a);
            p.r(-9, -78, 19, 8, 0xc98a3a);
        }
    },
    hills: {
        name: 'Mrs. Lin', width: 70,
        lines: ['Somebody left one sock again.', 'Quarters in, rent out. That is the business.', 'Dryer six eats coins. Do not use dryer six.'],
        draw(g, x, y) {
            const p = painter(g, x, y, S);
            person(p, { skin: 0xe8c8a0, hair: 0x2a2a2a, style: 'bun', top: 0xa05a6a, bottom: 0x3a3a4a, shoes: 0x2a2a2a });
            p.r(-6, -66, 5, 4, 0x2a2a2a, .8);
            p.r(2, -66, 5, 4, 0x2a2a2a, .8);
            p.r(-6, -65, 3, 2, 0xf4f4f4);
            p.r(3, -65, 3, 2, 0xf4f4f4);
        }
    },
    palms: {
        name: 'Darla', width: 70,
        lines: ['Coffee is bottomless, hon.', 'Pie of the day is cherry. It is always cherry.', 'Your rent came in. I put it in the pie fund.'],
        draw(g, x, y) {
            const p = painter(g, x, y, S);
            person(p, { skin: 0xe8b890, hair: 0xd86a3a, style: 'updo', top: 0xf6a8c0, bottom: 0xf6a8c0, shoes: 0xf4f4f4, dress: 0xf6a8c0, dressLength: 20, lips: 0xc0282d });
            p.r(-9, -38, 19, 14, 0xffffff);
            p.r(14, -46, 6, 8, 0xffffff);
        }
    },
    neon: {
        name: 'Pixel', width: 70,
        lines: ['High score on Galaxy Blaster is mine. Forever.', 'The token machine is full. That is your rent.', 'Do not kick cabinet three. It kicks back.'],
        draw(g, x, y) {
            const p = painter(g, x, y, S);
            person(p, { skin: 0xc89070, hair: 0x7a3aa0, style: 'short', top: 0x2a2a3a, bottom: 0x3a4a6a, shoes: 0xf4f4f4 });
            p.r(-11, -53, 23, 6, 0x4ff0ff);
            p.r(-10, -72, 2.5, 12, 0x1e1e1e);
            p.r(-10, -74, 20, 2.5, 0x1e1e1e);
            p.r(8, -72, 2.5, 12, 0x1e1e1e);
            p.r(-12, -64, 4, 6, 0xff4fd8);
        }
    },
    peaks: {
        name: 'Ruth', width: 70,
        lines: ['Shh. Rent is in the register.', 'New hiking guides came in. Very thrilling.', 'Late fees fund the ladder. The ladder is important.'],
        draw(g, x, y) {
            const p = painter(g, x, y, S);
            person(p, { skin: 0xf0d0b0, hair: 0xb8b0a8, style: 'bun', top: 0x6a8a6a, bottom: 0x5a4a3a, shoes: 0x3a2a1e, dress: 0x6a5a4a, dressLength: 26 });
            p.r(-11, -53, 23, 22, 0x7a9a7a);
            p.r(-6, -66, 5, 4, 0x8a6a3a);
            p.r(2, -66, 5, 4, 0x8a6a3a);
            p.r(-6, -65, 3, 2, 0xe8f0f4);
            p.r(3, -65, 3, 2, 0xe8f0f4);
        }
    },
    rockies: {
        name: 'Rory', width: 70,
        lines: ['Trued a wheel and patched three tubes. Before lunch.', 'Your rent is in the tip jar. Next to the chain grease.', 'Riding Red Rocks after close. You in?'],
        draw(g, x, y) {
            const p = painter(g, x, y, S);
            person(p, { skin: 0xd8a882, hair: 0x3a2a1e, style: 'short', top: 0x6a7a4a, bottom: 0x6a7a4a, shoes: 0x3a3a3a });
            p.r(-9, -53, 3, 24, 0x4a5a3a);
            p.r(7, -53, 3, 24, 0x4a5a3a);
            p.r(-4, -44, 7, 4, 0x2a2a2a, .5);
            p.r(-9, -77, 19, 6, 0xe86a3a);
            p.r(4, -73, 10, 2, 0xe86a3a);
        }
    },
    lake: {
        name: 'Tony', width: 70,
        lines: ['Deep dish takes forty-five minutes. Patience.', 'Ketchup on a hot dog? Get outta here.', 'Rent is paid. The pizza is not free.'],
        draw(g, x, y) {
            const p = painter(g, x, y, S);
            person(p, { skin: 0xe0b08a, hair: 0x2a1e18, style: 'short', top: 0xf4f4f0, bottom: 0x2a2a2a, shoes: 0x1e1e1e });
            apron(p);
            p.r(-5, -61, 11, 3, 0x2a1e18);
            p.r(-8, -86, 17, 14, 0xffffff);
            p.r(-9, -76, 19, 4, 0xf0f0ea);
        }
    },
    texas: {
        name: 'Dolores', width: 70,
        lines: ['Brisket is done when it is done.', 'Fourteen hours on the smoker. You are welcome.', 'Rent money is in the cash box under the sauce.'],
        draw(g, x, y) {
            const p = painter(g, x, y, S);
            person(p, { skin: 0xb07850, hair: 0x2a1a12, style: 'braid', top: 0x8a2a2a, bottom: 0x34507a, shoes: 0x6a3e1e });
            plaid(p, -11, -53, 23, 24);
            apron(p, 0x3a2a1e);
            p.r(-16, -73, 33, 3, 0x2a2a2a);
            p.r(-9, -83, 19, 11, 0x2a2a2a);
            p.r(-5, -57, 11, 4, 0xc0282d);
        }
    },
    beach: {
        name: 'Marco', width: 70,
        lines: ['Mango-passion is the move. Trust me.', 'Rent is in, the blender is out. Of warranty.', 'Beach volleyball at five. Bring sunscreen.'],
        draw(g, x, y) {
            const p = painter(g, x, y, S);
            person(p, { skin: 0xb88058, hair: 0x1e1410, style: 'short', top: 0x2ab3b0, sleeves: 0xb88058, bottom: 0xf2d06a, shoes: 0xf4f4f4 });
            p.r(-7, -74, 15, 3, 0x1e1e1e);
            p.r(-4, -53, 9, 6, 0xb88058);
        }
    },
    capitol: {
        name: 'Tyler', width: 70,
        lines: ['Senators order oat lattes. Lobbyists pay for them.', 'I am an intern. This is my third job.', 'Your rent cleared committee. Barely.'],
        draw(g, x, y) {
            const p = painter(g, x, y, S);
            person(p, { skin: 0xe8c0a0, hair: 0x8a6a3a, style: 'slick', top: 0x5a7aa0, bottom: 0x4a4a5a, shoes: 0x3a2a1e });
            apron(p, 0x2a3a2e);
            p.r(-1, -53, 2, 22, 0xc0282d);
            p.r(-3, -32, 7, 5, 0xf4f1e2);
        }
    },
    metro: {
        name: 'Sal', width: 70,
        lines: ['You want a pickle? You are getting a pickle.', 'Pastrami is sliced thin. Like your margins.', 'Forty years at this counter. Rent is the easy part.'],
        draw(g, x, y) {
            const p = painter(g, x, y, S);
            person(p, { skin: 0xe0b896, hair: 0xd8d8d8, style: 'short', top: 0xf4f4f0, bottom: 0x2a2a2a, shoes: 0x1e1e1e });
            apron(p);
            p.r(-5, -61, 11, 3, 0xd8d8d8);
            p.r(-9, -78, 19, 7, 0xffffff);
            p.r(-9, -73, 19, 2, 0x2a5a3a);
        }
    }
};
