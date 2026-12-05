export const drugs = ['Marijuana', 'Cocaine', 'Heroin'] as const;
export type Drug = typeof drugs[number];
export interface PurchasableAsset {
    id: string;
    name: string;
    price: number;
    city: number;
}
export interface Vehicle extends PurchasableAsset {
    cargoCapacity: number;
}
export interface Property extends PurchasableAsset {
    kind: 'house' | 'business';
    rent: number;
}
// Scenery set for each street. Drawing code switches on this, never on a city index.
export type Theme = 'pines' | 'hills' | 'palms' | 'neon' | 'peaks' | 'rockies' | 'lake' | 'texas' | 'beach' | 'capitol' | 'metro';
export interface City {
    id: string;
    name: string;
    state: string;
    tag: string;
    theme: Theme;
    color: number;
    sky: [number, number];
    lat: number;
    lon: number;
    // Where the map label sits relative to the marker.
    label: 'right' | 'left' | 'below' | 'below-left' | 'below-right';
}
// Vehicle n is bought in city n - 1 and unlocks city n.
export const vehicles: Vehicle[] = [
    { id: 'starter', name: 'Rusty hatchback', price: 0, cargoCapacity: 16, city: -1 },
    { id: 'subaru', name: 'Subaru', price: 650, cargoCapacity: 24, city: 0 },
    { id: 'tesla', name: 'Tesla', price: 1200, cargoCapacity: 32, city: 1 },
    { id: 'bmw', name: 'BMW M3', price: 1800, cargoCapacity: 40, city: 2 },
    { id: 'mustang', name: 'Ford Mustang', price: 2400, cargoCapacity: 48, city: 3 },
    { id: 'jeep', name: 'Jeep Wrangler', price: 3000, cargoCapacity: 56, city: 4 },
    { id: 'pickup', name: 'F-150 Raptor', price: 3700, cargoCapacity: 64, city: 5 },
    { id: 'cadillac', name: 'Cadillac CT5', price: 4500, cargoCapacity: 72, city: 6 },
    { id: 'tahoe', name: 'Chevy Tahoe', price: 5100, cargoCapacity: 76, city: 7 },
    { id: 'gwagon', name: 'Mercedes G-Wagon', price: 5800, cargoCapacity: 80, city: 8 },
    { id: 'rangerover', name: 'Range Rover', price: 6500, cargoCapacity: 84, city: 9 },
    { id: 'porsche', name: 'Porsche 911', price: 7500, cargoCapacity: 90, city: 10 }
];
export const cities: City[] = [
    { id: 'portland', name: 'Portland', state: 'OREGON', tag: 'PINE TREES. SMALL DEALS. BIG PLANS.', theme: 'pines', color: 0x8db9a0, sky: [0x7fa3a6, 0xbcd0c8], lat: 45.52, lon: -122.68, label: 'right' },
    { id: 'san-francisco', name: 'San Francisco', state: 'CALIFORNIA', tag: 'NEW HILLS. HIGHER STAKES.', theme: 'hills', color: 0xe1ad7d, sky: [0x93b3c4, 0xd9e2dc], lat: 37.77, lon: -122.42, label: 'left' },
    { id: 'los-angeles', name: 'Los Angeles', state: 'CALIFORNIA', tag: 'SUNSHINE AND FREEWAYS.', theme: 'palms', color: 0xe7c782, sky: [0xe89f71, 0xf5dca4], lat: 34.05, lon: -118.25, label: 'left' },
    { id: 'las-vegas', name: 'Las Vegas', state: 'NEVADA', tag: 'BRIGHT LIGHTS. FAST MONEY.', theme: 'neon', color: 0xd86bd0, sky: [0x1d1838, 0x5a3463], lat: 36.17, lon: -115.14, label: 'below-right' },
    { id: 'salt-lake-city', name: 'Salt Lake City', state: 'UTAH', tag: 'MOUNTAIN AIR. OPEN ROADS.', theme: 'peaks', color: 0xc3a77b, sky: [0x9fbccb, 0xdfe8e6], lat: 40.76, lon: -111.89, label: 'left' },
    { id: 'denver', name: 'Denver', state: 'COLORADO', tag: 'A MILE HIGH AND CLIMBING.', theme: 'rockies', color: 0x7fb0d9, sky: [0x6f9cc4, 0xc9dbe2], lat: 39.74, lon: -104.99, label: 'below-right' },
    { id: 'chicago', name: 'Chicago', state: 'ILLINOIS', tag: 'LAKEFRONT LIGHTS. BIG CITY DEALS.', theme: 'lake', color: 0x8ba5c4, sky: [0x7d9cb6, 0xc2d2da], lat: 41.88, lon: -87.63, label: 'below' },
    { id: 'dallas', name: 'Dallas', state: 'TEXAS', tag: 'BIG SKY. BIGGER DEALS.', theme: 'texas', color: 0xd9a066, sky: [0x5f9fd0, 0xf0dcb0], lat: 32.78, lon: -96.8, label: 'right' },
    { id: 'miami', name: 'Miami', state: 'FLORIDA', tag: 'SUN, SAND, AND SPEEDBOATS.', theme: 'beach', color: 0xf08fb0, sky: [0x4fb6cf, 0xf7cdb4], lat: 25.77, lon: -80.19, label: 'left' },
    { id: 'washington', name: 'Washington DC', state: 'DISTRICT OF COLUMBIA', tag: 'MARBLE, MONUMENTS, AND MONEY.', theme: 'capitol', color: 0xd9d2bd, sky: [0xa7b8c9, 0xe6e1d3], lat: 38.9, lon: -77.03, label: 'below-left' },
    { id: 'new-york', name: 'New York City', state: 'NEW YORK', tag: 'TALL BUILDINGS. THE FINAL STOP.', theme: 'metro', color: 0xe8ba54, sky: [0xb48f86, 0xe4c9a8], lat: 40.71, lon: -74.01, label: 'right' }
];
const houses = [
    ['Pine Street Home', 900], ['Painted Row House', 1400], ['Palm Grove Home', 1800],
    ['Desert Ranch House', 2000], ['Mountain View Home', 2200], ['Highland Bungalow', 2600],
    ['Lakefront Home', 3000], ['Hill Country Ranch', 3200], ['South Beach Condo', 3400],
    ['Georgetown Townhouse', 3500], ['Brooklyn Brownstone', 4000]
] as const;
const businesses = [
    ['Rose City Cafe', 700, 40], ['Bay Laundromat', 1000, 55], ['Sunset Diner', 1300, 70],
    ['Neon Arcade', 1500, 80], ['Wasatch Books', 1700, 90], ['Mile High Bikes', 1950, 105],
    ['Windy City Pizza', 2200, 120], ['Lone Star BBQ', 2300, 125], ['Ocean Drive Smoothies', 2400, 130],
    ['Capitol Coffee', 2500, 135], ['Empire Deli', 2800, 150]
] as const;
export const properties: Property[] = cities.flatMap((c, city) => [
    { id: `house-${c.id}`, name: houses[city][0], price: houses[city][1], city, kind: 'house' as const, rent: 0 },
    { id: `business-${c.id}`, name: businesses[city][0], price: businesses[city][1], city, kind: 'business' as const, rent: businesses[city][2] }
]);
// Bank interest is paid on each map → city visit, like business rent.
export const bankRate = 0.02;
export const bankInterestCap = 250;
