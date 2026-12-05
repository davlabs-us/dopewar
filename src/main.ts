import Phaser from 'phaser';
import './style.css';
import { cities, drugs, vehicles, properties, bankRate, bankInterestCap, type Property, type Theme } from './data.ts';
import { project, usOutline, canada, mexico, lakes, stateLines, interstates, routes, towns, type LatLon } from './mapData.ts';
import { fresh, restore, cargo, capacity, price, marketHigh, trade, purchase, purchaseProperty, visitCity, workingCash, deposit, withdraw, interestFor, netWorth, rest, saleBonus, type State } from './economy.ts';
import { drawCar, trafficIds } from './cars.ts';
import { drawRoom, residents, FLOOR_Y, DOOR, type Label, type Resident } from './interiors.ts';
import { drawShop, workers, WORKER_X, WORKER_Y } from './shops.ts';
import { STREET_WIDTH, FAR_FACTOR, MID_FACTOR, groundAt, night, seeded, drawSky, drawCloud, drawFar, drawSkyline, drawTree, treeKind } from './scenery.ts';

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
const money = (n: number) => `$${Math.round(n).toLocaleString()}`;
function save() {
    try {
        localStorage.setItem(key, JSON.stringify(state));
    }
    catch {
        saveFailed = true;
    }
    hud();
}
function hud() {
    document.querySelector('#hud')!.innerHTML = `<div><small>CASH</small>${money(state.cash)}</div><div><small>BANK</small>${money(state.bank)}</div><div><small>CARGO</small>${cargo(state)} <span class="muted">/ ${capacity(state)}</span></div><div><small>YOUR RIDE</small>${vehicles[state.vehicle].name}</div><div><small>LOCATION</small>${cities[state.city].name}</div>`;
    document.querySelector('footer span:last-child')!.innerHTML = saveFailed ? 'SAVE UNAVAILABLE' : 'LOCAL SAVE <i>●</i>';
}
function close() { modal = ''; overlay.className = ''; overlay.innerHTML = ''; game.canvas.focus(); }
function panel(content: string) { overlay.className = 'active'; overlay.innerHTML = `<section class="panel">${content}</section>`; }
function on(selector: string, handler: (event: MouseEvent) => void) { document.querySelector(selector)?.addEventListener('click', e => handler(e as MouseEvent)); }
// Where the car sits on the map after driving to a city it cannot enter yet.
let mapCar: number | null = null;
// Which owned building in the current city the player is standing in (not saved).
let inside: Property['kind'] | null = null;
const propertyHere = (kind: Property['kind']) => properties.find(p => p.city === state.city && p.kind === kind)!;
const owns = (kind: Property['kind']) => state.assets.includes(propertyHere(kind).id);
const occupantOf = (kind: Property['kind']) => (kind === 'house' ? residents : workers)[cities[state.city].theme];
function enterRoom(kind: Property['kind']) { inside = kind; close(); game.scene.start('world'); }
// A just-bought car waiting for its showroom reveal, and what to show after it.
let showroom: { vehicle: number; then: () => void } | null = null;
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
function menu() {
    modal = 'menu';
    panel(`<div class="eyebrow">${cities.length} CITIES. ONE COAST TO COAST RUN.</div><h1>Start small.<br>Leave with more.</h1><p>Trade the market. Upgrade your ride. Bank your profits, buy homes and rent-paying businesses. Work your way from Portland to New York City.</p><p><b>← → / A D</b> walk &nbsp; <b>Shift</b> run &nbsp; <b>E</b> enter &nbsp; <b>Esc</b> close<br>Walk to the freeway exit to return to the map.</p><div class="actions"><button id="continue">${state.screen === 'city' ? 'CONTINUE ON THE STREET' : 'EXPLORE THE MAP'} →</button><button class="secondary" id="reset">NEW RUN</button></div><p class="muted">~8–10 MINUTE ROUTE · OPTIONAL PROPERTY · AUTO SAVED · DESKTOP KEYBOARD</p>`);
    on('#continue', close);
    on('#reset', () => {
        panel('<h2>Start a new run?</h2><p>This replaces your saved cash, bank balance, cargo, and city progress.</p><div class="actions"><button id="yes">START FRESH</button><button class="secondary" id="no">KEEP MY RUN</button></div>');
        on('#no', menu);
        on('#yes', () => { state = fresh(); mapCar = null; inside = null; showroom = null; save(); close(); game.scene.start('world'); });
    });
}

// Street layout. Interaction zones come from the same numbers the art uses.
type SpotId = 'market' | 'news' | 'house' | 'bank' | 'dealer' | 'business';
const layout: { id: SpotId; x: number; w: number; hint: string }[] = [
    { id: 'market', x: 200, w: 220, hint: 'E  ENTER CORNER MARKET · BUY LOW, SELL HIGH' },
    { id: 'news', x: 470, w: 130, hint: 'E  READ THE NEWSSTAND · COMPARE CITY PRICES' },
    { id: 'house', x: 650, w: 190, hint: 'E  ENTER HOUSE · BUY A HOME' },
    { id: 'bank', x: 900, w: 230, hint: 'E  ENTER BANK · EARN INTEREST EACH VISIT' },
    { id: 'dealer', x: 1180, w: 250, hint: 'E  ENTER MOTOR CO. · UPGRADE YOUR RIDE' },
    { id: 'business', x: 1480, w: 230, hint: 'E  ENTER BUSINESS · EARN RENT EACH VISIT' }
];
const spotAt = (x: number) => layout.find(b => Math.abs(x - (b.x + b.w / 2)) < b.w / 2 + 10);
const FREEWAY_X = 1860, EXIT_X = 1905;
const openers: Record<SpotId, () => void> = {
    market: () => openShop(), news: () => openNews(), house: () => owns('house') ? enterRoom('house') : openProperty('house'),
    bank: () => openBank(), dealer: () => openDealer(), business: () => owns('business') ? enterRoom('business') : openProperty('business')
};

