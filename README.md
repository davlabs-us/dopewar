# Drug Wars — Coast to Coast Run

A desktop browser trading game built with TypeScript, Phaser, and Vite. No backend or account required. All art is drawn in code, so there are no image assets.

## Play it

**Play in your browser: https://davlabs.us/dopewar/** (deployed from `main` by GitHub Actions)

Or run it locally:

```sh
npm install
npm run dev
```

Open the URL Vite prints. Other options:

- **Production build:** `npm run build && npm run preview`
- **Docker:** `docker compose up --build`, then open `http://localhost:8080`
- **Prebuilt container:** CI publishes `ghcr.io/davlabs-us/dopewar:latest` on every push to `main`: `docker run -p 8080:80 ghcr.io/davlabs-us/dopewar:latest`
- **Download a build:** every CI run uploads a `dopewar-web` artifact (the `dist` folder). Unzip it and serve it with any static server, for example `npx serve dopewar-web`.

## How to play

Click any city on the USA map and your car drives there along the highways. Locked cities can be visited on the map but not entered; an unlocked city opens its street when you arrive. Walk with **A/D** or **← →**, hold **Shift** to run, and press **E** at a door. **Escape** closes a panel or opens the menu. Walk right past the freeway sign to return to the map.

The market flips between LOW and HIGH every ten seconds; HIGH pays 2.4× the LOW price. Base prices also rise along the route, so carrying cargo east pays too. **Shift-click** Buy or Sell to trade the maximum. Each unit takes one cargo slot.

Buying the local ride at the **Motor Co.** completes the city and unlocks the next stop. Dealerships and property sellers make you keep some working cash after a purchase: at least $100, or the cheapest LOW price in the next city if that's higher. A full run takes about 8–10 minutes. Finishing shows your run time and net worth.

## The route

| # | City | Ride sold here | Price | Cargo | Highway out |
| ---: | --- | --- | ---: | ---: | --- |
| — | *start* | Rusty hatchback | — | 16 | |
| 1 | Portland | Subaru | $650 | 24 | I-5 |
| 2 | San Francisco | Tesla | $1,200 | 32 | I-5 |
| 3 | Los Angeles | BMW M3 | $1,800 | 40 | I-15 |
| 4 | Las Vegas | Ford Mustang | $2,400 | 48 | I-15 |
| 5 | Salt Lake City | Jeep Wrangler | $3,000 | 56 | I-80 |
| 6 | Denver | F-150 Raptor | $3,700 | 64 | I-76 / I-80 |
| 7 | Chicago | Cadillac CT5 | $4,500 | 72 | I-44 |
| 8 | Dallas | Chevy Tahoe | $5,100 | 76 | I-10 |
| 9 | Miami | Mercedes G-Wagon | $5,800 | 80 | I-95 |
| 10 | Washington DC | Range Rover | $6,500 | 84 | I-95 |
| 11 | New York City | Porsche 911 | $7,500 | 90 | finish |

Each street has its own scenery: Mt Hood and pines, a red suspension bridge over the bay, an LA sunset with palms, the Las Vegas strip at night, Wasatch peaks, the Rockies, Chicago's lakefront with an elevated train, Dallas pumpjacks and a ball-topped tower among green-lit glass, Miami's pastel art-deco strip with palms and a cruise ship offshore, the Capitol dome and the monument in DC, and an art-deco spire with water towers in New York. Backgrounds scroll in parallax, clouds drift, and traffic drives by. Your own car is parked at the kerb, and the dealership window shows the next ride.

## Buildings on every street

| Building | What it does |
| --- | --- |
| **Corner Market** | Buy and sell. The panel shows the LOW/HIGH phase and a countdown. |
| **Newsstand** | A price ticker for every open city plus the next stop, with the cheapest seller and best buyer highlighted and a "best haul" tip. |
| **House** | Buy it, then press **E** at the door to go inside. No income, but it counts toward net worth. |
| **City Trust (bank)** | Deposit and withdraw. Banked money earns **2% per city visit, up to $250**. Every branch shares one account. |
| **Motor Co.** | Buy the next ride. Each purchase plays a short showroom reveal of the new car (E, Space, or a click skips it). |
| **Business** | Pays rent each time you enter the city from the map. Once you own it, press **E** at the door to go inside. |

### Inside your houses

Every house has its own interior, a window onto the city, and someone who lives there. Walk up and press **E** to chat (each resident has a few lines), and press **E** at the door to step back onto the street.

