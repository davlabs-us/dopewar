import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
    fresh, trade, cargo, purchase, valid, price, restore, workingCash, purchaseProperty, visitCity,
    deposit, withdraw, interestFor, netWorth, fixedMarkets, rest, saleBonus, restMs
} from './economy.ts';
import { vehicles, cities, properties, bankInterestCap } from './data.ts';

const LOW = 0, HIGH = 10000;

// Greedy player: fill the car on LOW, sell on HIGH, buy the next ride as soon as possible.
// Returns an estimated play time in seconds (20s per market cycle, 12s per purchase/walk).
function speedrun(s) {
    let elapsed = 0;
    s.markets = fixedMarkets();
    for (let city = 0; city < cities.length; city++) {
        s.city = city;
        s.screen = 'city';
        while (s.cash < vehicles[city + 1].price + workingCash(s)) {
            const drug = s.cash >= price(s, 'Heroin', s.marketEpoch) ? 'Heroin' : 'Marijuana';
            const q = Math.min(vehicles[s.vehicle].cargoCapacity, Math.floor(s.cash / price(s, drug, s.marketEpoch)));
            assert.ok(q > 0, `stuck in ${cities[city].name}`);
            assert.ok(trade(s, drug, true, q, s.marketEpoch + LOW));
            assert.ok(trade(s, drug, false, q, s.marketEpoch + HIGH));
            elapsed += 20;
        }
        assert.ok(purchase(s));
        elapsed += 12;
    }
    return elapsed;
}

// A version 2 (nine-city) save, as the previous release wrote it.
function v2Save(overrides = {}) {
    return {
        version: 2, city: 0, cash: 1500, bank: 0, inventory: { Marijuana: 0, Cocaine: 0, Heroin: 0 }, vehicle: 0,
        completed: [], unlocked: [0], assets: ['starter'],
        markets: Array.from({ length: 9 }, (_, i) => [50 + i, 110 + i, 180 + i]),
        marketEpoch: 0, screen: 'city', x: 300, startedAt: 10, finishedAt: null, ...overrides
    };
}

// A version 1 (six-city) save, as the previous release wrote it.
function v1Save(overrides = {}) {
    return {
        version: 1, city: 0, cash: 1500, inventory: { Marijuana: 0, Cocaine: 0, Heroin: 0 }, vehicle: 0,
        completed: [], unlocked: [0], assets: ['starter'],
        markets: [[50, 110, 180], [68, 149, 243], [85, 187, 306], [103, 226, 369], [120, 264, 432], [138, 303, 495]],
        marketEpoch: 0, screen: 'map', x: 110, ...overrides
    };
}

test('new run, cargo limits, and profitable market cycle', () => {
    const s = fresh(), low = s.marketEpoch, high = low + HIGH;
    assert.deepEqual(s.unlocked, [0]);
    assert.equal(s.vehicle, 0);
    assert.equal(trade(s, 'Marijuana', true, 17, low), false);
    assert.equal(trade(s, 'Heroin', false, 1, low), false);
    assert.equal(trade(s, 'Marijuana', true, 5, low), true);
    assert.equal(cargo(s), 5);
    const cash = s.cash;
    assert.equal(trade(s, 'Marijuana', false, 5, high), true);
    assert.equal(s.cash, cash + 5 * price(s, 'Marijuana', high));
    assert.equal(cargo(s), 0);
    assert.equal(trade(s, 'Marijuana', true, -1, low), false);
});

test('every upgrade in order, save roundtrip, no repeat purchases, run finish time', () => {
    const s = fresh(1000);
    s.cash = 100000;
    for (let city = 0; city < cities.length; city++) {
        s.city = city;
        const before = s.cash;
        assert.equal(purchase(s, 5000), true);
        assert.equal(s.cash, before - vehicles[city + 1].price);
        assert.equal(s.vehicle, city + 1);
        assert.equal(purchase(s), false);
        if (city < cities.length - 1) {
            assert.ok(s.unlocked.includes(city + 1));
            assert.equal(s.finishedAt, null);
        }
        assert.equal(valid(JSON.parse(JSON.stringify(s))), true);
    }
    assert.deepEqual(s.completed, cities.map((_, i) => i));
    assert.equal(s.assets.length, vehicles.length);
    assert.equal(s.finishedAt, 5000);
});

test('each city has a vehicle to buy and the route ends on the last one', () => {
    assert.equal(vehicles.length, cities.length + 1);
    vehicles.slice(1).forEach((v, i) => {
        assert.equal(v.city, i);
        assert.ok(v.price > vehicles[i].price, `${v.name} costs more than the last ride`);
        assert.ok(v.cargoCapacity > vehicles[i].cargoCapacity, `${v.name} carries more than the last ride`);
    });
});

test('full route is reachable and lands in the 8-10 minute target', () => {
    const elapsed = speedrun(fresh());
    assert.ok(elapsed >= 420 && elapsed <= 620, `estimated ${elapsed}s`);
});

