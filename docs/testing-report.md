# Testing report

Run on 1 and 2 January 2027, on one Windows 11 computer with Node.js 25.2 and Google Chrome, against the production build. Unless stated otherwise the site used its embedded database.

## Results

| Check                            | Result                                                                                            |
| -------------------------------- | ------------------------------------------------------------------------------------------------- |
| Type check, lint, build          | No errors                                                                                         |
| Rules, orders, payments, uploads | 34 of 34 passed (`npm test`)                                                                      |
| Browser tests                    | 49 of 49 passed (`npm run e2e`)                                                                   |
| Static preview                   | 37 of 37 passed (`npm run preview:test`)                                                          |
| Known vulnerabilities            | None in production packages. 4 moderate in `drizzle-kit`, a development tool that is not deployed |
| Packaged server (Docker layout)  | Starts and serves every page checked                                                              |
| Setup script, development server | Work                                                                                              |

### What the automated tests cover

- **Ordering:** prices come from the server, stock and time slots are never oversold, repeated requests give one order, delivery zones and minimums, bake days, cut-offs, time zones, ordering switched off.
- **Card payments, with Stripe's service replaced by a stand-in:** only a signed event marks an order paid, an expired payment returns stock once, late payments are flagged for a refund, and nothing is ordered when the payment page cannot open.
- **In Chrome:** finding a product, options, basket, checkout, order page, filling a chocolate box, filters, search, the flavour counter by keyboard, delivery by postcode, custom cake request with a picture, messages, newsletter consent, adding a product with a picture, staff and owner permissions, and refusal of strangers and other sites.
- **Accessibility:** automated axe checks (WCAG 2.2 A and AA rules) found no violations on 16 public pages at 1280 and 390 pixels, or on the basket, checkout, search and 8 staff pages.
- **Layout:** 12 pages are no wider than a 360 pixel screen. Pages were also looked at by eye at phone, tablet, laptop and large desktop widths.
- **Search engines:** unique titles and descriptions, canonical addresses, sharing pictures, structured data, sitemap, 404 status.
- **Security headers:** present, and every script carries a fresh nonce.

- **Static preview:** 16 pages at two widths load with no errors or missing files and no axe violations, search, filters and basket totals work, checkout refuses to order, forms send nothing, and every internal link leads somewhere.

### Real PostgreSQL, two copies of the site

Two packaged servers shared one PostgreSQL 19 database.

| Situation                                                | Result                                         |
| -------------------------------------------------------- | ---------------------------------------------- |
| First request to both at the same moment, empty database | One menu and one owner created, no errors      |
| 12 orders at once for a slot with 2 places               | 2 accepted, 10 refused                         |
| 12 orders at once for 3 items in stock                   | 3 accepted, 9 refused, stock 0                 |
| The same order sent 8 times at once                      | 1 order stored, stock taken once               |
| 600 pages, 20 at a time, to one copy                     | 139 per second, 95% within 170 ms, no failures |

### Loading speed

Measured on the full site, not the preview.

Simulated phone: 1.6 Mbit/s, 150 ms delay, processor slowed four times, empty cache. Middle of three runs.

| Page       | Main content visible (LCP) | Layout shift |
| ---------- | -------------------------- | ------------ |
| Home       | 1.1 s                      | 0            |
| Bakery     | 1.9 s                      | 0            |
| Ice cream  | 1.4 s                      | 0            |
| Whole menu | 1.8 s                      | 0            |
| Product    | 1.8 s                      | 0            |
| Gifts      | 1.0 s                      | 0            |

One of the three home page runs took 2.0 s. Google's "good" limit for LCP is 2.5 s. These are laboratory figures, not measurements from real visitors.

## Not tested

- **A real Stripe account.** No payment, test or live, has been made through Stripe itself.
- **Sending real email.** No mail server was available.
- **Building and running the Docker image.** Docker was not running. The Compose file was validated and the same file layout was run directly.
- **PostgreSQL 18**, the version named in `docker-compose.yml`. Version 19 was used.
- Safari, Firefox, Edge, and real phones or tablets.
- Screen readers used by a person, or testing with disabled customers. Automated checks find only part of all accessibility problems.
- HTTPS on a real domain, Linux hosting, backup and restore, and an independent security test.
- The open map, because no shop position has been entered.
