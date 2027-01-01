# Architecture

One Next.js 16 application (React 19, TypeScript) serves the shop, the staff area and the API. PostgreSQL holds everything except uploaded pictures. Styling is plain CSS with shared tokens.

| Folder           | Holds                                                                   |
| ---------------- | ----------------------------------------------------------------------- |
| `src/app/(shop)` | Public pages                                                            |
| `src/app/admin`  | Staff pages                                                             |
| `src/app/api`    | REST routes. Each is wrapped by `route()` in `src/server/http.ts`       |
| `src/server`     | Everything private: database, orders, payments, sign-in, email, uploads |
| `src/components` | Shared interface parts; `admin/` for the staff area                     |
| `src/content`    | Brand, starting menu, photograph list                                   |
| `src/lib`        | Types and helpers safe for the browser                                  |
| `migrations`     | Database changes, applied at start under a lock                         |
| `scripts`        | Setup, and the static preview for GitHub Pages                          |
| `studio`         | Scripts that made the logo, packaging artwork and Blender renders       |

`pricing.ts`, `schedule.ts` and `quote.ts` in `src/lib` are pure functions with no database, so the money and calendar rules can be read and tested alone. The static preview runs the same ones in the browser.

## How an order works

1. The basket lives in the browser and holds only product, size, options and quantity. It never holds a trusted price.
2. `POST /api/quote` prices it from the catalogue and lists the days and times that fit opening hours, closures, notice, cut-off, bake days and capacity.
3. `POST /api/orders` runs the same calculation again and refuses if the total differs from what the customer saw.
4. One transaction locks the time slot, counts its orders, takes the stock and stores the order. Two people cannot both get the last place or the last cake.
5. Each attempt carries a request id. Double clicks and network retries return the first order.
6. Counter orders are `placed` at once. Card orders wait as `awaiting_payment` until Stripe's signed webhook arrives. An expired payment cancels the order and returns its stock.
7. Staff move it `placed`, `confirmed`, `ready`, `completed`. Every step is recorded with who did it.

Amounts are whole cents. Times are the shop's local time, whatever the server's time zone.

## Security

- Passwords use scrypt. Sessions last 12 hours and only a hash of each is stored.
- Two roles. `staff` handle orders, requests, messages and stock. `owner` also changes products, collections, settings, pictures, the team and the subscriber list. The server checks the role on every call.
- Changes are refused when they come from another site, are too large or arrive too often, and every input is validated on the server.
- Each page has its own script nonce in the Content Security Policy, so injected scripts do not run.
- Uploads are decoded and re-encoded, which rejects anything that is not a picture and removes hidden data such as location. Custom-cake pictures are visible to staff only.
- Card details are entered on Stripe's page and never reach this server.

## Extending it

- **Another payment provider:** replace `src/server/payments.ts` and its webhook route. Orders depend only on `startPayment` and `markPaid`.
- **Courier or stock system:** call it where `placed` is set, in `placeOrder` and `markPaid` in `src/server/orders.ts`.
- **Analytics:** the script and connection addresses must also be allowed in `src/proxy.ts`.
- **New field:** edit `schema.ts`, run `npm run db:generate`, then extend `input.ts` and the form.
