# Sweet Dreams

A website and online shop for a bakery, candy boutique and ice cream parlour: the public site, real ordering, custom cake requests and a staff area, in one Next.js app backed by PostgreSQL.

**It starts as a preview.** Products, prices, recipes, hours and tax are samples, missing business facts appear as `[marked placeholders]`, online ordering is off, and search engines are asked to stay away. [Before you open](docs/before-you-open.md) lists what to replace.

**Static preview:** https://civitech-global.github.io/sweet-dreams/ shows the public pages, search and a working basket. GitHub Pages cannot run a server, so there it takes no orders, its forms send nothing and it has no staff area. For those, run the site itself as described below.

## Start it

You need Node.js 22 or newer. No database is needed for development; an embedded one is created in `.data/`.

```
npm install
npm run setup     # creates .env.local and prints the staff password
npm run dev       # http://localhost:3000, staff area at /admin
```

To try ordering, sign in at `/admin`, open **Store**, tick **Accept online orders** and save.

## Commands

| Command                                                    | What it does                                                           |
| ---------------------------------------------------------- | ---------------------------------------------------------------------- |
| `npm run build`                                            | Production build                                                       |
| `npm run typecheck`, `lint`                                | Static checks                                                          |
| `npm test`                                                 | Business rules, orders, payments and uploads, on an in-memory database |
| `npm run build && npm run e2e`                             | Browser, accessibility, SEO and security tests (needs Google Chrome)   |
| `npm run format`                                           | Formats the source                                                     |
| `npm run db:generate`                                      | Writes a migration after editing `src/server/schema.ts`                |
| `npm run preview:build`, `preview:test`, `preview:publish` | Builds, checks and publishes the static preview on GitHub Pages        |

## Documentation

- [Before you open](docs/before-you-open.md): what the business must supply, and how to switch things on
- [Deployment](docs/deployment.md): Docker, environment variables, Stripe, email, backups
- [Architecture](docs/architecture.md): how the code is organised and how an order works
- [Design system](docs/design-system.md): colour, type, shapes, components, changing the name and logo
- [Testing report](docs/testing-report.md): what was tested, with results, and what was not

Photographs come from Wikimedia Commons under open licences. Authors and licences are in `src/content/photos.json` and shown at `/credits`; keep that page if you keep the photographs.