interface Mover { body: Phaser.GameObjects.Container; speed: number; lane: number }
class World extends Phaser.Scene {
    g!: Phaser.GameObjects.Graphics;
    person: Phaser.GameObjects.Container | null = null;
    torso!: Phaser.GameObjects.Graphics;
    legs: Phaser.GameObjects.Graphics[] = [];
    bubble!: Phaser.GameObjects.Text;
    cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
    keys!: Record<string, Phaser.Input.Keyboard.Key>;
    clouds: Phaser.GameObjects.Graphics[] = [];
    traffic: Mover[] = [];
    train: Phaser.GameObjects.Graphics | null = null;
    theme: Theme = 'pines';
    walking = 0;
    exitLock = false;
    // People are drawn larger indoors.
    personScale = 1;
    residentX = 0;
    resident: { say: Phaser.GameObjects.Text; line: number; who: Resident } | null = null;
    // An evening at home happens once per time you walk in; `busy` freezes the player while it plays.
    evening = false;
    busy = false;
    constructor() { super('world'); }
    create() {
        this.person = null;
        this.clouds = [];
        this.traffic = [];
        this.train = null;
        this.cursors = this.input.keyboard!.createCursorKeys();
        this.keys = this.input.keyboard!.addKeys('A,D,E,ESC,SHIFT') as Record<string, Phaser.Input.Keyboard.Key>;
        this.input.keyboard!.on('keydown-E', (event: KeyboardEvent) => {
            if (event.repeat || modal || state.screen !== 'city' || !this.person)
                return;
            if (inside) {
                const at = this.indoorSpot(this.person.x);
                if (at === 'door')
                    this.leaveRoom();
                else if (at === 'talk' && inside === 'house' && !this.evening)
                    this.spendEvening();
                else if (at === 'talk')
                    this.talk();
                return;
            }
            const spot = spotAt(this.person.x);
            if (spot)
                openers[spot.id]();
        });
        this.input.keyboard!.on('keydown-ESC', () => modal ? close() : menu());
        this.personScale = 1;
        this.resident = null;
        this.evening = false;
        this.busy = false;
        if (state.screen !== 'city')
            inside = null;
        if (showroom)
            this.reveal(showroom.vehicle);
        else if (state.screen === 'city' && inside)
            this.room(inside);
        else if (state.screen === 'city')
            this.city();
        else
            this.map();
        hud();
    }
    label(x: number, y: number, t: string, size = 16, color = '#e6ecda') { return this.add.text(x, y, t, { fontFamily: 'Space Mono, monospace', fontSize: size, color }); }
    rect(x: number, y: number, w: number, h: number, c: number, alpha = 1) { this.g.fillStyle(c, alpha); this.g.fillRect(x, y, w, h); }