| City | Room | Who lives there |
| --- | --- | --- |
| Portland | Log cabin with a wood stove and a view of Mt Hood | Jo, a lumberjack in flannel with an axe |
| San Francisco | Victorian parlour with a disco ball, a pride flag, and the Golden Gate outside | Dale, in a leather cap, vest, and chaps |
| Los Angeles | Glass-walled hills loft with a ring light and a GOOD VIBES sign | Skye, an influencer with a green juice |
| Las Vegas | Velvet lounge with casino carpet, a slot machine, and a LUCKY sign | The King, in a white jumpsuit and cape |
| Salt Lake City | Family home with a quilt, casseroles, and four colours of Jell-O | The Sister Wives, all four of them |
| Denver | A-frame ski chalet with a stone fireplace and crossed skis | Kai, a snowboarder in goggles |
| Chicago | High-rise apartment with a grand piano and the skyline at dusk | Simone, in a red dress and gold hoops |
| Dallas | Ranch house with a longhorn skull, a lone star, and a cowhide rug | Hank, a cowboy with a lasso |
| Miami | Pink and mint deco condo with a flamingo and the ocean outside | Rosa, in a sun hat with a cafecito |
| Washington DC | Georgetown study with bookshelves, the flag, and the Capitol dome | Senator Pat, with a briefcase |
| New York City | Brick loft with a wall bike and stock-ticker monitors | Chad, in the finance vest |

The first time you press **E** next to the resident on a visit, you spend the evening together instead: hearts, the lights go down, *Later that evening…*, and the room fades back in with a new line from them. You leave **well-rested**, so sales in that city pay **10% more for 60 seconds** (the market panel shows the countdown).

### Inside your businesses

Owned businesses open onto their own shop, with the city outside the window and someone behind the counter who runs it for you.

| City | Business | Inside | Behind the counter |
| --- | --- | --- | --- |
| Portland | Rose City Cafe | Hanging plants, espresso machine, donut case | Moss, the barista |
| San Francisco | Bay Laundromat | Tiled walls, washers, stacked dryers | Mrs. Lin |
| Los Angeles | Sunset Diner | Checkerboard floor, chrome stools, cherry pie, DINER neon | Darla, the waitress |
| Las Vegas | Neon Arcade | Glowing cabinets, a prize counter | Pixel, holder of every high score |
| Salt Lake City | Wasatch Books | Floor-to-ceiling shelves and a rolling ladder | Ruth, the bookseller |
| Denver | Mile High Bikes | Bikes on wall hooks, a tire rack | Rory, the mechanic |
| Chicago | Windy City Pizza | Brick oven, a deep dish on the counter | Tony, the pizza chef |
| Dallas | Lone Star BBQ | A smoking barrel smoker, brisket on the board | Dolores, the pitmaster |
| Miami | Ocean Drive Smoothies | Pastel stripes, blenders, a fruit bowl | Marco |
| Washington DC | Capitol Coffee | Wood panelling, a newspaper rack, an espresso bar | Tyler, the intern |
| New York City | Empire Deli | Subway tile, hanging salamis, a meat slicer | Sal |

A *visit* is choosing a city on the map. Reloading, continuing a street, or opening a building doesn't count.

| City | House | Business | Business price | Rent per visit |
| --- | ---: | --- | ---: | ---: |
| Portland | $900 | Rose City Cafe | $700 | $40 |
| San Francisco | $1,400 | Bay Laundromat | $1,000 | $55 |
| Los Angeles | $1,800 | Sunset Diner | $1,300 | $70 |
| Las Vegas | $2,000 | Neon Arcade | $1,500 | $80 |
| Salt Lake City | $2,200 | Wasatch Books | $1,700 | $90 |
| Denver | $2,600 | Mile High Bikes | $1,950 | $105 |
| Chicago | $3,000 | Windy City Pizza | $2,200 | $120 |
| Dallas | $3,200 | Lone Star BBQ | $2,300 | $125 |
| Miami | $3,400 | Ocean Drive Smoothies | $2,400 | $130 |
| Washington DC | $3,500 | Capitol Coffee | $2,500 | $135 |
| New York City | $4,000 | Empire Deli | $2,800 | $150 |

## Saves

Progress autosaves to browser localStorage after trades, purchases, bank moves, and travel, and periodically while walking. **Menu → New run** resets it after confirmation.

Saves from earlier versions (nine, six, and three cities) upgrade automatically. Cash, cargo, the car you own, properties, and original market prices are kept. New stops slot into the route, and any stop already passed by the car you own counts as completed. If you were standing beyond a new stop you haven't opened yet, for example in Washington DC with the Cadillac, you start at that stop (Dallas) on the map.

## Code

| File | Role |
| --- | --- |
| `src/data.ts` | Cities (theme, sky, map position), vehicles, properties, bank rate |
| `src/economy.ts` | Game rules with no rendering code: state, trades, purchases, bank, rent, net worth, save checks and upgrades |
| `src/mapData.ts` | US outline, lakes, state lines, interstates, route legs (latitude/longitude) |
| `src/scenery.ts` | Sky, parallax landmarks and skylines per theme, trees, clouds |
| `src/cars.ts` | Side-view car art for every vehicle, plus taxis |
| `src/interiors.ts` | House interiors and the residents who live in them |
| `src/shops.ts` | Business interiors and the workers who run them |
| `src/main.ts` | Phaser scene (map and street), interaction spots, HTML panels |
| `src/style.css` | App shell and panel styles |

`npm test` (Node 22.18+) covers trading, the upgrade chain, a full-route pacing check, property and rent, bank interest, net worth, save checks, and upgrading old saves. `npm run build` type-checks and bundles. GitHub Actions runs both on every push and pull request.

Deliberately left out: combat, police, NPC systems, jumping, audio, mobile controls, accounts, cloud saves.
