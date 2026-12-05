import { cities, drugs, vehicles, properties, bankRate, bankInterestCap, type Drug } from './data.ts';
export interface State {
    version: 3;
    city: number;
    cash: number;
    bank: number;
    inventory: Record<Drug, number>;
    vehicle: number;
    completed: number[];
    unlocked: number[];
    assets: string[];
    markets: number[][];
    marketEpoch: number;
    screen: 'map' | 'city';
    x: number;
    startedAt: number;
    finishedAt: number | null;
    // Set by an evening at home: sales in that city pay a bonus until `until`.
    rested?: { city: number; until: number };
}
export interface Visit { rent: number; interest: number; }
// Base prices rise along the route, so carrying cargo east pays as well as timing the market.
const priceGrowth = 0.28;
function market(city: number): number[] {
    return [50, 110, 180].map(p => Math.round(p * (1 + city * priceGrowth) * (.9 + Math.random() * .2)));
}
export function fixedMarkets(): number[][] {
    return cities.map((_, city) => [50, 110, 180].map(p => Math.round(p * (1 + city * priceGrowth))));
}
export function fresh(now = Date.now()): State {
    return {
        version: 3, city: 0, cash: 1500, bank: 0, inventory: { Marijuana: 0, Cocaine: 0, Heroin: 0 }, vehicle: 0,
        completed: [], unlocked: [0], assets: ['starter'], markets: cities.map((_, i) => market(i)), marketEpoch: now,
        screen: 'map', x: 110, startedAt: now, finishedAt: null
    };
}
export function cargo(s: State) { return drugs.reduce((n, d) => n + s.inventory[d], 0); }
export function capacity(s: State) { return vehicles[s.vehicle].cargoCapacity; }
export function marketHigh(s: State, now = Date.now()) { return Math.floor((now - s.marketEpoch) / 10000) % 2 === 1; }
export function price(s: State, d: Drug, now = Date.now(), city = s.city) {
    return Math.round(s.markets[city][drugs.indexOf(d)] * (marketHigh(s, now) ? 2.4 : 1));
}
// Keep enough cash to buy at least one low-market unit in the next city.
export function workingCash(s: State) {
    const destination = Math.min(s.city + 1, cities.length - 1);
    return Math.max(100, Math.min(...s.markets[destination]));
}
// An evening at home leaves you well rested: sales in that city pay 10% more for a minute.
export const restBonus = 1.1;
export const restMs = 60_000;
export function rest(s: State, now = Date.now()) { s.rested = { city: s.city, until: now + restMs }; }
export function saleBonus(s: State, now = Date.now()) {
    return s.rested && s.rested.city === s.city && now < s.rested.until ? restBonus : 1;
}
export function trade(s: State, d: Drug, buy: boolean, quantity = 1, now = Date.now()) {
    if (!Number.isInteger(quantity) || quantity < 1)
        return false;
    const cost = price(s, d, now) * quantity;
    if (buy) {
        if (s.cash < cost || cargo(s) + quantity > capacity(s))
            return false;
        s.cash -= cost;
        s.inventory[d] += quantity;
    }
    else {
        if (s.inventory[d] < quantity)
            return false;
        s.cash += Math.round(cost * saleBonus(s, now));
        s.inventory[d] -= quantity;
    }
    return true;
}
export function purchase(s: State, now = Date.now()) {
    const next = s.city + 1;
    const v = vehicles[next];
    if (!v || s.vehicle !== s.city || s.cash < v.price + workingCash(s))
        return false;
    s.cash -= v.price;
    s.vehicle = next;
    s.completed.push(s.city);
    s.assets.push(v.id);
    if (next < cities.length && !s.unlocked.includes(next))
        s.unlocked.push(next);
    if (s.completed.length === cities.length && s.finishedAt === null)
        s.finishedAt = now;
    return true;
}
export function purchaseProperty(s: State, id: string) {
    const asset = properties.find(p => p.id === id);
    if (!asset || s.screen !== 'city' || asset.city !== s.city || s.assets.includes(id)
        || s.cash < asset.price + workingCash(s))
        return false;
    s.cash -= asset.price;
    s.assets.push(id);
    return true;
}
export function deposit(s: State, amount: number) {
    if (!Number.isInteger(amount) || amount < 1 || amount > s.cash)
        return false;
    s.cash -= amount;
    s.bank += amount;
    return true;
}
export function withdraw(s: State, amount: number) {
    if (!Number.isInteger(amount) || amount < 1 || amount > s.bank)
        return false;
    s.bank -= amount;
    s.cash += amount;
    return true;
}
export function interestFor(s: State) { return Math.min(bankInterestCap, Math.floor(s.bank * bankRate)); }
// A visit is a map → city transition. Reloading or opening a shop is not a visit.
export function visitCity(s: State, city: number): Visit | null {
    if (s.screen !== 'map' || !Number.isInteger(city) || !s.unlocked.includes(city)
        || city < 0 || city >= cities.length)
        return null;
    const rent = properties.filter(p => p.city === city && p.kind === 'business' && s.assets.includes(p.id))
        .reduce((sum, p) => sum + p.rent, 0);
    const interest = interestFor(s);
    s.city = city;
    s.screen = 'city';
    s.x = 110;
    s.cash += rent;
    s.bank += interest;
    return { rent, interest };
}
export function netWorth(s: State) {
    const owned = properties.filter(p => s.assets.includes(p.id)).reduce((n, p) => n + p.price, 0);
    return s.cash + s.bank + owned + vehicles[s.vehicle].price;
}
export function valid(s: unknown): s is State {
    if (!s || typeof s !== 'object')
        return false;
    const a = s as State;
    const cityIndex = (c: number) => Number.isInteger(c) && c >= 0 && c < cities.length;
    return a.version === 3 && cityIndex(a.city) && Number.isInteger(a.vehicle) && a.vehicle >= 0 && a.vehicle < vehicles.length
        && Number.isFinite(a.cash) && a.cash >= 0 && Number.isFinite(a.bank) && a.bank >= 0
        && drugs.every(d => Number.isInteger(a.inventory?.[d]) && a.inventory[d] >= 0)
        && Array.isArray(a.unlocked) && a.unlocked.includes(a.city) && a.unlocked.every(cityIndex)
        && Array.isArray(a.completed) && a.completed.every(cityIndex) && Array.isArray(a.assets) && a.assets.every(id => typeof id === 'string') && new Set(a.assets).size === a.assets.length
        && Array.isArray(a.markets) && a.markets.length === cities.length
        && a.markets.every(m => Array.isArray(m) && m.length === drugs.length && m.every(p => Number.isFinite(p) && p > 0))
        && Number.isFinite(a.marketEpoch) && Number.isFinite(a.x) && (a.screen === 'map' || a.screen === 'city')
        && Number.isFinite(a.startedAt) && (a.finishedAt === null || Number.isFinite(a.finishedAt))
        && (a.rested === undefined || (cityIndex(a.rested?.city) && Number.isFinite(a.rested?.until)))
        && cargo(a) <= vehicles[a.vehicle].cargoCapacity;
}
// Older saves used shorter routes. For each save version: where its cities sit on
// today's route, and its vehicle ids in order.
// v1: six cities (or three, before that) and index-based property ids.
// v2: nine cities; Dallas and Miami were inserted after Chicago in v3.
const legacy: Record<number, { cities: number[]; vehicles: string[] }> = {
    1: { cities: [0, 1, 2, 4, 6, 10], vehicles: ['starter', 'subaru', 'tesla', 'bmw', 'jeep', 'cadillac', 'porsche'] },
    2: {
        cities: [0, 1, 2, 3, 4, 5, 6, 9, 10],
        vehicles: ['starter', 'subaru', 'tesla', 'bmw', 'mustang', 'jeep', 'pickup', 'cadillac', 'rangerover', 'porsche']
    }
};
function upgrade(o: Record<string, any>, now: number): unknown {
    const from = legacy[o.version];
    if (!from || !Array.isArray(o.markets) || !Number.isInteger(o.vehicle) || !Number.isInteger(o.city) || !Array.isArray(o.assets))
        return null;
    const sizes = o.version === 1 ? [3, 6] : [from.cities.length];
    const vehicle = vehicles.findIndex(v => v.id === from.vehicles[o.vehicle]);
    const mapped = from.cities[o.city];
    if (!sizes.includes(o.markets.length) || vehicle < 0 || mapped === undefined)
        return null;
    const markets = cities.map((_, i) => market(i));
    o.markets.forEach((m: number[], i: number) => { markets[from.cities[i]] = m; });
    // Any stop the owned ride has passed counts as completed. A player standing past
    // the new stops goes back to the map at the furthest open city.
    const completed = Array.from({ length: vehicle }, (_, i) => i);
    const unlocked = Array.from({ length: Math.min(vehicle + 1, cities.length) }, (_, i) => i);
    const city = Math.min(mapped, unlocked.length - 1);
    const assets = o.assets.map((id: string) => {
        const match = /^(house|business)-(\d)$/.exec(id);
        return match ? `${match[1]}-${cities[from.cities[Number(match[2])]]?.id}` : id;
    });
    const v1 = o.version === 1;
    return {
        ...o, version: 3, city, screen: city === mapped ? o.screen : 'map', vehicle, completed, unlocked, assets, markets,
        bank: v1 ? 0 : o.bank, startedAt: v1 ? now : o.startedAt,
        finishedAt: completed.length === cities.length ? (o.finishedAt ?? now) : null
    };
}
export function restore(value: unknown, now = Date.now()): State | null {
    if (!value || typeof value !== 'object')
        return null;
    let s: unknown = structuredClone(value);
    if ((s as State).version !== 3)
        s = upgrade(s as Record<string, any>, now);
    if (!valid(s))
        return null;
    for (const city of s.completed) {
        if (city + 1 < cities.length && !s.unlocked.includes(city + 1))
            s.unlocked.push(city + 1);
    }
    return s;
}
