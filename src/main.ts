import Phaser from 'phaser';
import './style.css';
import { cities, drugs, vehicles, properties, type Property } from './data.ts';
import { project, usOutline, canada, mexico, lakes, stateLines, interstates, routes, towns, type LatLon } from './mapData.ts';
import { fresh, restore, cargo, price, trade, purchase, purchaseProperty, visitCity, workingCash, type State } from './economy.ts';
const key = 'drug-wars-v1';
let state: State = fresh();
try {
    const saved = restore(JSON.parse(localStorage.getItem(key) || 'null'));
    if (saved)
        state = saved;
}
catch { }
const overlay = document.querySelector<HTMLDivElement>('#overlay')!;
let modal = '';
let message = '';
let saveFailed = false;
function save() {
    try {
        localStorage.setItem(key, JSON.stringify(state));
    }
    catch {
        saveFailed = true;
    }
    hud();
}
function hud() { document.querySelector('#hud')!.innerHTML = `<div><small>HEALTH</small><span class="health">▰▰▰▰▰</span></div><div><small>CASH</small>$${state.cash.toLocaleString()}</div><div><small>CARGO</small>${cargo(state)} <span class="muted">/ ${vehicles[state.vehicle].cargoCapacity}</span></div><div><small>YOUR RIDE</small>${vehicles[state.vehicle].name}</div><div><small>LOCATION</small>${cities[state.city].name}</div>`; document.querySelector('footer span:last-child')!.innerHTML = saveFailed ? 'SAVE UNAVAILABLE' : 'LOCAL SAVE <i>●</i>'; }
function close() { modal = ''; overlay.className = ''; overlay.innerHTML = ''; game.canvas.focus(); }
function panel(content: string) { overlay.className = 'active'; overlay.innerHTML = `<section class="panel">${content}</section>`; }
let toastTimer: ReturnType<typeof setTimeout>;
function toast(text: string) {
    let notice = document.querySelector<HTMLDivElement>('#toast');
    if (!notice) {
        notice = document.createElement('div');
        notice.id = 'toast';
        document.querySelector('main')!.append(notice);
    }
    clearTimeout(toastTimer);
    notice.textContent = text;
    notice.classList.add('visible');
    toastTimer = setTimeout(() => notice!.classList.remove('visible'), 4500);
}
function menu() { modal = 'menu'; panel(`<div class="eyebrow">SIX CITIES. ONE COAST TO COAST RUN.</div><h1>Start small.<br>Leave with more.</h1><p>Trade the market. Upgrade your ride. Buy homes and rent-paying businesses. Work your way from Portland to New York City.</p><p><b>← → / A D</b> walk &nbsp; <b>E</b> enter &nbsp; <b>Esc</b> close<br>Walk to the freeway exit to return to the map.</p><div class="actions"><button id="continue">${state.screen === 'city' ? 'CONTINUE ON THE STREET' : 'EXPLORE THE MAP'} →</button><button class="secondary" id="reset">NEW RUN</button></div><p class="muted">~4–6 MINUTE ROUTE · OPTIONAL PROPERTY · AUTO SAVED · DESKTOP KEYBOARD</p>`); document.querySelector('#continue')!.addEventListener('click', close); document.querySelector('#reset')!.addEventListener('click', () => { panel('<h2>Start a new run?</h2><p>This replaces your saved cash, cargo, and city progress.</p><div class="actions"><button id="yes">START FRESH</button><button class="secondary" id="no">KEEP MY RUN</button></div>'); document.querySelector('#no')!.addEventListener('click', menu); document.querySelector('#yes')!.addEventListener('click', () => { state = fresh(); save(); close(); game.scene.start('world'); }); }); }
// One silhouette per vehicle id. Offsets are in unscaled pixels from the car's
// centre line; `cabin` is [bottom-rear, bottom-front, top-rear, top-front].
interface CarLook { color: number; half: number; body: number; roof: number; cabin: [number, number, number, number]; wheel: number; glass?: number; extra?: 'rust' | 'rack' | 'spoiler' | 'spare' | 'chrome' | 'stripe' }
const carLooks: Record<string, CarLook> = {
    starter: { color: 0xa8673a, half: 20, body: 12, roof: 11, cabin: [-18, 12, -17, 4], wheel: 5.5, extra: 'rust' },
    subaru: { color: 0x3f7a4f, half: 23, body: 11, roof: 11, cabin: [-21, 11, -20, 5], wheel: 6, extra: 'rack' },
    tesla: { color: 0xdfe4e6, half: 24, body: 10, roof: 10, cabin: [-17, 13, -8, 4], wheel: 6, glass: 0x26363f },
    bmw: { color: 0x2f5fbf, half: 23, body: 10, roof: 9, cabin: [-14, 12, -8, 5], wheel: 6, extra: 'stripe' },
    jeep: { color: 0x7a7f3c, half: 21, body: 14, roof: 13, cabin: [-18, 8, -18, 6], wheel: 7, extra: 'spare' },
    cadillac: { color: 0x1f262b, half: 27, body: 10, roof: 10, cabin: [-14, 12, -10, 7], wheel: 5.5, extra: 'chrome', glass: 0x4a6470 },
    porsche: { color: 0xd2402e, half: 22, body: 8, roof: 10, cabin: [-16, 12, -6, 2], wheel: 6, extra: 'spoiler' }
};
class World extends Phaser.Scene {
    g!: Phaser.GameObjects.Graphics;
    person!: Phaser.GameObjects.Container;
    cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
    keys!: Record<string, Phaser.Input.Keyboard.Key>;
    walking = 0;
    exitLock = false;
    constructor() { super('world'); }
    create() {
        this.g = this.add.graphics();
        this.cursors = this.input.keyboard!.createCursorKeys();
        this.keys = this.input.keyboard!.addKeys('A,D,E,ESC') as Record<string, Phaser.Input.Keyboard.Key>;
        this.input.keyboard!.on('keydown-E', (event: KeyboardEvent) => {
            if (event.repeat || modal || state.screen !== 'city' || !this.person)
                return;
            if (Math.abs(this.person.x - 365) < 85)
                openShop();
            else if (Math.abs(this.person.x - 835) < 95)
                openDealer();
            else if (Math.abs(this.person.x - 615) < 60)
                openProperty('house');
            else if (Math.abs(this.person.x - 1120) < 75)
                openProperty('business');
        });
        this.input.keyboard!.on('keydown-ESC', () => {
            if (modal)
                close();
            else
                menu();
        });
        if (state.screen === 'city')
            this.city();
        else
            this.map();
        hud();
    }
    label(x: number, y: number, t: string, size = 16, color = '#e6ecda') { return this.add.text(x, y, t, { fontFamily: 'Space Mono, monospace', fontSize: size, color }); }
    rect(x: number, y: number, w: number, h: number, c: number) { this.g.fillStyle(c); this.g.fillRect(x, y, w, h); }
    car(x: number, y: number, color = 0xc4ed76) { this.rect(x - 22, y - 12, 44, 16, color); this.rect(x - 12, y - 22, 25, 12, color); this.rect(x - 9, y - 20, 19, 8, 0x36505b); this.g.fillStyle(0x142328); this.g.fillCircle(x - 13, y + 4, 6); this.g.fillCircle(x + 14, y + 4, 6); }
    // Draw a vehicle facing right; (x, y) is just above the axle line.
    carSprite(x: number, y: number, id: string, s = 1) {
        const look = carLooks[id] ?? carLooks.starter;
        const { color, half, body, roof, wheel } = look;
        const [br, bf, tr, tf] = look.cabin;
        const g = this.g;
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
                box(-half, -body - 2, 5, 2, color);
                break;
            case 'chrome':
                box(-half, -body + 4, half * 2, 1.5, 0xcfd6d8);
                break;
        }
        g.fillStyle(0x142328);
        g.fillCircle(x - (half - 8) * s, y + 4 * s, wheel * s);
        g.fillCircle(x + (half - 8) * s, y + 4 * s, wheel * s);
        g.fillStyle(0x9aa7a6);
        g.fillCircle(x - (half - 8) * s, y + 4 * s, wheel * .4 * s);
        g.fillCircle(x + (half - 8) * s, y + 4 * s, wheel * .4 * s);
    }
    // Smooth a lat/lon path into canvas points.
    road(path: readonly LatLon[], steps = 48) {
        const pts = path.map(p => { const { x, y } = project(p); return new Phaser.Math.Vector2(x, y); });
        return pts.length < 3 ? pts : new Phaser.Curves.Spline(pts).getPoints(steps);
    }
    poly(path: readonly LatLon[]) { return path.map(p => { const { x, y } = project(p); return new Phaser.Geom.Point(x, y); }); }
    stroke(points: Phaser.Math.Vector2[], width: number, color: number, alpha = 1) {
        this.g.lineStyle(width, color, alpha);
        this.g.strokePoints(points, false, false);
    }
    dashed(points: Phaser.Math.Vector2[], on: number, off: number) {
        let carry = 0, drawing = true;
        for (let i = 1; i < points.length; i++) {
            const a = points[i - 1], b = points[i], len = a.distance(b);
            let t = 0;
            while (t < len) {
                const step = Math.min((drawing ? on : off) - carry, len - t);
                if (drawing) {
                    const p = a.clone().lerp(b, t / len), q = a.clone().lerp(b, (t + step) / len);
                    this.g.lineBetween(p.x, p.y, q.x, q.y);
                }
                t += step;
                carry += step;
                if (carry >= (drawing ? on : off)) { carry = 0; drawing = !drawing; }
            }
        }
    }
    shield(x: number, y: number, number: string, active: boolean) {
        const w = number.length > 1 ? 24 : 20;
        this.g.fillStyle(0xf2f2ea, active ? 1 : .55);
        this.g.fillRoundedRect(x - w / 2 - 2, y - 11, w + 4, 22, 5);
        this.g.fillStyle(active ? 0x2a54a3 : 0x48596a);
        this.g.fillRoundedRect(x - w / 2, y - 9, w, 18, 4);
        this.g.fillStyle(active ? 0xc43a31 : 0x6a5a5a);
        this.g.fillRect(x - w / 2, y - 9, w, 5);
        this.add.text(x, y + 3, number, { fontFamily: 'Space Mono, monospace', fontSize: 10, color: '#ffffff', fontStyle: 'bold' }).setOrigin(.5);
    }
    map() {
        const ocean = 0x17323d;
        this.cameras.main.setBounds(0, 0, 1100, 620);
        this.rect(0, 0, 1100, 620, ocean);
        for (let x = 0; x < 1100; x += 35)
            for (let y = 0; y < 620; y += 35) {
                this.g.fillStyle(0x21424c);
                this.g.fillCircle(x, y, 1);
            }
        // Land: neighbours, a drop shadow, then the US itself.
        this.g.fillStyle(0x2f4d4f);
        this.g.fillPoints(this.poly(canada), true);
        this.g.fillPoints(this.poly(mexico), true);
        const us = this.poly(usOutline);
        this.g.fillStyle(0x0d2128);
        this.g.fillPoints(us.map(p => new Phaser.Geom.Point(p.x + 5, p.y + 6)), true);
        this.g.fillStyle(0x4b7060);
        this.g.fillPoints(us, true);
        this.g.lineStyle(1, 0x6e8c76, .5);
        for (const line of stateLines)
            this.g.strokePoints(this.poly(line), false, false);
        const peak = (lat: number, lon: number, size: number) => {
            const { x, y } = project([lat, lon]);
            this.g.fillStyle(0x5f7d66);
            this.g.fillTriangle(x, y - size, x - size * .7, y + size * .4, x + size * .7, y + size * .4);
            this.g.fillStyle(0xd9e2d6, .7);
            this.g.fillTriangle(x, y - size, x - size * .22, y - size * .55, x + size * .22, y - size * .55);
        };
        for (let i = 0; i < 30; i++)
            peak(37 + (i * 7) % 10, -114 + (i * 5) % 9, 8 + i % 3 * 2);
        for (let i = 0; i < 8; i++)
            peak(37.5 + i * 1.2, -121.3 + (i % 2) * .8, 8);
        for (let i = 0; i < 7; i++)
            peak(35.8 + i * .8, -82.5 + i * .65, 6);
        this.g.fillStyle(ocean);
        this.g.lineStyle(1, 0x7d9a70, .8);
        for (const lake of lakes) {
            const pts = this.poly(lake);
            this.g.fillPoints(pts, true);
            this.g.strokePoints(pts, true);
        }
        this.g.lineStyle(2, 0x7d9a70);
        this.g.strokePoints(us, true);
        // Background road network.
        const network = interstates.map(path => this.road(path));
        network.forEach(r => this.stroke(r, 4, 0x2b3c3b, .8));
        network.forEach(r => this.stroke(r, 1.5, 0x8b9b87, .45));
        // The playable route: asphalt with a dashed centre line once a leg is open.
        routes.forEach((leg, i) => {
            const pts = this.road(leg.path, 64);
            const open = state.unlocked.includes(i + 1), driven = state.completed.includes(i);
            if (driven)
                this.stroke(pts, 14, 0xc4ed76, .22);
            this.stroke(pts, 10, 0x0f2026);
            this.stroke(pts, 7, open ? 0x56625c : 0x3a4845);
            if (open) {
                this.g.lineStyle(1.5, 0xf2d36b);
                this.dashed(pts, 6, 5);
            }
        });
        routes.forEach((leg, i) => {
            const mid = this.road(leg.path, 64)[32];
            this.shield(mid.x, mid.y, leg.highway, state.unlocked.includes(i + 1));
        });
        for (const town of towns) {
            const { x, y } = project(town.at);
            this.g.fillStyle(0xb7c7b5, .8);
            this.g.fillCircle(x, y, 2.5);
            this.label(x + 5, y - 5, town.name.toUpperCase(), 8, '#9fb5a5').setAlpha(.75);
        }
        this.label(45, 32, 'THE COAST TO COAST RUN', 12, '#c4ed76');
        this.label(45, 57, 'Choose your next stop.', 26);
        this.label(45, 573, `01 — ${String(cities.length).padStart(2, '0')}    /    USA OVERWORLD`, 10, '#93aaa4');
        this.label(30, 430, 'PACIFIC\nOCEAN', 10, '#6f969d');
        this.label(905, 568, 'ATLANTIC OCEAN', 10, '#6f969d');
        this.label(555, 528, 'GULF OF MEXICO', 10, '#6f969d');
        this.label(560, 66, 'C A N A D A', 11, '#6f969d');
        this.label(330, 450, 'M E X I C O', 11, '#6f969d');
        // City markers. Labels sit where they collide least with the roads.
        const placement: [number, number, number, number][] = [[16, -12, 0, 0], [-16, -12, 1, 0], [-16, -2, 1, 0], [16, 2, 0, 0], [0, 16, .5, 0], [16, -12, 0, 0]];
        cities.forEach((c, i) => {
            const { x, y } = project([c.lat, c.lon]);
            const unlocked = state.unlocked.includes(i), done = state.completed.includes(i);
            this.g.fillStyle(0x0f2026);
            this.g.fillCircle(x, y, 13);
            this.g.fillStyle(unlocked ? 0xc4ed76 : 0x57706a);
            this.g.fillCircle(x, y, 9);
            if (done) {
                this.g.fillStyle(0x0f2026);
                this.g.fillCircle(x, y, 3.5);
            }
            const [dx, dy, ox, oy] = placement[i];
            const text = this.label(x + dx, y + dy, c.name.toUpperCase(), 14, unlocked ? '#f0f4df' : '#a0b2a6').setOrigin(ox, oy).setStroke('#0f2026', 4);
            const status = this.label(x + dx, y + dy + 18, done ? '✓ COMPLETED' : unlocked ? 'ENTER CITY →' : 'LOCKED · ' + vehicles[i].name.toUpperCase(), 9, unlocked ? '#c4ed76' : '#a0b2a6').setOrigin(ox, oy).setStroke('#0f2026', 3);
            if (unlocked) {
                let area = Phaser.Geom.Rectangle.Union(text.getBounds(), status.getBounds());
                area = Phaser.Geom.Rectangle.Union(area, new Phaser.Geom.Rectangle(x - 16, y - 16, 32, 32));
                const hit = this.add.zone(area.x, area.y, area.width, area.height).setOrigin(0).setInteractive({ useHandCursor: true });
                hit.on('pointerdown', () => {
                    if (modal)
                        return;
                    const rent = visitCity(state, i);
                    if (rent === null)
                        return;
                    save();
                    this.scene.restart();
                    if (rent > 0)
                        toast(`RENT COLLECTED +$${rent.toLocaleString()} · ${c.name}`);
                });
                hit.on('pointerover', () => text.setColor('#c4ed76'));
                hit.on('pointerout', () => text.setColor('#f0f4df'));
            }
        });
        // Your actual ride, parked just above the current city.
        const here = project([cities[state.city].lat, cities[state.city].lon]);
        this.carSprite(here.x, here.y - 22, vehicles[state.vehicle].id, .8);
        const finished = state.completed.length === cities.length;
        this.rect(890, 300, 165, 258, 0x132b31);
        this.label(911, 318, 'YOUR ROUTE', 10, '#c4ed76');
        this.label(911, 340, `${String(cities.length).padStart(2, '0')} CITIES\n${String(vehicles.length - 1).padStart(2, '0')} UPGRADES\n01 FINAL RIDE`, 13);
        this.label(911, 402, 'YOUR RIDE', 10, '#92aaa0');
        this.carSprite(972, 452, vehicles[state.vehicle].id, 1.3);
        this.label(911, 472, vehicles[state.vehicle].name, 13);
        this.label(911, 500, finished ? 'RUN COMPLETE ✓' : 'NEXT RIDE', 10, '#92aaa0');
        this.label(911, 520, finished ? vehicles.at(-1)!.name : vehicles[Math.min(state.vehicle + 1, vehicles.length - 1)].name, 15);
        document.querySelector('#hint')!.textContent = 'CLICK AN UNLOCKED CITY · MENU FOR A NEW RUN';
    }
    ground(x: number) { return state.city === 1 ? 480 - 40 * Math.sin(x / 240) : 480; }
    tree(x: number, palm = false) {
        const y = this.ground(x);
        this.rect(x, y - 105, 7, 105, 0x685d43);
        this.g.fillStyle(palm ? 0x648754 : 0x3e7257);
        if (palm) {
            for (let j = 0; j < 5; j++)
                this.g.fillEllipse(x + 3 + Math.cos(j * 1.3) * 20, y - 110 + Math.sin(j * 1.3) * 8, 65, 12);
        }
        else {
            this.g.fillTriangle(x + 3, y - 158, x - 28, y - 75, x + 34, y - 75);
            this.g.fillTriangle(x + 3, y - 120, x - 33, y - 40, x + 39, y - 40);
        }
    }
    city() {
        const c = cities[state.city];
        this.cameras.main.setBounds(0, 0, 1560, 620);
        this.rect(0, 0, 1560, 620, c.sky);
        this.g.fillStyle(state.city === 2 ? 0xf6e3a9 : 0xc9dad1);
        this.g.fillCircle(1230, 90, 45);
        // Small scenery changes give each new stop its own silhouette.
        if (state.city === 3) {
            for (let i = 0; i < 5; i++) {
                const x = i * 360 - 80;
                this.g.fillStyle(0x899baa);
                this.g.fillTriangle(x, 390, x + 200, 120 + i % 2 * 35, x + 440, 390);
                this.g.fillStyle(0xe4ebe6);
                this.g.fillTriangle(x + 143, 195 + i % 2 * 35, x + 200, 120 + i % 2 * 35, x + 264, 195 + i % 2 * 35);
            }
        }
        if (state.city === 4) {
            this.rect(0, 335, 1560, 145, 0x6a9dae);
            for (let x = 0; x < 1560; x += 90)
                this.rect(x, 362, 42, 3, 0xa6cbd1);
        }
        const dense = state.city >= 4;
        const spacing = dense ? 100 : 135;
        const skylineColor = [0x789696, 0x789696, 0x789696, 0xb6ada0, 0x627e91, 0x847e88][state.city];
        for (let i = 0; i < Math.ceil(1560 / spacing); i++) {
            const x = i * spacing;
            const top = dense ? 140 - i % 4 * 22 : 225 - i % 3 * 25;
            this.rect(x, top, dense ? 90 : 110, 480 - top, skylineColor);
            for (let y = top + 20; y < 425; y += 45) {
                for (let j = 0; j < 4; j++)
                    this.rect(x + 12 + j * 20, y, 8, dense ? 18 : 30, dense ? 0xd0c6a5 : 0x9db5b1);
            }
            if (state.city === 4 && i % 4 === 1)
                this.rect(x + 40, top - 40, 4, 40, skylineColor);
            if (state.city === 5 && i % 3 === 0) {
                this.rect(x + 25, top - 35, 35, 28, 0x5e5253);
                this.rect(x + 28, top - 7, 4, 7, 0x463f47);
                this.rect(x + 53, top - 7, 4, 7, 0x463f47);
                this.g.fillStyle(0x5e5253);
                this.g.fillTriangle(x + 20, top - 35, x + 42, top - 48, x + 65, top - 35);
            }
        }
        for (let x = 0; x < 1560; x += 4)
            this.rect(x, this.ground(x), 4, 620 - this.ground(x), 0x37484b);
        for (let x = 0; x < 1560; x += 80)
            this.rect(x, this.ground(x) + 65, 40, 3, 0xb2b5a0);
        if (state.city < 4)
            [80, 510, 910, 1220, 1500].forEach(x => this.tree(x, state.city === 2));
        else {
            // Chicago's elevated rail and New York's fire escapes are scenery only.
            if (state.city === 4) {
                for (let x = 50; x < 1560; x += 260)
                    this.rect(x, 286, 9, 194, 0x435c68);
                this.rect(0, 278, 1560, 12, 0x435c68);
                this.rect(960, 239, 210, 38, 0xa8bdc2);
                for (let x = 975; x < 1170; x += 35)
                    this.rect(x, 246, 23, 18, 0x385663);
            }
            else {
                for (let x = 30; x < 1560; x += 300) {
                    for (let y = 215; y < 400; y += 60) {
                        this.rect(x, y, 60, 5, 0x453f47);
                        this.rect(x + 15, y, 4, 60, 0x453f47);
                    }
                }
                this.car(1050, 510, 0xe8ba54);
                this.car(550, 530, 0xe8ba54);
            }
        }
        this.building(220, 210, 'CORNER MARKET', 'DRUG TRADING', [0x385c52, 0x385c52, 0x385c52, 0x786a57, 0x4d657b, 0x785d59][state.city]);
        this.building(690, 245, 'MOTOR CO.', 'VEHICLE DEALERSHIP', 0x535e66);
        // The dealership shows the ride for sale; your own ride is parked at the kerb.
        this.carSprite(850, this.ground(850) - 24, vehicles[Math.min(state.city + 1, vehicles.length - 1)].id, 1.4);
        this.carSprite(150, this.ground(150) + 45, vehicles[state.vehicle].id, 1.5);
        this.propertyBuilding(properties.find(p => p.city === state.city && p.kind === 'house')!, 470, 185);
        this.propertyBuilding(properties.find(p => p.city === state.city && p.kind === 'business')!, 975, 230);
        this.rect(1330, this.ground(1330) - 145, 7, 145, 0x738175);
        this.rect(1260, this.ground(1330) - 145, 165, 55, 0x355c48);
        this.label(1275, this.ground(1330) - 132, 'FREEWAY →', 18);
        this.label(1277, this.ground(1330) - 109, 'RETURN TO USA MAP', 9);
        this.label(28, 25, c.name.toUpperCase(), 28, '#203d3a').setScrollFactor(0);
        this.label(29, 67, c.tag, 10, '#355550').setScrollFactor(0);
        this.person = this.add.container(state.x, this.ground(state.x));
        const art = this.add.graphics();
        art.fillStyle(0x1c2a31);
        art.fillRect(-8, -29, 7, 29);
        art.fillRect(2, -29, 7, 29);
        art.fillStyle(0xc4ed76);
        art.fillRect(-11, -53, 23, 27);
        art.fillStyle(0xd5ad87);
        art.fillRect(-7, -69, 15, 16);
        art.fillStyle(0x23373a);
        art.fillRect(-8, -73, 17, 8);
        art.fillStyle(0xd5ad87);
        art.fillRect(-15, -50, 5, 22);
        art.fillRect(12, -50, 5, 22);
        this.person.add(art);
        this.cameras.main.startFollow(this.person, true, .12, 1);
        this.cameras.main.setFollowOffset(0, this.ground(state.x) - 310);
        this.exitLock = false;
        document.querySelector('#hint')!.textContent = '← → / A D  WALK     E  ENTER     WALK RIGHT TO THE FREEWAY EXIT';
    }
    building(x: number, w: number, name: string, sub: string, color: number) { const y = this.ground(x + w / 2); this.rect(x, y - 205, w, 205, color); this.rect(x - 7, y - 209, w + 14, 13, 0x263e3d); this.rect(x + 14, y - 175, w - 28, 44, 0x1e3535); this.label(x + 24, y - 164, name, 17, '#d7e3bc'); this.label(x + 25, y - 139, sub, 8, '#99b5a0'); this.rect(x + 30, y - 105, 65, 65, 0x87aaa0); this.rect(x + 118, y - 99, 54, 99, 0x223b38); this.rect(x + 159, y - 48, 4, 4, 0xdbeaaa); this.label(x + 120, y - 30, '[ E ]', 11, '#c4ed76'); }
    propertyBuilding(asset: Property, x: number, width: number) {
        const owned = state.assets.includes(asset.id);
        const isHouse = asset.kind === 'house';
        this.building(x, width, isHouse ? 'HOUSE' : 'BUSINESS', owned ? 'OWNED BY YOU' : 'FOR SALE', isHouse ? 0x9b7964 : 0x547c78);
        const y = this.ground(x + width / 2);
        if (isHouse) {
            this.g.fillStyle(0x53463f);
            this.g.fillTriangle(x - 10, y - 210, x + width / 2, y - 260, x + width + 10, y - 210);
            this.rect(x + width - 45, y - 250, 15, 40, 0x765f52);
        }
        else {
            for (let dx = 15; dx < width - 15; dx += 20) {
                this.rect(x + dx, y - 124, 20, 16, dx % 40 === 15 ? 0xc4ed76 : 0xe6e9c8);
            }
        }
        this.label(x + 20, y - 14, owned ? (isHouse ? 'HOME SWEET HOME' : `RENT +$${asset.rent} / VISIT`) : `$${asset.price.toLocaleString()} TO OWN`, 9, owned ? '#c4ed76' : '#e6e9c8');
    }
    update(_time: number, delta: number) {
        if (state.screen !== 'city' || !this.person || modal)
            return;
        const left = this.cursors.left.isDown || this.keys.A.isDown, right = this.cursors.right.isDown || this.keys.D.isDown;
        const direction = Number(right) - Number(left);
        this.person.x = Phaser.Math.Clamp(this.person.x + direction * 300 * Math.min(delta, 50) / 1000, 35, 1480);
        this.person.y = this.ground(this.person.x);
        this.cameras.main.setFollowOffset(0, this.person.y - 310);
        this.walking += delta;
        this.person.scaleX = direction || this.person.scaleX;
        this.person.rotation = direction ? Math.sin(this.walking / 90) * .025 : 0;
        state.x = this.person.x;
        if (direction && Math.floor(_time / 500) !== Math.floor((_time - delta) / 500))
            save();
        const shop = Math.abs(this.person.x - 365) < 85, dealer = Math.abs(this.person.x - 835) < 95;
        const house = Math.abs(this.person.x - 615) < 60, business = Math.abs(this.person.x - 1120) < 75;
        document.querySelector('#hint')!.textContent = shop ? 'E  ENTER CORNER MARKET · BUY LOW, SELL HIGH' : dealer ? 'E  ENTER MOTOR CO. · UPGRADE YOUR RIDE' : house ? 'E  ENTER HOUSE · BUY A HOME' : business ? 'E  ENTER BUSINESS · EARN RENT EACH CITY VISIT' : '← → / A D  WALK     E  ENTER     FREEWAY EXIT →';
        if (this.person.x > 1390 && !this.exitLock) {
            this.exitLock = true;
            state.screen = 'map';
            save();
            this.scene.restart();
        }
    }
}
function openShop() { modal = 'shop'; message = ''; renderShop(); }
// Build the shop once; the 1s timer only patches text and disabled flags so
// buttons are never replaced mid-click.
function renderShop() {
    panel(`<div class="eyebrow">${cities[state.city].name.toUpperCase()} / CORNER MARKET</div><h2>Make your next move.</h2><p><span id="market-phase"></span><br>Buy low, wait for demand, sell high. Prices also vary by city. <b>Shift + click</b> trades the maximum.</p><table class="market"><thead><tr><th>DRUG</th><th>PRICE</th><th>OWNED</th><th>TRADE 1 UNIT</th></tr></thead><tbody>${drugs.map(d => `<tr data-row="${d}"><td>${d}</td><td class="price"></td><td class="owned"></td><td><button data-drug="${d}" data-buy="true">BUY</button><button class="secondary" data-drug="${d}" data-buy="false">SELL</button></td></tr>`).join('')}</tbody></table><div class="status"></div><div class="actions"><button class="secondary" id="leave">BACK TO STREET →</button></div>`);
    document.querySelectorAll<HTMLButtonElement>('[data-drug]').forEach(b => b.addEventListener('click', (event) => {
        const d = b.dataset.drug as typeof drugs[number];
        const buy = b.dataset.buy === 'true';
        // One timestamp for the whole trade so the quoted price is the price charged.
        const now = Date.now();
        const unitPrice = price(state, d, now);
        const quantity = event.shiftKey ? (buy ? Math.min(Math.floor(state.cash / unitPrice), vehicles[state.vehicle].cargoCapacity - cargo(state)) : state.inventory[d]) : 1;
        const cost = unitPrice * quantity;
        if (trade(state, d, buy, quantity, now)) {
            message = `${buy ? 'Bought' : 'Sold'} ${quantity} ${d} for $${cost}.`;
            save();
        }
        else
            message = 'Trade unavailable. Check cash and cargo.';
        updateShop();
    }));
    document.querySelector('#leave')!.addEventListener('click', close);
    updateShop();
}
function updateShop() {
    const now = Date.now();
    const seconds = 10 - Math.floor((now - state.marketEpoch) / 1000) % 10;
    const high = Math.floor((now - state.marketEpoch) / 10000) % 2;
    const full = cargo(state) >= vehicles[state.vehicle].cargoCapacity;
    document.querySelector('#market-phase')!.textContent = `Market ${high ? 'HIGH · a good time to sell' : 'LOW · a good time to buy'} · changes in ${seconds}s.`;
    for (const d of drugs) {
        const row = document.querySelector(`[data-row="${d}"]`)!;
        const unitPrice = price(state, d, now);
        row.querySelector('.price')!.textContent = `$${unitPrice}`;
        row.querySelector('.owned')!.textContent = String(state.inventory[d]);
        row.querySelector<HTMLButtonElement>('[data-buy="true"]')!.disabled = state.cash < unitPrice || full;
        row.querySelector<HTMLButtonElement>('[data-buy="false"]')!.disabled = !state.inventory[d];
    }
    document.querySelector('#overlay .status')!.textContent = message || `$${state.cash.toLocaleString()} CASH · ${cargo(state)} / ${vehicles[state.vehicle].cargoCapacity} CARGO`;
}
function openDealer() {
    modal = 'dealer';
    const v = vehicles[state.city + 1], done = state.completed.includes(state.city);
    panel(`<div class="eyebrow">${cities[state.city].name.toUpperCase()} / MOTOR CO.</div><h2>A better ride. A bigger run.</h2><p>Keep $${workingCash(state)} in working cash after purchase for your next trade.</p><div class="vehicle"><strong>${v.name}</strong><p>${v.cargoCapacity} cargo units · $${v.price.toLocaleString()}</p></div><p>${done ? 'You already own this ride. Keep trading or head to the freeway.' : state.city < cities.length - 1 ? `Buy this ride to complete ${cities[state.city].name} and unlock ${cities[state.city + 1].name}.` : `Buy the ${v.name} to complete the coast to coast run.`}</p><div class="status">${done ? 'CITY COMPLETED ✓' : state.cash < v.price + workingCash(state) ? `$${(v.price + workingCash(state) - state.cash).toLocaleString()} more needed. Trade low → high. Keep $${workingCash(state)} working cash.` : `$${state.cash.toLocaleString()} AVAILABLE`}</div><div class="actions"><button id="purchase" ${done || state.cash < v.price + workingCash(state) ? 'disabled' : ''}>BUY ${v.name.toUpperCase()}</button><button class="secondary" id="leave">BACK TO STREET</button></div>`);
    document.querySelector('#leave')!.addEventListener('click', close);
    document.querySelector('#purchase')!.addEventListener('click', () => {
        if (purchase(state)) {
            save();
            panel(`<div class="eyebrow">CITY COMPLETE ✓</div><h1>${state.city === cities.length - 1 ? 'Coast to coast. Conquered.' : 'Keys in hand.'}</h1><p>${v.name} purchased. Cargo upgraded to ${v.cargoCapacity} units.<br>${state.city === cities.length - 1 ? `You completed all ${cities.length} cities. Keep playing and trading.` : `${cities[state.city + 1].name} is now unlocked.`}<br>Walk right to the freeway to return to the map.</p><button id="done">BACK TO STREET →</button>`);
            document.querySelector('#done')!.addEventListener('click', close);
        }
    });
}
function openProperty(kind: Property['kind']) {
    modal = 'property';
    const asset = properties.find(p => p.city === state.city && p.kind === kind)!;
    const owned = state.assets.includes(asset.id);
    const reserve = workingCash(state);
    const canBuy = state.cash >= asset.price + reserve;
    panel(`<div class="eyebrow">${cities[state.city].name.toUpperCase()} / ${kind.toUpperCase()}</div>
        <h2>${asset.name}</h2>
        <div class="vehicle"><strong>${owned ? 'Owned by you' : `$${asset.price.toLocaleString()}`}</strong>
        <p>${kind === 'business' ? `Pays $${asset.rent} rent each time you enter ${cities[state.city].name} from the USA map.` : `Your own home in ${cities[state.city].name}.`}</p></div>
        <p>${kind === 'business' ? 'Rent arrives automatically on your next city visit. Your first payment comes after you leave and return.' : 'House ownership is saved. Homes are a place to call your own and do not pay rent.'}</p>
        <div class="status">${owned ? 'OWNERSHIP SAVED ✓' : canBuy ? `$${state.cash.toLocaleString()} AVAILABLE · KEEP $${reserve} WORKING CASH` : `$${(asset.price + reserve - state.cash).toLocaleString()} MORE NEEDED · KEEP $${reserve} WORKING CASH`}</div>
        <div class="actions"><button id="buy-property" ${owned || !canBuy ? 'disabled' : ''}>${owned ? 'ALREADY OWNED' : `BUY ${kind.toUpperCase()}`}</button><button class="secondary" id="leave">BACK TO STREET</button></div>`);
    document.querySelector('#leave')!.addEventListener('click', close);
    document.querySelector('#buy-property')!.addEventListener('click', () => {
        if (!purchaseProperty(state, asset.id))
            return;
        save();
        game.scene.start('world');
        toast(`${kind === 'house' ? 'HOME' : 'BUSINESS'} PURCHASED · ${asset.name}`);
        openProperty(kind);
    });
}
const game = new Phaser.Game({ type: Phaser.AUTO, parent: 'game', width: 1100, height: 620, backgroundColor: '#19343e', pixelArt: true, scene: [World], scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH }, input: { keyboard: true } });
document.querySelector('#menu')!.addEventListener('click', menu);
document.querySelector('.brand')!.addEventListener('click', e => { e.preventDefault(); menu(); });
setInterval(() => {
    if (modal === 'shop')
        updateShop();
}, 1000);
window.addEventListener('pagehide', save);
save();
menu();