test('invalid saves are rejected', () => {
    assert.equal(valid(null), false);
    const s = fresh();
    s.cash = -1;
    assert.equal(valid(s), false);
    s.cash = 100;
    s.vehicle = 50;
    assert.equal(valid(s), false);
    s.vehicle = 0;
    s.bank = -5;
    assert.equal(valid(s), false);
});

test('working cash funds the next city even at the minimum purchase balance', () => {
    const s = fresh();
    s.city = 5; s.vehicle = 5; s.unlocked = [0, 1, 2, 3, 4, 5]; s.completed = [0, 1, 2, 3, 4];
    s.markets[6] = [135, 300, 500];
    s.cash = vehicles[6].price + 134;
    assert.equal(purchase(s), false);
    s.cash++;
    assert.equal(purchase(s), true);
    assert.equal(s.cash, 135);
    s.city = 6;
    assert.equal(trade(s, 'Marijuana', true, 1, s.marketEpoch), true);
});

test('each city has a purchasable house and rent-paying business', () => {
    for (let city = 0; city < cities.length; city++) {
        const assets = properties.filter(p => p.city === city);
        assert.equal(assets.length, 2);
        assert.equal(assets.filter(p => p.kind === 'house').length, 1);
        assert.equal(assets.filter(p => p.kind === 'business' && p.rent > 0).length, 1);
        const s = fresh();
        s.city = city; s.screen = 'city'; s.unlocked = [city]; s.cash = 50000;
        const before = s.cash;
        for (const a of assets) {
            assert.equal(purchaseProperty(s, a.id), true);
            assert.equal(purchaseProperty(s, a.id), false);
        }
        assert.equal(s.cash, before - assets.reduce((n, a) => n + a.price, 0));
        assert.equal(s.vehicle, 0);
        assert.deepEqual(s.completed, []);
        const saved = restore(JSON.parse(JSON.stringify(s)));
        assert.ok(saved);
        assert.deepEqual(saved.assets, s.assets);
    }
});

test('property purchases reject wrong city, insufficient cash, and invalid IDs', () => {
    const s = fresh();
    s.screen = 'city'; s.cash = 50000;
    assert.equal(purchaseProperty(s, 'house-san-francisco'), false);
    assert.equal(purchaseProperty(s, 'missing'), false);
    s.cash = properties.find(p => p.id === 'house-portland').price + workingCash(s) - 1;
    const cash = s.cash;
    assert.equal(purchaseProperty(s, 'house-portland'), false);
    assert.equal(s.cash, cash);
    s.cash = 50000; s.screen = 'map';
    assert.equal(purchaseProperty(s, 'house-portland'), false);
});

test('rent pays once per map entry, stays local, and does not pay on reload', () => {
    const s = fresh();
    s.screen = 'city'; s.cash = 10000;
    assert.ok(purchaseProperty(s, 'business-portland'));
    assert.ok(purchaseProperty(s, 'house-portland'));
    const business = properties.find(p => p.id === 'business-portland');
    const cash = s.cash;
    assert.equal(visitCity(s, 0), null);
    assert.equal(s.cash, cash);
    s.screen = 'map';
    assert.deepEqual(visitCity(s, 0), { rent: business.rent, interest: 0 });
    assert.equal(s.cash, cash + business.rent);
    assert.equal(visitCity(s, 0), null);
    const restored = restore(JSON.parse(JSON.stringify(s)));
    assert.ok(restored);
    assert.equal(visitCity(restored, 0), null);
    restored.screen = 'map';
    restored.unlocked.push(1);
    assert.equal(visitCity(restored, 1).rent, 0);
    restored.screen = 'map';
    assert.equal(visitCity(restored, 0).rent, business.rent);
    assert.equal(restored.cash, cash + business.rent * 2);
});

test('locked cities cannot be visited', () => {
    const s = fresh();
    const cash = s.cash;
    assert.equal(visitCity(s, 1), null);
    assert.equal(s.screen, 'map');
    assert.equal(s.cash, cash);
});

test('bank deposits, withdrawals, and capped interest per visit', () => {
    const s = fresh();
    assert.equal(deposit(s, 0), false);
    assert.equal(deposit(s, 2000), false);
    assert.equal(deposit(s, 1.5), false);
    assert.equal(deposit(s, 1000), true);
    assert.equal(s.cash, 500);
    assert.equal(s.bank, 1000);
    assert.equal(interestFor(s), 20);
    assert.deepEqual(visitCity(s, 0), { rent: 0, interest: 20 });
    assert.equal(s.bank, 1020);
    assert.equal(withdraw(s, 2000), false);
    assert.equal(withdraw(s, 1020), true);
    assert.equal(s.bank, 0);
    assert.equal(s.cash, 1520);
    s.bank = 1_000_000;
    assert.equal(interestFor(s), bankInterestCap);
});

test('net worth counts cash, bank, owned property, and the current ride', () => {
    const s = fresh();
    s.screen = 'city'; s.cash = 5000; s.bank = 300;
    assert.ok(purchaseProperty(s, 'house-portland'));
    assert.equal(netWorth(s), s.cash + 300 + 900);
});