    // ---------- USA map ----------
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
        this.g = this.add.graphics();
        this.cameras.main.setBounds(0, 0, 1100, 620);
        this.rect(0, 0, 1100, 620, ocean);
        for (let x = 0; x < 1100; x += 35)
            for (let y = 0; y < 620; y += 35) {
                this.g.fillStyle(0x21424c);
                this.g.fillCircle(x, y, 1);
            }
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
        const network = interstates.map(path => this.road(path));
        network.forEach(r => this.stroke(r, 4, 0x2b3c3b, .8));
        network.forEach(r => this.stroke(r, 1.5, 0x8b9b87, .45));
        const legs = routes.map(leg => this.road(leg.path, 64));
        legs.forEach((pts, i) => {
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
        legs.forEach((pts, i) => this.shield(pts[32].x, pts[32].y, routes[i].highway, state.unlocked.includes(i + 1)));
        for (const town of towns) {
            const { x, y } = project(town.at);
            this.g.fillStyle(0xb7c7b5, .8);
            this.g.fillCircle(x, y, 2.5);
            const text = this.label(x + 5, y - 5, town.name.toUpperCase(), 8, '#9fb5a5').setAlpha(.75);
            if (town.side === 'left')
                text.setPosition(x - 5 - text.width, y - 5);
        }
        this.label(45, 32, 'THE COAST TO COAST RUN', 12, '#c4ed76');
        this.label(45, 57, 'Choose your next stop.', 26);
        this.label(45, 573, `01 — ${String(cities.length).padStart(2, '0')}    /    USA OVERWORLD`, 10, '#93aaa4');
        this.label(30, 430, 'PACIFIC\nOCEAN', 10, '#6f969d');
        this.label(905, 568, 'ATLANTIC OCEAN', 10, '#6f969d');
        this.label(555, 528, 'GULF OF MEXICO', 10, '#6f969d');
        this.label(560, 66, 'C A N A D A', 11, '#6f969d');
        this.label(330, 450, 'M E X I C O', 11, '#6f969d');
        // The frontier city (unlocked, not yet completed) pulses.
        const goal = cities.findIndex((_, i) => state.unlocked.includes(i) && !state.completed.includes(i));
        if (goal >= 0) {
            const { x, y } = project([cities[goal].lat, cities[goal].lon]);
            const ring = this.add.circle(x, y, 13).setStrokeStyle(3, 0xc4ed76).setFillStyle(0, 0);
            this.tweens.add({ targets: ring, scale: 2.1, alpha: 0, duration: 1400, repeat: -1 });
        }
        const placement = { right: [16, -12, 0], left: [-16, -12, 1], below: [0, 16, .5], 'below-left': [-12, 10, 1], 'below-right': [12, 10, 0] } as const;
        // The car can drive to any city; only unlocked ones can be entered.
        const spot = (i: number) => project([cities[i].lat, cities[i].lon]);
        const car = this.add.graphics().setDepth(1);
        drawCar(car, 0, 0, vehicles[state.vehicle].id, .8);
        car.setPosition(spot(mapCar ?? state.city).x, spot(mapCar ?? state.city).y - 22);
        let driving = false;
        const arrive = (i: number) => {
            mapCar = i;
            const c = cities[i];
            if (!state.unlocked.includes(i)) {
                toast(`${c.name} is locked. Buy the ${vehicles[i].name} in ${cities[i - 1].name} to open it.`);
                return;
            }
            const visit = visitCity(state, i);
            if (visit === null)
                return;
            mapCar = null;
            save();
            this.scene.restart();
            const parts = [visit.rent && `RENT +${money(visit.rent)}`, visit.interest && `INTEREST +${money(visit.interest)}`].filter(Boolean);
            if (parts.length)
                toast(`${parts.join(' · ')} · ${c.name}`);
        };
        const drive = (to: number) => {
            const from = mapCar ?? state.city;
            if (driving || modal)
                return;
            if (from === to)
                return arrive(to);
            // Route leg k joins city k and k + 1, so a trip is a run of consecutive legs.
            let path = legs.slice(Math.min(from, to), Math.max(from, to)).flatMap((pts, n) => n ? pts.slice(1) : pts);
            if (from > to)
                path = path.slice().reverse();
            const lengths = [0];
            for (let n = 1; n < path.length; n++)
                lengths.push(lengths[n - 1] + path[n - 1].distance(path[n]));
            const total = lengths.at(-1)!;
            const progress = { d: 0 };
            driving = true;
            this.tweens.add({
                targets: progress, d: total, duration: Phaser.Math.Clamp(total * 2.4, 600, 3600), ease: 'Sine.easeInOut',
                onUpdate: () => {
                    let n = 1;
                    while (n < path.length - 1 && lengths[n] < progress.d)
                        n++;
                    const a = path[n - 1], b = path[n], t = (progress.d - lengths[n - 1]) / (lengths[n] - lengths[n - 1] || 1);
                    // Drop onto the road after leaving the marker, rise back above it on arrival.
                    const lift = Math.min(progress.d, total - progress.d, 40) / 40;
                    car.setPosition(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t - 22 + 14 * lift);
                    if (Math.abs(b.x - a.x) > .5)
                        car.scaleX = b.x < a.x ? -1 : 1;
                },
                onComplete: () => { driving = false; arrive(to); }
            });
        };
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
            const [dx, dy, ox] = placement[c.label];
            const color = unlocked ? '#f0f4df' : '#a0b2a6';
            const text = this.label(x + dx, y + dy, c.name.toUpperCase(), 14, color).setOrigin(ox, 0).setStroke('#0f2026', 4);
            const status = this.label(x + dx, y + dy + 18, done ? '✓ COMPLETED' : unlocked ? 'ENTER CITY →' : 'LOCKED · ' + vehicles[i].name.toUpperCase(), 9, unlocked ? '#c4ed76' : '#a0b2a6').setOrigin(ox, 0).setStroke('#0f2026', 3);
            let area = Phaser.Geom.Rectangle.Union(text.getBounds(), status.getBounds());
            area = Phaser.Geom.Rectangle.Union(area, new Phaser.Geom.Rectangle(x - 16, y - 16, 32, 32));
            const hit = this.add.zone(area.x, area.y, area.width, area.height).setOrigin(0).setInteractive({ useHandCursor: true });
            hit.on('pointerdown', () => drive(i));
            hit.on('pointerover', () => text.setColor('#c4ed76'));
            hit.on('pointerout', () => text.setColor(color));
        });
        const finished = state.completed.length === cities.length;
        this.rect(890, 300, 165, 258, 0x132b31);
        this.label(911, 318, 'YOUR ROUTE', 10, '#c4ed76');
        this.label(911, 340, `${String(cities.length).padStart(2, '0')} CITIES\n${String(state.completed.length).padStart(2, '0')} COMPLETED\n${money(netWorth(state))} NET`, 13);
        this.label(911, 402, 'YOUR RIDE', 10, '#92aaa0');
        drawCar(this.g, 972, 452, vehicles[state.vehicle].id, 1.3);
        this.label(911, 472, vehicles[state.vehicle].name, 13);
        this.label(911, 500, finished ? 'RUN COMPLETE ✓' : 'NEXT RIDE', 10, '#92aaa0');
        this.label(911, 520, finished ? vehicles.at(-1)!.name : vehicles[Math.min(state.vehicle + 1, vehicles.length - 1)].name, 15);
        document.querySelector('#hint')!.textContent = 'CLICK ANY CITY TO DRIVE THERE · UNLOCKED CITIES OPEN · MENU FOR A NEW RUN';
    }

    // ---------- City street ----------
    ground(x: number) { return inside ? FLOOR_Y : groundAt(this.theme, x); }

    // ---------- New car reveal ----------
    // The car rolls into a spotlit showroom, the camera flashes, then its name and
    // stats appear. E, Space, or a click skips; it also ends on its own.
    reveal(index: number) {
        const v = vehicles[index], c = cities[state.city], previous = vehicles[index - 1];
        const final = index === vehicles.length - 1;
        this.cameras.main.setBounds(0, 0, 1100, 620);
        const g = this.g = this.add.graphics();
        const top = Phaser.Display.Color.ValueToColor(0x0b1418), bottom = Phaser.Display.Color.ValueToColor(c.color).darken(55);
        for (let i = 0; i < 40; i++) {
            const k = Phaser.Display.Color.Interpolate.ColorWithColor(top, bottom, 39, i);
            g.fillStyle(Phaser.Display.Color.GetColor(k.r, k.g, k.b));
            g.fillRect(0, i * 11, 1100, 12);
        }
        this.label(550, 150, final ? 'THE FINAL RIDE' : 'NEW RIDE', 120, '#ffffff').setOrigin(.5).setAlpha(.05);
        g.fillStyle(0x0d171b);
        g.fillRect(0, 440, 1100, 180);
        for (let y = 450; y < 620; y += 18)
            g.fillStyle(0xffffff, .03).fillRect(0, y, 1100, 1);
        g.fillStyle(0x1c2c31);
        g.fillEllipse(550, 470, 620, 80);
        g.lineStyle(3, 0xc4ed76, .5);
        g.strokeEllipse(550, 470, 620, 80);
        const beams = this.add.graphics().setAlpha(0);
        for (const x of [280, 550, 820]) {
            beams.fillStyle(0xfff6d8, .07);
            beams.fillTriangle(x - 20, 0, x + 20, 0, 550 + (x - 550) * .3 + 200, 470);
            beams.fillTriangle(x - 20, 0, x + 20, 0, 550 + (x - 550) * .3 - 200, 470);
            beams.fillStyle(0xfff6d8, .9);
            beams.fillRect(x - 22, 0, 44, 8);
        }
        this.tweens.add({ targets: beams, alpha: 1, duration: 500, delay: 150 });
        // The car and its reflection in the glossy floor.
        // Wheels touch down 10.5 car units below the axle line drawCar is given.
        const scale = 5.6, axle = 470 - 10.5 * scale;
        const car = this.add.graphics(), shine = this.add.graphics().setAlpha(.16);
        drawCar(car, 0, 0, v.id, scale);
        drawCar(shine, 0, 0, v.id, scale);
        car.setPosition(-360, axle);
        shine.setPosition(-360, 470 + 10.5 * scale).setScale(1, -1);
        const lights = this.add.graphics().setAlpha(0);
        lights.fillStyle(0xfff3b0, .35);
        lights.fillCircle(0, 0, 34);
        lights.fillStyle(0xfff3b0, .6);
        lights.fillCircle(0, 0, 14);
        const eyebrow = this.label(550, 70, `${c.name.toUpperCase()} MOTOR CO. · ${final ? 'THE FINAL RIDE' : 'NEW RIDE'}`, 14, '#c4ed76').setOrigin(.5).setAlpha(0);
        const name = this.label(550, 112, v.name, 58, '#f4f1e2').setOrigin(.5).setAlpha(0).setStroke('#0b1418', 6);
        const stats = this.label(550, 176, `CARGO ${previous.cargoCapacity} → ${v.cargoCapacity}   ·   ${money(v.price)}`, 18, '#f4f1e2').setOrigin(.5).setAlpha(0);
        const prompt = this.label(550, 585, 'PRESS E, SPACE, OR CLICK TO CONTINUE', 12, '#93aaa4').setOrigin(.5).setAlpha(0);
        this.tweens.add({
            targets: [car, shine], x: 550, duration: 1500, delay: 300, ease: 'Cubic.easeOut',
            onComplete: () => {
                this.cameras.main.flash(260, 255, 255, 255);
                this.cameras.main.shake(160, .004);
                this.tweens.add({ targets: car, y: axle + 6, duration: 110, yoyo: true, ease: 'Sine.easeOut' });
                lights.setPosition(550 + 21 * scale, axle - 8 * scale);
                this.tweens.add({ targets: lights, alpha: 1, duration: 250, yoyo: true, hold: 500, repeat: 1 });
                this.tweens.add({ targets: eyebrow, alpha: 1, duration: 300 });
                this.tweens.add({ targets: name, alpha: 1, y: 106, duration: 450, delay: 120, ease: 'Back.easeOut' });
                this.tweens.add({ targets: stats, alpha: 1, duration: 400, delay: 350 });
                this.tweens.add({ targets: prompt, alpha: 1, duration: 500, delay: 1200, yoyo: true, repeat: -1, hold: 600 });
                for (let i = 0; i < 14; i++) {
                    const a = i / 14 * Math.PI * 2;
                    const spark = this.add.rectangle(550, axle - 30, 5, 5, i % 2 ? 0xc4ed76 : 0xfff3b0).setAngle(45);
                    this.tweens.add({ targets: spark, x: 550 + Math.cos(a) * 260, y: axle - 30 + Math.sin(a) * 120, alpha: 0, angle: 225, duration: 900, ease: 'Cubic.easeOut' });
                }
            }
        });
        let finished = false;
        const finish = () => {
            if (finished || !showroom)
                return;
            finished = true;
            const then = showroom.then;
            showroom = null;
            this.scene.restart();
            then();
        };
        this.time.delayedCall(6500, finish);
        // Ignore input for a moment so the click that bought the car doesn't skip it.
        this.time.delayedCall(600, () => {
            this.input.keyboard!.on('keydown-E', finish);
            this.input.keyboard!.on('keydown-SPACE', finish);
            this.input.on('pointerdown', finish);
        });
        document.querySelector('#hint')!.textContent = 'E / SPACE / CLICK  CONTINUE';
    }

    // ---------- Inside a house or business you own ----------
    room(kind: Property['kind']) {
        const c = cities[state.city], resident = occupantOf(kind), shop = kind === 'business';
        this.theme = c.theme;
        this.cameras.main.setBounds(0, 0, 1100, 620);
        this.g = this.add.graphics();
        const label: Label = (x, y, text, size, color, glow) => {
            const t = this.label(x, y, text, size, color);
            if (glow)
                t.setShadow(0, 0, glow, 14, true, true);
        };
        // A shop's worker stands behind the counter, which is drawn over them.
        const front = this.add.graphics().setDepth(.5);
        if (shop)
            drawShop(this.g, front, c.theme, label);
        else
            drawRoom(this.g, c.theme, label);
        this.residentX = shop ? WORKER_X : c.theme === 'peaks' ? 800 : 780;
        const standY = shop ? WORKER_Y : FLOOR_Y;
        const art = this.add.graphics().setDepth(.25);
        resident.draw(art, 0, 0);
        art.setPosition(this.residentX, standY);
        // A gentle idle bob so the room feels lived in.
        this.tweens.add({ targets: art, y: standY - 3, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
        const say = this.label(this.residentX, standY - 165, '', 14, '#14221a').setBackgroundColor('#f4f1e2').setPadding(10, 6, 10, 6).setOrigin(.5, 1).setWordWrapWidth(330).setDepth(.75);
        this.resident = { say, line: 0, who: resident };
        this.talk(0);
        const asset = propertyHere(kind);
        const title = this.label(30, 26, asset.name.toUpperCase(), 26, '#f4f1e2');
        const sub = this.label(32, 62, shop ? `${c.name.toUpperCase()} · ${resident.name.toUpperCase()} RUNS IT · RENT +${money(asset.rent)} A VISIT` : `${c.name.toUpperCase()} · ${resident.name.toUpperCase()} LIVES HERE`, 11, '#c4ed76');
        this.add.rectangle(18, 18, Math.max(title.width, sub.width) + 28, 66, 0x14221a, .85).setOrigin(0).setDepth(1);
        title.setDepth(2);
        sub.setDepth(2);
        this.personScale = 1.6;
        this.makePerson(DOOR.x + DOOR.w + 70);
        this.exitLock = false;
        document.querySelector('#hint')!.textContent = `← → / A D  WALK     E  TALK TO ${resident.name.toUpperCase()}     E AT THE DOOR  LEAVE`;
    }
    indoorSpot(x: number): 'door' | 'talk' | null {
        if (x < DOOR.x + DOOR.w + 40)
            return 'door';
        return this.resident && Math.abs(x - this.residentX) < this.resident.who.width * 1.6 / 2 + 70 ? 'talk' : null;
    }
    talk(line?: number) {
        if (!this.resident)
            return;
        const lines = this.resident.who.lines;
        this.resident.line = line ?? (this.resident.line + 1) % lines.length;
        this.resident.say.setText(lines[this.resident.line]);
    }
    // Fade to black: step up beside the resident, hearts float up, the lights go
    // down, a "Later that evening" card, then the room comes back and you are rested.
    spendEvening() {
        const person = this.person!, room = this.resident!, who = room.who;
        this.busy = true;
        this.evening = true;
        this.bubble.setVisible(false);
        room.say.setVisible(false);
        const spot = this.residentX - who.width * 1.6 / 2 - 34;
        person.scaleX = this.personScale;
        this.tweens.add({
            targets: person, x: spot, duration: 700, ease: 'Sine.easeInOut',
            onUpdate: () => { this.walking += 16; const swing = Math.sin(this.walking / 80) * .45; this.legs[0].rotation = swing; this.legs[1].rotation = -swing; },
            onComplete: () => {
                this.legs.forEach(l => l.rotation = 0);
                const between = (spot + this.residentX) / 2;
                for (let i = 0; i < 12; i++) {
                    const heart = this.add.graphics().setDepth(2).setPosition(between + Phaser.Math.Between(-30, 30), FLOOR_Y - 120);
                    heart.fillStyle(i % 3 ? 0xff6fa0 : 0xe03a5a);
                    heart.fillCircle(-5, -3, 6);
                    heart.fillCircle(5, -3, 6);
                    heart.fillTriangle(-10.6, -1, 10.6, -1, 0, 12);
                    heart.setScale(.6).setAlpha(0);
                    this.tweens.add({
                        targets: heart, delay: i * 110, duration: 1500, ease: 'Sine.easeOut',
                        y: FLOOR_Y - 230 - Phaser.Math.Between(0, 90), x: heart.x + Phaser.Math.Between(-60, 60),
                        scale: 1.3, alpha: { from: 1, to: 0 }
                    });
                }
                const shade = this.add.rectangle(0, 0, 1100, 620, 0x05080a).setOrigin(0).setDepth(3).setAlpha(0);
                const card = this.label(550, 300, 'Later that evening…', 34, '#f4f1e2').setOrigin(.5).setDepth(4).setAlpha(0);
                this.tweens.add({ targets: shade, alpha: 1, duration: 1200, delay: 1000 });
                this.tweens.add({ targets: card, alpha: 1, duration: 600, delay: 2200, hold: 1300, yoyo: true });
                this.time.delayedCall(4900, () => {
                    rest(state);
                    save();
                    room.say.setText(who.after ?? who.lines[0]).setVisible(true);
                    this.tweens.add({ targets: shade, alpha: 0, duration: 900, onComplete: () => { shade.destroy(); card.destroy(); } });
                    this.busy = false;
                    toast(`WELL-RESTED · SALES IN ${cities[state.city].name.toUpperCase()} PAY +10% FOR 60s`);
                });
            }
        });
    }
    leaveRoom() {
        const door = layout.find(b => b.id === inside)!;
        inside = null;
        state.x = door.x + door.w / 2;
        save();
        this.scene.restart();
    }
    city() {
        const c = cities[state.city];
        const theme = this.theme = c.theme, dark = night(theme);
        this.cameras.main.setBounds(0, 0, STREET_WIDTH, 620);
        drawSky(this.add.graphics().setScrollFactor(0), theme, c.sky);
        if (!dark) {
            for (let i = 0; i < 5; i++) {
                const cloud = this.add.graphics().setScrollFactor(.15).setPosition(i * 270 + 40, 60 + (i * 53) % 120);
                drawCloud(cloud, .7 + (i % 3) * .25);
                this.clouds.push(cloud);
            }
        }
        drawFar(this.add.graphics().setScrollFactor(FAR_FACTOR), theme);
        drawSkyline(this.add.graphics().setScrollFactor(MID_FACTOR), theme);
        // Street surface, then the elevated train (behind the buildings), then everything else.
        this.g = this.add.graphics();
        const sidewalk = dark ? 0x3c3a4f : 0x6b7772, road = dark ? 0x232130 : 0x37484b;
        for (let x = 0; x < STREET_WIDTH; x += 4) {
            const y = this.ground(x);
            this.rect(x, y, 4, 22, sidewalk);
            this.rect(x, y + 22, 4, 3, dark ? 0x5a5670 : 0x8d9690);
            this.rect(x, y + 25, 4, 620 - y, road);
        }
        for (let x = 0; x < STREET_WIDTH; x += 80)
            this.rect(x, this.ground(x) + 84, 40, 3, dark ? 0x8c86a8 : 0xb2b5a0);
        if (theme === 'lake') {
            for (let x = 50; x < STREET_WIDTH; x += 260)
                this.rect(x, 290, 9, this.ground(x) - 290, 0x435c68);
            this.rect(0, 278, STREET_WIDTH, 12, 0x435c68);
            this.train = this.add.graphics();
            for (let car = 0; car < 4; car++) {
                const x = car * 118;
                this.train.fillStyle(0xa8bdc2);
                this.train.fillRect(x, -38, 112, 38);
                this.train.fillStyle(0x385663);
                for (let wx = x + 10; wx < x + 106; wx += 24)
                    this.train.fillRect(wx, -31, 16, 15);
                this.train.fillStyle(0xc84b3d);
                this.train.fillRect(x, -8, 112, 3);
            }
            this.train.setPosition(-600, 278);
            this.g = this.add.graphics();
        }
        const kind = treeKind(theme);
        if (kind)
            [90, 445, 865, 1155, 1455, 1760].forEach(x => drawTree(this.g, x, this.ground(x), kind));
        for (let x = 60; x < STREET_WIDTH; x += 330)
            this.lamp(x + 15, dark);
        for (const b of layout) {
            if (b.id === 'market')
                this.building(b.x, b.w, 'CORNER MARKET', 'BUY LOW · SELL HIGH', dark ? 0x3b2f5c : 0x385c52);
            else if (b.id === 'news')
                this.newsstand(b.x, b.w);
            else if (b.id === 'bank')
                this.bank(b.x, b.w, c.name);
            else if (b.id === 'dealer') {
                this.building(b.x, b.w, 'MOTOR CO.', 'VEHICLE DEALERSHIP', 0x535e66, true);
                const y = this.ground(b.x + b.w / 2);
                drawCar(this.g, b.x + 92, y - 50, vehicles[Math.min(state.city + 1, vehicles.length - 1)].id, 1.4);
            }
            else
                this.propertyBuilding(properties.find(p => p.city === state.city && p.kind === b.id)!, b.x, b.w);
        }
        const fy = this.ground(FREEWAY_X);
        this.rect(FREEWAY_X, fy - 145, 7, 145, 0x738175);
        this.rect(FREEWAY_X - 70, fy - 145, 165, 55, 0x355c48);
        this.g.lineStyle(2, 0xe6ecda);
        this.g.strokeRect(FREEWAY_X - 66, fy - 141, 157, 47);
        this.label(FREEWAY_X - 55, fy - 132, 'FREEWAY →', 18);
        this.label(FREEWAY_X - 53, fy - 109, 'RETURN TO USA MAP', 9);
        // Your ride, parked at the kerb where you start.
        drawCar(this.g, 150, this.ground(150) + 36, vehicles[state.vehicle].id, 1.3);
        this.spawnTraffic(theme);
        this.label(28, 25, c.name.toUpperCase(), 28, dark ? '#f2e8ff' : '#203d3a').setScrollFactor(0).setStroke(dark ? '#1d1838' : '#e8efe8', 3);
        this.label(29, 67, `${c.state} · ${c.tag}`, 10, dark ? '#c9b8e8' : '#355550').setScrollFactor(0);
        this.makePerson(state.x);
        this.exitLock = false;
        document.querySelector('#hint')!.textContent = '← → / A D  WALK     SHIFT  RUN     E  ENTER     WALK RIGHT TO THE FREEWAY EXIT';
    }
    lamp(x: number, dark: boolean) {
        const y = this.ground(x) + 14;
        if (dark) {
            this.g.fillStyle(0xffe6a0, .12);
            this.g.fillCircle(x + 14, y - 128, 34);
        }
        this.rect(x, y - 130, 4, 130, 0x2b3a3c);
        this.rect(x, y - 132, 20, 4, 0x2b3a3c);
        this.rect(x + 12, y - 129, 10, 5, dark ? 0xffe6a0 : 0xd9dcc8);
    }
    building(x: number, w: number, name: string, sub: string, color: number, showroom = false) {
        const y = this.ground(x + w / 2), dark = night(this.theme);
        this.rect(x, y - 205, w, 205, color);
        this.rect(x, y - 205, 6, 205, 0x000000, .12);
        this.rect(x - 7, y - 209, w + 14, 13, 0x263e3d);
        this.rect(x + 14, y - 175, w - 28, 44, 0x1e3535);
        if (dark) {
            this.g.lineStyle(2, 0xff4fd8, .9);
            this.g.strokeRect(x + 12, y - 177, w - 24, 48);
        }
        this.label(x + 24, y - 164, name, 17, '#d7e3bc');
        this.label(x + 25, y - 139, sub, 8, '#99b5a0');
        const glass = dark ? 0xf2d58a : 0x87aaa0;
        if (showroom) {
            this.rect(x + 18, y - 120, 150, 88, 0x1e3535);
            this.rect(x + 22, y - 116, 142, 80, glass);
            this.rect(x + 22, y - 116, 142, 6, 0xffffff, .25);
        }
        else {
            this.rect(x + 24, y - 109, 74, 69, 0x1e3535);
            this.rect(x + 28, y - 105, 66, 61, glass);
            this.rect(x + 60, y - 105, 2, 61, 0x1e3535);
            this.rect(x + 28, y - 105, 66, 5, 0xffffff, .25);
        }
        this.door(x + w - 72, y);
    }
    door(x: number, y: number) {
        this.rect(x - 4, y - 103, 62, 4, 0x1a2a2a);
        this.rect(x, y - 99, 54, 99, 0x223b38);
        this.rect(x + 6, y - 92, 42, 34, 0x2e4c48);
        this.rect(x + 41, y - 48, 4, 4, 0xdbeaaa);
        this.label(x + 2, y - 28, '[ E ]', 11, '#c4ed76');
    }
    newsstand(x: number, w: number) {
        const y = this.ground(x + w / 2);
        this.rect(x, y - 112, w, 112, 0x2f5f6b);
        this.rect(x - 6, y - 140, w + 12, 10, 0x1f3a40);
        for (let i = 0; i < w + 12; i += 16)
            this.rect(x - 6 + i, y - 130, Math.min(16, w + 12 - i), 18, (i / 16) % 2 ? 0xf2efe2 : 0xc8463a);
        this.label(x + w / 2, y - 162, 'NEWS', 16, '#f2efe2').setOrigin(.5, 0).setStroke('#1f3a40', 4);
        const covers = [0xe3a51b, 0x4f8cc9, 0xd2402e, 0x7dbb68, 0xe8e0c8, 0x9a6ad0];
        for (let r = 0; r < 2; r++)
            for (let i = 0; i < 6; i++)
                this.rect(x + 10 + i * 19, y - 100 + r * 30, 15, 22, covers[(i + r * 2) % covers.length]);
        this.rect(x + 8, y - 40, w - 16, 6, 0x1f3a40);
        this.label(x + w / 2 - 22, y - 28, '[ E ]', 11, '#c4ed76');
    }
    bank(x: number, w: number, cityName: string) {
        const y = this.ground(x + w / 2);
        this.rect(x, y - 190, w, 190, 0xd8d2c0);
        this.g.fillStyle(0xc9c2ae);
        this.g.fillTriangle(x - 12, y - 190, x + w / 2, y - 238, x + w + 12, y - 190);
        this.rect(x - 12, y - 194, w + 24, 10, 0xb9b19b);
        this.label(x + w / 2, y - 180, `${cityName.toUpperCase()} TRUST`, 12, '#5a5240').setOrigin(.5, 0);
        this.label(x + w / 2, y - 222, '$', 18, '#8a7a4a').setOrigin(.5, 0);
        for (let cx = x + 14; cx < x + w - 70; cx += 30) {
            this.rect(cx, y - 160, 14, 150, 0xeee9da);
            this.rect(cx - 3, y - 162, 20, 6, 0xb9b19b);
        }
        this.rect(x - 10, y - 10, w + 20, 10, 0xb9b19b);
        this.door(x + w - 72, y - 10);
    }
    propertyBuilding(asset: Property, x: number, width: number) {
        const owned = state.assets.includes(asset.id);
        const isHouse = asset.kind === 'house';
        this.building(x, width, isHouse ? 'HOUSE' : 'BUSINESS', owned ? 'OWNED BY YOU' : 'FOR SALE', isHouse ? 0x9b7964 : 0x547c78);
        const y = this.ground(x + width / 2);
        if (isHouse) {
            this.g.fillStyle(0x53463f);
            this.g.fillTriangle(x - 10, y - 210, x + width / 2, y - 262, x + width + 10, y - 210);
            this.rect(x + width - 45, y - 252, 15, 40, 0x765f52);
        }
        else {
            for (let dx = 15; dx < width - 15; dx += 20)
                this.rect(x + dx, y - 124, 20, 16, dx % 40 === 15 ? 0xc4ed76 : 0xe6e9c8);
        }
        this.label(x + 20, y - 14, owned ? (isHouse ? 'HOME SWEET HOME' : `RENT +$${asset.rent} / VISIT`) : `${money(asset.price)} TO OWN`, 9, owned ? '#c4ed76' : '#e6e9c8');
    }
    spawnTraffic(theme: Theme) {
        const rand = seeded(state.city * 31 + Date.now() % 1000);
        [{ lane: 70, speed: -120, scale: 1.2 }, { lane: 116, speed: 170, scale: 1.5 }].forEach(({ lane, speed, scale }, i) => {
            const g = this.add.graphics();
            drawCar(g, 0, 0, theme === 'metro' ? 'taxi' : trafficIds[Math.floor(rand() * trafficIds.length)], scale);
            const body = this.add.container(speed > 0 ? -200 - i * 500 : STREET_WIDTH + 200 + i * 300, 0, [g]);
            body.scaleX = Math.sign(speed);
            this.traffic.push({ body, speed, lane });
        });
    }
    makePerson(x: number) {
        const person = this.person = this.add.container(x, this.ground(x)).setScale(this.personScale).setDepth(.9);
        this.legs = [-4, 5].map(hip => {
            const leg = this.add.graphics().setPosition(hip, -29);
            leg.fillStyle(0x1c2a31);
            leg.fillRect(-3.5, 0, 7, 29);
            leg.fillStyle(0x10191e);
            leg.fillRect(-3.5, 25, 9, 4);
            return leg;
        });
        const art = this.torso = this.add.graphics();
        art.fillStyle(0xc4ed76);
        art.fillRect(-11, -53, 23, 27);
        art.fillStyle(0x9fc85a);
        art.fillRect(-11, -30, 23, 4);
        art.fillStyle(0xd5ad87);
        art.fillRect(-7, -69, 15, 16);
        art.fillStyle(0x23373a);
        art.fillRect(-8, -73, 17, 8);
        art.fillRect(5, -70, 4, 6);
        art.fillStyle(0xd5ad87);
        art.fillRect(-15, -50, 5, 22);
        art.fillRect(12, -50, 5, 22);
        person.add([...this.legs, art]);
        this.bubble = this.label(0, 0, ' E ', 12, '#14221a').setBackgroundColor('#c4ed76').setOrigin(.5).setVisible(false).setDepth(.9);
        this.cameras.main.startFollow(person, true, .12, 1);
        this.cameras.main.setFollowOffset(0, this.ground(x) - 310);
    }
    update(time: number, delta: number) {
        const dt = Math.min(delta, 50) / 1000;
        for (const cloud of this.clouds) {
            cloud.x += 8 * dt;
            if (cloud.x > 1450)
                cloud.x = -160;
        }
        for (const car of this.traffic) {
            car.body.x += car.speed * dt;
            if (car.speed > 0 && car.body.x > STREET_WIDTH + 200)
                car.body.x = -200;
            if (car.speed < 0 && car.body.x < -200)
                car.body.x = STREET_WIDTH + 200;
            car.body.y = this.ground(car.body.x) + car.lane;
        }
        if (this.train) {
            this.train.x += 230 * dt;
            if (this.train.x > STREET_WIDTH + 200)
                this.train.x = -1400;
        }
        const person = this.person;
        if (state.screen !== 'city' || !person || modal || this.busy)
            return;
        const left = this.cursors.left.isDown || this.keys.A.isDown, right = this.cursors.right.isDown || this.keys.D.isDown;
        const direction = Number(right) - Number(left);
        const speed = this.keys.SHIFT.isDown ? 480 : 300;
        person.x = Phaser.Math.Clamp(person.x + direction * speed * dt, inside ? 70 : 35, inside ? 1060 : STREET_WIDTH - 30);
        person.y = this.ground(person.x);
        this.cameras.main.setFollowOffset(0, person.y - 310);
        this.walking += delta * (speed / 300);
        if (direction)
            person.scaleX = direction * this.personScale;
        const swing = direction ? Math.sin(this.walking / 80) * .45 : 0;
        this.legs[0].rotation = swing;
        this.legs[1].rotation = -swing;
        this.torso.y = direction ? -Math.abs(Math.sin(this.walking / 80)) * 2 : 0;
        if (inside) {
            const at = this.indoorSpot(person.x);
            this.bubble.setVisible(!!at).setPosition(person.x, person.y - 92 * this.personScale);
            document.querySelector('#hint')!.textContent = at === 'door' ? 'E  BACK TO THE STREET' : at === 'talk' ? `E  ${inside === 'house' && !this.evening ? 'SPEND THE EVENING WITH' : 'TALK TO'} ${this.resident!.who.name.toUpperCase()}` : '← → / A D  WALK     E AT THE DOOR  LEAVE';
            return;
        }
        state.x = person.x;
        if (direction && Math.floor(time / 500) !== Math.floor((time - delta) / 500))
            save();
        const spot = spotAt(person.x);
        this.bubble.setVisible(!!spot).setPosition(person.x, person.y - 92);
        const kind = spot?.id === 'house' || spot?.id === 'business' ? spot.id : null;
        const hint = kind && owns(kind) ? `E  GO INSIDE · SAY HI TO ${occupantOf(kind).name.toUpperCase()}` : spot?.hint;
        document.querySelector('#hint')!.textContent = hint ?? '← → / A D  WALK     SHIFT  RUN     E  ENTER     FREEWAY EXIT →';
        if (person.x > EXIT_X && !this.exitLock) {
            this.exitLock = true;
            state.screen = 'map';
            save();
            this.scene.restart();
        }
    }
}

// ---------- Panels ----------
function openShop() { modal = 'shop'; message = ''; renderShop(); }
// Build the shop once; the 1s timer only patches text and disabled flags so
// buttons are never replaced mid-click.
function renderShop() {
    panel(`<div class="eyebrow">${cities[state.city].name.toUpperCase()} / CORNER MARKET</div><h2>Make your next move.</h2><p><span id="market-phase"></span><br>Buy low, wait for demand, sell high. Prices also vary by city — check the newsstand. <b>Shift + click</b> trades the maximum.</p><table class="market"><thead><tr><th>DRUG</th><th>PRICE</th><th>OWNED</th><th>TRADE 1 UNIT</th></tr></thead><tbody>${drugs.map(d => `<tr data-row="${d}"><td>${d}</td><td class="price"></td><td class="owned"></td><td><button data-drug="${d}" data-buy="true">BUY</button><button class="secondary" data-drug="${d}" data-buy="false">SELL</button></td></tr>`).join('')}</tbody></table><div class="status"></div><div class="actions"><button class="secondary" id="leave">BACK TO STREET →</button></div>`);
    document.querySelectorAll<HTMLButtonElement>('[data-drug]').forEach(b => b.addEventListener('click', (event) => {
        const d = b.dataset.drug as typeof drugs[number];
        const buy = b.dataset.buy === 'true';
        // One timestamp for the whole trade so the quoted price is the price charged.
        const now = Date.now();
        const unitPrice = price(state, d, now);
        const quantity = event.shiftKey ? (buy ? Math.min(Math.floor(state.cash / unitPrice), capacity(state) - cargo(state)) : state.inventory[d]) : 1;
        const cost = buy ? unitPrice * quantity : Math.round(unitPrice * quantity * saleBonus(state, now));
        if (trade(state, d, buy, quantity, now)) {
            message = `${buy ? 'Bought' : 'Sold'} ${quantity} ${d} for ${money(cost)}${!buy && saleBonus(state, now) > 1 ? ' (well-rested +10%)' : ''}.`;
            save();
        }
        else
            message = 'Trade unavailable. Check cash and cargo.';
        updateShop();
    }));
    on('#leave', close);
    updateShop();
}
function updateShop() {
    const now = Date.now();
    const seconds = 10 - Math.floor((now - state.marketEpoch) / 1000) % 10;
    const high = marketHigh(state, now);
    const full = cargo(state) >= capacity(state);
    const phase = document.querySelector('#market-phase')!;
    const rested = saleBonus(state, now) > 1 ? ` WELL-RESTED: sales pay +10% for ${Math.ceil((state.rested!.until - now) / 1000)}s.` : '';
    phase.textContent = `Market ${high ? 'HIGH · a good time to sell' : 'LOW · a good time to buy'} · changes in ${seconds}s.${rested}`;
    phase.className = high ? 'phase-high' : 'phase-low';
    for (const d of drugs) {
        const row = document.querySelector(`[data-row="${d}"]`)!;
        const unitPrice = price(state, d, now);
        row.querySelector('.price')!.textContent = money(unitPrice);
        row.querySelector('.owned')!.textContent = String(state.inventory[d]);
        row.querySelector<HTMLButtonElement>('[data-buy="true"]')!.disabled = state.cash < unitPrice || full;
        row.querySelector<HTMLButtonElement>('[data-buy="false"]')!.disabled = !state.inventory[d];
    }
    document.querySelector('#overlay .status')!.textContent = message || `${money(state.cash)} CASH · ${cargo(state)} / ${capacity(state)} CARGO`;
}
// Market intel: base (LOW) prices in every open city plus the next stop.
function openNews() {
    modal = 'news';
    const open = cities.map((_, i) => i).filter(i => state.unlocked.includes(i));
    const next = Math.max(...state.unlocked) + 1;
    const rows = next < cities.length ? [...open, next] : open;
    const best = drugs.map((_, d) => {
        const prices = open.map(i => state.markets[i][d]);
        return { min: Math.min(...prices), max: Math.max(...prices) };
    });
    let tip = 'Only one city is open. Time the market: buy on LOW, sell on HIGH for 2.4× the price.';
    if (open.length > 1) {
        const pick = drugs.map((d, di) => {
            const buyAt = open.reduce((a, b) => state.markets[b][di] < state.markets[a][di] ? b : a);
            const sellAt = open.reduce((a, b) => state.markets[b][di] > state.markets[a][di] ? b : a);
            return { d, buyAt, sellAt, gain: state.markets[sellAt][di] / state.markets[buyAt][di] - 1 };
        }).sort((a, b) => b.gain - a.gain)[0];
        tip = `Best haul: buy ${pick.d} in ${cities[pick.buyAt].name}, sell in ${cities[pick.sellAt].name} for +${Math.round(pick.gain * 100)}% — more if you sell on HIGH.`;
    }
    panel(`<div class="eyebrow">${cities[state.city].name.toUpperCase()} / NEWSSTAND</div><h2>The Coast to Coast Ticker</h2><p>Street prices on a LOW market. Green is the cheapest open city, amber the richest buyer.</p>
        <table class="market ticker"><thead><tr><th>CITY</th>${drugs.map(d => `<th>${d.toUpperCase()}</th>`).join('')}</tr></thead><tbody>${rows.map(i => `<tr class="${i === state.city ? 'here' : ''} ${state.unlocked.includes(i) ? '' : 'locked'}"><td>${cities[i].name}${i === state.city ? ' ◂' : ''}${state.unlocked.includes(i) ? '' : ' · LOCKED'}</td>${drugs.map((_, d) => {
        const p = state.markets[i][d], o = state.unlocked.includes(i);
        return `<td class="${o && open.length > 1 && p === best[d].min ? 'best-buy' : o && open.length > 1 && p === best[d].max ? 'best-sell' : ''}">${money(p)}</td>`;
    }).join('')}</tr>`).join('')}</tbody></table>
        <div class="status">${tip}</div><div class="actions"><button class="secondary" id="leave">BACK TO STREET →</button></div>`);
    on('#leave', close);
}
function openBank(note = '') {
    modal = 'bank';
    const interest = interestFor(state);
    const branch = `${cities[state.city].name.toUpperCase()} TRUST`;
    panel(`<div class="eyebrow">${cities[state.city].name.toUpperCase()} / ${branch}</div><h2>Let your money work.</h2>
        <div class="vehicle"><strong>${money(state.bank)}</strong><p>In the vault · your next city visit pays <b>${money(interest)}</b> interest (${bankRate * 100}% per visit, up to ${money(bankInterestCap)}).</p></div>
        <p>Banked money grows each time you arrive in a city, but you can't trade or buy with it until you withdraw. Every branch shares one account.</p>
        <div class="actions"><button data-bank="deposit" data-amount="100" ${state.cash < 100 ? 'disabled' : ''}>DEPOSIT $100</button><button data-bank="deposit" data-amount="all" ${state.cash < 1 ? 'disabled' : ''}>DEPOSIT ALL</button><button class="secondary" data-bank="withdraw" data-amount="100" ${state.bank < 100 ? 'disabled' : ''}>WITHDRAW $100</button><button class="secondary" data-bank="withdraw" data-amount="all" ${state.bank < 1 ? 'disabled' : ''}>WITHDRAW ALL</button></div>
        <div class="status">${note || `${money(state.cash)} CASH ON HAND`}</div><div class="actions"><button class="secondary" id="leave">BACK TO STREET →</button></div>`);
    document.querySelectorAll<HTMLButtonElement>('[data-bank]').forEach(b => b.addEventListener('click', () => {
        const into = b.dataset.bank === 'deposit';
        const amount = b.dataset.amount === 'all' ? Math.floor(into ? state.cash : state.bank) : 100;
        if ((into ? deposit : withdraw)(state, amount)) {
            save();
            openBank(`${into ? 'Deposited' : 'Withdrew'} ${money(amount)}.`);
        }
    }));
    on('#leave', close);
}
function elapsed(ms: number) {
    const s = Math.max(0, Math.round(ms / 1000));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
function openDealer() {
    modal = 'dealer';
    const v = vehicles[state.city + 1], done = state.completed.includes(state.city);
    const need = v.price + workingCash(state);
    const last = state.city === cities.length - 1;
    panel(`<div class="eyebrow">${cities[state.city].name.toUpperCase()} / MOTOR CO.</div><h2>A better ride. A bigger run.</h2><p>Keep ${money(workingCash(state))} in working cash after purchase for your next trade.</p><div class="vehicle"><strong>${v.name}</strong><p>${v.cargoCapacity} cargo units (+${Math.max(0, v.cargoCapacity - capacity(state))}) · ${money(v.price)}</p></div><p>${done ? 'You already own this ride. Keep trading or head to the freeway.' : last ? `Buy the ${v.name} to complete the coast to coast run.` : `Buy this ride to complete ${cities[state.city].name} and unlock ${cities[state.city + 1].name}.`}</p><div class="status">${done ? 'CITY COMPLETED ✓' : state.cash < need ? `${money(need - state.cash)} more needed. Trade low → high${state.bank ? ', or withdraw from the bank' : ''}.` : `${money(state.cash)} AVAILABLE`}</div><div class="actions"><button id="purchase" ${done || state.cash < need ? 'disabled' : ''}>BUY ${v.name.toUpperCase()}</button><button class="secondary" id="leave">BACK TO STREET</button></div>`);
    on('#leave', close);
    on('#purchase', () => {
        if (!purchase(state))
            return;
        save();
        close();
        showroom = { vehicle: state.vehicle, then: () => { modal = 'dealer'; keys(); } };
        game.scene.start('world');
    });
    // The keys-in-hand panel, shown once the showroom reveal ends.
    function keys() {
        if (last)
            panel(`<div class="eyebrow">RUN COMPLETE ✓</div><h1>Coast to coast.<br>Conquered.</h1><p>${v.name} purchased. You crossed all ${cities.length} cities.</p><div class="vehicle"><strong>${elapsed((state.finishedAt ?? Date.now()) - state.startedAt)}</strong><p>Run time · net worth ${money(netWorth(state))}</p></div><p>Keep trading, collect rent, or start a new run from the menu and beat your time.</p><button id="done">BACK TO STREET →</button>`);
        else
            panel(`<div class="eyebrow">CITY COMPLETE ✓</div><h1>Keys in hand.</h1><p>${v.name} purchased. Cargo upgraded to ${v.cargoCapacity} units.<br>${cities[state.city + 1].name} is now unlocked.<br>Walk right to the freeway to return to the map.</p><button id="done">BACK TO STREET →</button>`);
        on('#done', close);
    }
}
function openProperty(kind: Property['kind']) {
    modal = 'property';
    const asset = properties.find(p => p.city === state.city && p.kind === kind)!;
    const owned = state.assets.includes(asset.id);
    const reserve = workingCash(state);
    const canBuy = state.cash >= asset.price + reserve;
    panel(`<div class="eyebrow">${cities[state.city].name.toUpperCase()} / ${kind.toUpperCase()}</div>
        <h2>${asset.name}</h2>
        <div class="vehicle"><strong>${owned ? 'Owned by you' : money(asset.price)}</strong>
        <p>${kind === 'business' ? `Pays $${asset.rent} rent each time you enter ${cities[state.city].name} from the USA map. ${occupantOf('business').name} runs it for you.` : `Your own home in ${cities[state.city].name}. ${occupantOf('house').name} lives here and will be glad to see you.`}</p></div>
        <p>${kind === 'business' ? 'Rent arrives automatically on your next city visit. Your first payment comes after you leave and return.' : 'House ownership is saved and counts toward your net worth.'}</p>
        <div class="status">${owned ? 'OWNERSHIP SAVED ✓' : canBuy ? `${money(state.cash)} AVAILABLE · KEEP ${money(reserve)} WORKING CASH` : `${money(asset.price + reserve - state.cash)} MORE NEEDED · KEEP ${money(reserve)} WORKING CASH`}</div>
        <div class="actions">${owned ? '<button id="go-inside">GO INSIDE →</button>' : `<button id="buy-property" ${owned || !canBuy ? 'disabled' : ''}>${owned ? 'ALREADY OWNED' : `BUY ${kind.toUpperCase()}`}</button>`}<button class="secondary" id="leave">BACK TO STREET</button></div>`);
    on('#leave', close);
    on('#go-inside', () => enterRoom(kind));
    on('#buy-property', () => {
        if (!purchaseProperty(state, asset.id))
            return;
        save();
        game.scene.start('world');
        toast(`${kind === 'house' ? 'HOME' : 'BUSINESS'} PURCHASED · ${asset.name}`);
        openProperty(kind);
    });
}
const game = new Phaser.Game({ type: Phaser.AUTO, parent: 'game', width: 1100, height: 620, backgroundColor: '#19343e', scene: [World], scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH }, input: { keyboard: true } });
document.querySelector('#menu')!.addEventListener('click', menu);
document.querySelector('.brand')!.addEventListener('click', e => { e.preventDefault(); menu(); });
setInterval(() => {
    if (modal === 'shop')
        updateShop();
}, 1000);
window.addEventListener('pagehide', save);
save();
menu();
