# City Capital · 城际富豪

[简体中文](README.md) | **English**

[Play online (GitHub Pages)](https://cw422.github.io/city-capital/) · [Alternate entrance](https://city-tycoon-cn.celestialgeranium64.chatgpt.site) · [Report an issue](https://github.com/cw422/city-capital/issues) · [MIT License](LICENSE)

City Capital is an original, Chinese-language multiplayer property-trading board game. It features a 64-space board with 44 Chinese city properties in eleven provinces (four per province), supports two to six players, and includes private online rooms, solo play against computer opponents, and local multiplayer.

## v3.0.2 — Province edition

- Expanded map with four chance and four surprise tiles, including one-use rent passes.
- Construction now costs 100% of the land list price per level (previously about 50%); selling returns half the actual paid cost, preserving the valuation of pre-update buildings. High-contrast numbered badges show levels 1–4 and gold commercial centers at level 5.
- Railway station rents double for each additional unmortgaged station owned by the same player: ¥25, ¥50, ¥100, ¥200 per station. Mortgaged stations do not collect rent or count toward the multiplier. The station panel shows all tiers.
- Province color strips and full-tile ownership colors, with hatching for mortgaged properties.
- Negotiation messages, revised offers and counteroffers with revision-checked acceptance; close or reopen the trade dialog without cancelling the negotiation.
- Select from 16 distinct tokens in the lobby or during play.
- Mobile overview, zoom, pan, location controls, quick actions and tile detail dialogs.
- Toggle manual autopilot at any time; online autopilot advances while at least one client is polling the room.

**Upgrade:** v2 rooms and local saves cannot be migrated to the new board; create a new game. The API checks the frontend protocol version.

## Features

- Dice-based movement; city properties, transportation stations and utilities.
- Property purchases, auctions, rent, balanced construction and trading.
- Mortgages, debt settlement and bankruptcy.
- Invite-code rooms, chat and session reconnection on the original device.
- Shared game engine with server-authoritative rules and revision-based concurrency checks.
- Zero external npm runtime dependencies.

## Quick start

Install Node.js 22 or later, clone the repository, and start the standalone server:

```bash
git clone https://github.com/cw422/city-capital.git
cd city-capital
npm start
```

Open http://localhost:3000. To play over your local network, other players can visit the host device's local IP address on port 3000. Create an online room and share its invitation code. Use a reverse proxy with HTTPS for internet-facing deployment.

```bash
npm test
npm run build
```

The tests exercise the game engine and room API. The build generates a Cloudflare Worker entry point.

## Project layout

| Path | Purpose |
| --- | --- |
| `public/` | HTML, CSS and browser application |
| `src/engine.mjs` | Shared rules, map and AI |
| `src/api.mjs` | Room API and state synchronization |
| `server.mjs` | Standalone Node server with local room persistence |
| `src/worker.mjs` | Cloudflare Worker adapter |
| `drizzle/` | D1 database migration |
| `scripts/` | Worker build script |
| `test/` | Automated rule and API tests |

## Deployment

The Node server supports `PORT`, `HOST` and `DATA_DIR` environment variables. The default room-data directory is `.runtime/`, which should not be published or committed.

For Cloudflare Workers, run `npm run build`, create a D1 database, apply the migration in `drizzle/`, and bind the database as `DB`. Copy and customize `wrangler.example.toml` for your own deployment. The generated Worker entry point is `dist/server/index.js`.

GitHub Pages can serve the frontend: enable GitHub Actions as the publishing source in Settings → Pages, then run the Deploy GitHub Pages workflow. The intended project URL is `https://cw422.github.io/city-capital/`.

Run `npm run build:pages` to generate `pages-build/`. The frontend connects to the hosted HTTPS room API. Set `CITY_CAPITAL_API` to a separate HTTPS backend origin if self-hosting and configure its Worker `PAGES_ORIGIN` environment variable to allow your frontend origin. Static hosting alone cannot provide cross-device multiplayer, which requires the room API and persistent storage.

## Status and roadmap

This is an early open-source release suitable for private games and experimentation. Public matchmaking, accounts, spectator mode, disconnect timeout handling, automatic disconnect-triggered autopilot, moderation, and large-scale load testing are not yet implemented. Public deployments should add rate limiting, room cleanup, storage backups, and appropriate moderation.

Ideas and bug reports are welcome in [Issues](https://github.com/cw422/city-capital/issues). Contributions are welcome via pull requests.

## License

MIT. See [LICENSE](LICENSE). This project uses its own code, interface and game assets, not another game's source code or branding.
