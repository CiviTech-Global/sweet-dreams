# Deployment

## Docker

```
cp .env.example .env     # fill in SITE_URL, POSTGRES_PASSWORD, ADMIN_EMAIL, ADMIN_PASSWORD
docker compose up --build -d
```

Use only letters and digits in `POSTGRES_PASSWORD`, because it becomes part of a web-style address. The site listens on port 3000. Put a proxy that provides HTTPS in front of it.

The first start creates the tables, the sample menu and one owner. Later starts apply new migrations and leave existing data alone. `ADMIN_PASSWORD` is used only when there are no staff accounts, so changing it later has no effect; change passwords in Admin, Team.

## Without Docker

```
npm ci && npm run build
cp -r .next/static .next/standalone/.next/static
cp -r public migrations .next/standalone/
cd .next/standalone && node server.js
```

Set the environment variables in the process manager that runs it.

## Environment

| Variable                                     | Meaning                                                                                           |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `SITE_URL`                                   | Public address, no final slash. An `https` address turns on secure cookies and HSTS               |
| `DATABASE_URL`                               | `postgres://user:password@host:5432/name`. Required in production                                 |
| `ALLOW_EMBEDDED_DB`                          | `true` permits the embedded database in production. One process only, for trials                  |
| `DATA_DIR`                                   | Uploaded pictures. Must survive restarts, and be shared if you run several copies                 |
| `TRUST_PROXY`                                | `true` only behind a proxy that sets `X-Forwarded-For` itself. Then rate limits apply per visitor |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD`              | The first owner. At least 12 characters                                                           |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Card payments. Both, or neither                                                                   |
| `SMTP_URL`, `MAIL_FROM`, `STAFF_EMAIL`       | Email to customers and to the shop                                                                |

All are read only on the server. Never commit `.env`.

## Card payments

1. In Stripe, create a webhook to `SITE_URL/api/stripe/webhook` with the events `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed` and `checkout.session.expired`.
2. Put the secret key and the webhook signing secret in the environment and restart.
3. Use test keys first. Pay with a Stripe test card, check that the order becomes paid, then abandon a payment and check that the order is cancelled and its stock returned.

An order becomes paid only through the signed webhook, never because the customer came back to the site.

## Email

Set `SMTP_URL` (such as `smtps://user:password@smtp.example.com`), `MAIL_FROM` and `STAFF_EMAIL`, restart, and send yourself a custom cake request.

## The static preview on GitHub Pages

```
npm run preview:build      # writes .preview/out
npm run preview:test       # checks it in Chrome
```

This is a showcase, not the shop. The build copies the source without the staff area and API, and turns every public page into a file. The basket uses the same pricing and calendar rules as the server, but in the browser. It always shows the starting menu, not changes made in a running shop's admin. Every push to `main` builds it, runs the unit and preview tests, and publishes it only if they pass (`.github/workflows/pages.yml`). In the repository settings, Pages must have GitHub Actions as its source.

For another address, run `npm run preview:build https://owner.github.io/repository`. `preview:test` expects the default address.

## Running it

- **Health:** `GET /api/health` answers 200 only when the database answers.
- **Logs:** one JSON object per line on standard output, without customer details. Alert on `"level":"error"` and on `paid_after_cancel`, which means a refund is due.
- **Backups:** back up PostgreSQL (`pg_dump`) and `DATA_DIR` together, and practise restoring them.
- **Several copies** can share one database and one `DATA_DIR`. Each remembers the menu and settings for up to 30 seconds, so an edit can take that long to reach the others; orders always check stock and time slots in the database. Rate limits are counted per copy.
- **Updates:** back up, deploy, watch the log. Migrations run at start and only go forward, so restore the backup to undo one.
