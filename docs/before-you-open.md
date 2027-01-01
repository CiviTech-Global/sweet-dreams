# Before you open

The staff overview at `/admin` tracks the main switches. This is the full list.

## Supply the facts

| What                                                               | Where                                                      |
| ------------------------------------------------------------------ | ---------------------------------------------------------- |
| Address, phone, email, map position, directions, social links      | Admin, Store                                               |
| Opening hours, closed dates, time zone, currency                   | Admin, Store                                               |
| Sales tax rate and label. The starting 8% is only an example       | Admin, Store. Confirm with an accountant                   |
| Products, prices, sizes, stock, lead times, bake days              | Admin, Products                                            |
| **Ingredients and allergens of every product**                     | Admin, Products. The starting recipes are invented samples |
| Dietary labels                                                     | Admin, Products. None are set. Add one only with evidence  |
| Seasonal, gift and combination collections                         | Admin, Collections                                         |
| Your story, suppliers and the people                               | `src/app/(shop)/about/page.tsx`                            |
| Genuine reviews, used with permission, and the social gallery link | `src/app/(shop)/page.tsx`                                  |
| Privacy, terms, delivery and allergen pages. These are drafts      | `src/app/(shop)/legal/[doc]/page.tsx`. Have them reviewed  |
| Photographs of your own products                                   | Admin, Products                                            |

Find the placeholders left in the code with a search for `<Ph>`.

## Switch on ordering

1. In Admin, Store, set pickup, delivery zones with fees and minimums, notice time, daily cut-off, slot length and orders per slot. The sample zones use postcodes starting 100, 101 and 102.
2. Connect Stripe to take cards ([how](deployment.md#card-payments)). Without it customers can only collect and pay at the counter, because delivery needs payment in advance.
3. Connect email ([how](deployment.md#email)). Without it nobody is emailed. Orders, requests and messages still appear in the staff area, and the site never claims that an email was sent.
4. Place one test order of each kind, then tick **Accept online orders**.
5. When the samples are gone, turn off the preview setting. That removes the banner, lets search engines in and publishes product and shop data for them.

## Know the limits

- Custom cake requests are requests. Staff quote and agree the price themselves; nothing is charged.
- Refunds are made in the Stripe dashboard. Cancelling a paid order here returns the stock but does not move money.
- Collected newsletter addresses can be downloaded by an owner. Sending the newsletter needs a separate service.
- There are no customer accounts, discount codes, analytics or courier integrations.
- The product categories are fixed in `src/content/catalog.ts`. There is no screen for editing them.
