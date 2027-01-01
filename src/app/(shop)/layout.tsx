import { Footer } from '@/components/footer';
import { Header } from '@/components/header';
import { Rise } from '@/components/rise';
import { Json } from '@/components/bits';
import { brand } from '@/content/brand';
import { DAYS } from '@/lib/shop';
import { shop } from '@/server/catalog';
import { env } from '@/server/env';
import { shopNow, weekday } from '@/lib/schedule';
export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  const { settings: s } = await shop(),
    st = s.store;
  // Search engines are told about the shop only once its real details have been entered.
  const business =
    !s.sample && st.address
      ? {
          '@context': 'https://schema.org',
          '@type': ['Bakery', 'IceCreamShop'],
          name: brand.name,
          url: env.SITE_URL,
          image: `${env.SITE_URL}/renders/family.jpg`,
          address: {
            '@type': 'PostalAddress',
            streetAddress: st.address,
            addressLocality: st.city,
            postalCode: st.postcode,
            addressCountry: st.country,
          },
          ...(st.phone ? { telephone: st.phone } : {}),
          ...(st.lat !== null && st.lng !== null
            ? { geo: { '@type': 'GeoCoordinates', latitude: st.lat, longitude: st.lng } }
            : {}),
          openingHoursSpecification: s.hours.flatMap((h, d) =>
            h ? [{ '@type': 'OpeningHoursSpecification', dayOfWeek: DAYS[d], opens: h.open, closes: h.close }] : [],
          ),
          sameAs: st.social.map((x) => x.url),
        }
      : { '@context': 'https://schema.org', '@type': 'WebSite', name: brand.name, url: env.SITE_URL };
  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <Header currency={s.currency} locale={s.locale} sample={s.sample} />
      <main id="main" tabIndex={-1}>
        {children}
      </main>
      <Footer s={s} today={weekday(shopNow(s.timezone).date)} />
      <Rise />
      <Json data={business} />
    </>
  );
}
