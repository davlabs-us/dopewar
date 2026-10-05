# Drug Wars — Coast to Coast Run

A small desktop browser prototype built with TypeScript, Phaser, and Vite. No backend or account required.

## Development & Local Build

```sh
npm install
npm run dev
```

Run tests and create production build:

```sh
npm test
npm run build
npm run preview
```

## Docker Container

Build and run using Docker Compose:

```sh
docker compose up --build
```

Or using Docker directly:

```sh
docker build -t dope-war .
docker run -d -p 8080:80 --name dope-war-game dope-war
```

Open `http://localhost:8080` in your browser.

## Play

Choose **Explore the map**, then click Portland. Walk with **A/D** or **Left/Right**. Press **E** near the market, dealership, house, or business door. **Escape** closes an interaction or opens the menu. Walk right past the freeway sign to return to the map; the menu does not teleport you out of a city.

The market changes every ten seconds. Buy during LOW demand and sell during HIGH demand, or carry goods between cities. Shift-click Buy or Sell to trade the maximum quantity. Each unit occupies one cargo slot. The starter hatchback holds 16 units; Subaru, Tesla, and BMW M3 expand capacity to 24, 36, and 48. Dealerships require at least $100 (or the next city’s cheapest low-market unit price, if higher) to remain as working cash after purchase. Buying the local vehicle completes the city and unlocks the next stop. All six cities remain playable after completion. The expanded run is balanced for roughly four to six minutes, depending on trades and walking.

The route continues **Portland → San Francisco → Los Angeles → Salt Lake City, Utah → Chicago, Illinois → New York City, New York**. New rides are the **Jeep Wrangler** ($2,800 / 60 cargo), **Cadillac CT5** ($4,200 / 72 cargo), and **Porsche 911** ($6,200 / 90 cargo). Buying the BMW M3 now unlocks Salt Lake City; purchasing the Porsche in New York completes the run. Salt Lake City has snowy mountains, Chicago has a lakefront skyline and elevated rail, and New York has water towers, fire escapes, and yellow taxis.

Existing three-city saves migrate automatically, preserving cash, inventory, purchased vehicles, location, and original market prices. A previously completed Los Angeles save unlocks Salt Lake City without requiring a reset.

Progress autosaves to browser localStorage after trades, purchases, travel, and periodically while walking. Reload restores the map or city and position. **Menu → New run** resets progress after confirmation. A browser blocking storage still permits play but cannot persist the run. Health is decorative.

## Houses and businesses

Every street includes two additional buildings: a roofed **HOUSE** between the market and dealership, and an awning-fronted **BUSINESS** between the dealership and freeway. Walk to a door and press **E** to inspect the price and buy. Ownership signs update after purchase, and ownership is included in your existing autosave. These purchases are optional and do not unlock cities or change cargo.

Houses are owned homes; they do not pay rent. Businesses automatically pay a small amount **once per visit when you select their city from the map**. The first payment is on the next visit after buying. Leaving and returning to the same city counts as another visit. Reloading, continuing an in-progress street, and entering buildings do not count as new visits. A rent notification and HUD cash update appear on arrival.

| City | House price | Business | Business price | Rent per city visit |
| --- | ---: | --- | ---: | ---: |
| Portland | $900 | Rose City Cafe | $700 | $40 |
| San Francisco | $1,400 | Bay Laundromat | $1,000 | $55 |
| Los Angeles | $1,800 | Sunset Diner | $1,300 | $70 |
| Salt Lake City | $2,200 | Wasatch Books | $1,700 | $90 |
| Chicago | $3,000 | Windy City Pizza | $2,200 | $120 |
| New York City | $4,000 | Empire Deli | $2,800 | $150 |

Property purchases retain the same working-cash reserve as vehicles. Existing saves continue to work, with properties initially unowned.

## Code

- `src/data.ts`: six cities, drug names, vehicles, and properties.
- `src/economy.ts`: state, cargo, market prices, trades, purchases, save validation.
- `src/main.ts`: Phaser map/street rendering and HTML interactions.
- `src/style.css`: application shell and shop/menu panels.

City prices are randomized once per new run and saved. A shared timed demand multiplier allows earning cash before intercity travel is unlocked. All art is drawn with Phaser primitives; no external art assets or runtime art downloads are needed. Google fonts are optional, with local fallbacks. Vehicles and properties share a basic asset data shape, with their own cargo or rent fields.

Run `npm test` with Node 22.18+ for a small set of economy, progression, and save validation, property purchase, and visit rent checks. Run `npm run build` for TypeScript and bundling validation.

Deliberately omitted: combat, police, NPC systems, jumping, audio, mobile controls, accounts, cloud saves.