test('six-city version 1 save migrates onto the current route', () => {
    const old = v1Save({
        cash: 900, city: 3, vehicle: 4, completed: [0, 1, 2, 3], unlocked: [0, 1, 2, 3, 4],
        assets: ['starter', 'subaru', 'tesla', 'bmw', 'jeep', 'house-3', 'business-1'], inventory: { Marijuana: 0, Cocaine: 0, Heroin: 4 },
        screen: 'city', x: 840
    });
    const s = restore(old, 777);
    assert.ok(s);
    assert.equal(s.version, 3);
    assert.equal(cities[s.city].name, 'Salt Lake City');
    assert.equal(vehicles[s.vehicle].id, 'jeep');
    assert.equal(s.cash, 900);
    assert.equal(s.bank, 0);
    assert.equal(s.inventory.Heroin, 4);
    assert.equal(s.x, 840);
    assert.deepEqual(s.markets[4], old.markets[3]);
    assert.equal(s.markets.length, cities.length);
    assert.deepEqual(s.completed, [0, 1, 2, 3, 4]);
    assert.ok(s.unlocked.includes(5), 'Denver opens after Salt Lake City');
    assert.ok(!s.unlocked.includes(6));
    assert.ok(s.assets.includes('house-salt-lake-city'));
    assert.ok(s.assets.includes('business-san-francisco'));
    assert.equal(s.startedAt, 777);
    assert.deepEqual(restore(JSON.parse(JSON.stringify(s))), s);
});

test('three-city version 1 save and a finished six-city save both migrate', () => {
    const tiny = restore(v1Save({ markets: v1Save().markets.slice(0, 3) }));
    assert.ok(tiny);
    assert.deepEqual(tiny.unlocked, [0]);
    const done = restore(v1Save({ city: 5, vehicle: 6, completed: [0, 1, 2, 3, 4, 5], unlocked: [0, 1, 2, 3, 4, 5], assets: ['starter', 'subaru', 'tesla', 'bmw', 'jeep', 'cadillac', 'porsche'] }), 42);
    assert.ok(done);
    assert.equal(cities[done.city].name, 'New York City');
    assert.equal(done.completed.length, cities.length);
    assert.equal(done.finishedAt, 42);
    assert.equal(restore(v1Save({ markets: [[1, 2], null, []] })), null);
    assert.equal(restore(v1Save({ vehicle: 99 })), null);
});

test('version 2 save keeps its progress and steps back to the new Dallas stop', () => {
    // Standing in Washington DC with the Cadillac bought in Chicago.
    const old = v2Save({
        city: 7, vehicle: 7, cash: 2000, bank: 400, completed: [0, 1, 2, 3, 4, 5, 6], unlocked: [0, 1, 2, 3, 4, 5, 6, 7],
        assets: ['starter', 'cadillac', 'house-chicago']
    });
    const s = restore(old, 999);
    assert.ok(s);
    assert.equal(s.version, 3);
    assert.equal(vehicles[s.vehicle].id, 'cadillac');
    assert.equal(cities[s.city].name, 'Dallas');
    assert.equal(s.screen, 'map');
    assert.ok(!s.unlocked.includes(8), 'Miami stays locked until the Tahoe is bought');
    assert.deepEqual(s.markets[9], old.markets[7], 'Washington keeps its prices');
    assert.deepEqual(s.markets[6], old.markets[6]);
    assert.equal(s.bank, 400);
    assert.equal(s.startedAt, 10);
    assert.deepEqual(restore(JSON.parse(JSON.stringify(s))), s);
});

test('finished version 2 save stays finished with its original time', () => {
    const s = restore(v2Save({ city: 8, vehicle: 9, finishedAt: 500, assets: ['starter', 'porsche'] }), 999);
    assert.ok(s);
    assert.equal(cities[s.city].name, 'New York City');
    assert.equal(s.screen, 'city');
    assert.equal(s.completed.length, cities.length);
    assert.equal(s.finishedAt, 500);
    assert.equal(restore(v2Save({ markets: v2Save().markets.slice(0, 6) })), null);
});

test('an evening at home makes sales in that city pay 10% more for a minute', () => {
    const s = fresh(0);
    s.inventory.Marijuana = 3;
    const unit = price(s, 'Marijuana', 0);
    rest(s, 0);
    assert.equal(saleBonus(s, 1000), 1.1);
    assert.equal(trade(s, 'Marijuana', false, 1, 0), true);
    assert.equal(s.cash, 1500 + Math.round(unit * 1.1));
    // Buying is unaffected, the bonus stays in that city, and it wears off.
    const cash = s.cash;
    assert.equal(trade(s, 'Marijuana', true, 1, 0), true);
    assert.equal(s.cash, cash - unit);
    s.city = 1;
    assert.equal(saleBonus(s, 1000), 1);
    s.city = 0;
    assert.equal(saleBonus(s, restMs), 1);
    assert.ok(restore(JSON.parse(JSON.stringify(s))));
    s.rested = { city: 99, until: 5 };
    assert.equal(valid(s), false);
});
