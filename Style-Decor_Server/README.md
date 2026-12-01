# Style-Decor Server

Modular Express 5 + MongoDB + Firebase Admin + Stripe backend service for the **StyleDecor** monorepo.

See the root [README.md](../README.md) and [docs/project_briefing.md](../docs/project_briefing.md) for full architecture, security model, environment variables, and monorepo commands.

## Scripts

- `npm run dev` — Start local server with `nodemon` (`http://localhost:3333`)
- `npm start` — Start production server (`node index.js`)
- `npm run seed` — Seed sample services, packages, and client reviews
- `npm test` — Run Vitest + Supertest API & state-machine test suite
