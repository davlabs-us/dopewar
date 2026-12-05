import Phaser from 'phaser';

// One side-view silhouette per vehicle id. Offsets are unscaled pixels from the
// car's centre; `cabin` is [bottom-rear, bottom-front, top-rear, top-front].
type Extra = 'rust' | 'rack' | 'spoiler' | 'spare' | 'chrome' | 'stripe' | 'racing' | 'bed' | 'blackroof' | 'taxi';
interface CarLook { color: number; half: number; body: number; roof: number; cabin: [number, number, number, number]; wheel: number; glass?: number; extra?: Extra }
const looks: Record<string, CarLook> = {
    starter: { color: 0xa8673a, half: 20, body: 12, roof: 11, cabin: [-18, 12, -17, 4], wheel: 5.5, extra: 'rust' },
    subaru: { color: 0x3f7a4f, half: 23, body: 11, roof: 11, cabin: [-21, 11, -20, 5], wheel: 6, extra: 'rack' },
    tesla: { color: 0xdfe4e6, half: 24, body: 10, roof: 10, cabin: [-17, 13, -8, 4], wheel: 6, glass: 0x26363f },
    bmw: { color: 0x2f5fbf, half: 23, body: 10, roof: 9, cabin: [-14, 12, -8, 5], wheel: 6, extra: 'stripe' },
    mustang: { color: 0xe3a51b, half: 23, body: 9, roof: 9, cabin: [-13, 9, -7, 3], wheel: 6, extra: 'racing' },
    jeep: { color: 0x7a7f3c, half: 21, body: 14, roof: 13, cabin: [-18, 8, -18, 6], wheel: 7, extra: 'spare' },
    pickup: { color: 0x5b6670, half: 27, body: 13, roof: 12, cabin: [-4, 13, -2, 9], wheel: 7, extra: 'bed' },
    cadillac: { color: 0x1f262b, half: 27, body: 10, roof: 10, cabin: [-14, 12, -10, 7], wheel: 5.5, extra: 'chrome', glass: 0x4a6470 },
    tahoe: { color: 0xe9ebe6, half: 27, body: 14, roof: 12, cabin: [-25, 13, -24, 8], wheel: 7, extra: 'chrome' },
    gwagon: { color: 0xef9ab8, half: 23, body: 14, roof: 14, cabin: [-21, 10, -21, 9], wheel: 6.5, extra: 'spare' },
    rangerover: { color: 0x2e4a3b, half: 25, body: 13, roof: 12, cabin: [-22, 12, -22, 7], wheel: 6.5, extra: 'blackroof' },
    porsche: { color: 0xd2402e, half: 22, body: 8, roof: 10, cabin: [-16, 12, -6, 2], wheel: 6, extra: 'spoiler' },
    taxi: { color: 0xe8ba54, half: 24, body: 11, roof: 10, cabin: [-14, 13, -9, 6], wheel: 6, extra: 'taxi' }
};
export const trafficIds = ['subaru', 'tesla', 'bmw', 'mustang', 'jeep', 'pickup', 'cadillac', 'tahoe', 'gwagon', 'rangerover', 'porsche'];

// Draw a vehicle facing right; (x, y) is just above the axle line.
export function drawCar(g: Phaser.GameObjects.Graphics, x: number, y: number, id: string, s = 1) {
    const look = looks[id] ?? looks.starter;
    const { color, half, body, roof, wheel } = look;
    const [br, bf, tr, tf] = look.cabin;
    const P = (dx: number, dy: number) => new Phaser.Geom.Point(x + dx * s, y + dy * s);
    const box = (dx: number, dy: number, w: number, h: number, c: number) => { g.fillStyle(c); g.fillRect(x + dx * s, y + dy * s, w * s, h * s); };
    g.fillStyle(0x000000, .25);
    g.fillEllipse(x, y + (4 + wheel) * s, (half * 2 + 6) * s, 5 * s);
    if (look.extra === 'spare') {
        g.fillStyle(0x1b2629);
        g.fillCircle(x - (half + 2) * s, y - body * .55 * s, 6 * s);
    }
    box(-half, -body, half * 2, body + 4, color);
    g.fillStyle(color);
    g.fillPoints([P(br, -body), P(tr, -body - roof), P(tf, -body - roof), P(bf, -body)], true);
    g.fillStyle(look.glass ?? 0x36505b);
    g.fillPoints([P(br + 3, -body), P(tr + 2.5, -body - roof + 2), P(tf - 1.5, -body - roof + 2), P(bf - 3.5, -body)], true);
    box((tr + tf) / 2 - 1, -body - roof, 2, roof, color);
    box(half - 3, -body + 2, 3, 3, 0xf6e7a1);
    box(-half, -body + 2, 2.5, 3, 0xd04a3a);
    switch (look.extra) {
        case 'rust':
            box(-12, -5, 5, 3, 0x6e4426);
            box(6, -9, 4, 2, 0x6e4426);
            break;
        case 'rack':
            box(tr - 1, -body - roof - 3, tf - tr + 2, 1.5, 0x1f2d30);
            box(tr + 2, -body - roof - 2, 1.5, 2, 0x1f2d30);
            box(tf - 3, -body - roof - 2, 1.5, 2, 0x1f2d30);
            break;
        case 'spoiler':
            box(-half, -body - 4, 7, 2, 0x1f2d30);
            box(-half + 2, -body - 2, 1.5, 2, 0x1f2d30);
            break;
        case 'stripe':
            box(-half + 4, -body + 1, 4, 1.5, 0x8fc4ff);
            box(-half + 8, -body + 1, 4, 1.5, 0x1d2f6b);
            box(-half + 12, -body + 1, 4, 1.5, 0xd8443a);
            break;
        case 'racing':
            box(-half, -body + 3, half * 2, 1.5, 0x1b1b1b);
            box(-half, -body + 6, half * 2, 1.5, 0x1b1b1b);
            box(bf + 2, -body - 2, 6, 2, 0x1b1b1b);
            break;
        case 'bed':
            box(-half, -body - 4, br + half, 4, color);
            box(-half + 2, -body - 3, br + half - 4, 2, 0x2b3236);
            box(tr, -body - roof - 2, tf - tr, 2, 0xf6e7a1);
            break;
        case 'blackroof':
            box(tr, -body - roof, tf - tr, 2.5, 0x121618);
            break;
        case 'chrome':
            box(-half, -body + 4, half * 2, 1.5, 0xcfd6d8);
            break;
        case 'taxi':
            box(-4, -body - roof - 4, 9, 4, 0xf4f1e2);
            box(-half, -body + 4, half * 2, 2, 0x1b1b1b);
            break;
    }
    g.fillStyle(0x142328);
    g.fillCircle(x - (half - 8) * s, y + 4 * s, wheel * s);
    g.fillCircle(x + (half - 8) * s, y + 4 * s, wheel * s);
    g.fillStyle(0x9aa7a6);
    g.fillCircle(x - (half - 8) * s, y + 4 * s, wheel * .4 * s);
    g.fillCircle(x + (half - 8) * s, y + 4 * s, wheel * .4 * s);
}
