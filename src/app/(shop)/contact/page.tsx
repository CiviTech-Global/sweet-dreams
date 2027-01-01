import type { Metadata } from 'next';
import Link from 'next/link';
import { Json, Or, Ph } from '@/components/bits';
import { OpenNow } from '@/components/clock';
import { ContactForm } from '@/components/contact-form';
import { MapBox } from '@/components/map';
import { Opening } from '@/components/opening';
import { shop } from '@/server/catalog';
import { openNow, shopNow, weekday } from '@/lib/schedule';
export const metadata: Metadata = {
  title: 'Contact and opening hours',
  description: 'Find the shop, check opening hours, send a message and read common questions.',
  alternates: { canonical: '/contact' },
};
export default async function Contact() {
  const { settings: s } = await shop(),
    t = s.store,
    where = [t.address, t.city, t.postcode, t.country].filter(Boolean).join(', '),
    o = s.ordering;
  const faq: [string, string][] = [
    [
      'Can I order ahead?',
      `Yes, up to ${o.maxDays} days ahead. Most things need about ${o.leadMinutes} minutes of notice. Made-to-order cakes say how many days they need on their own page, and orders after ${o.cutoff} count as the next day's.`,
    ],
    [
      'Do you deliver?',
      o.delivery && o.zones.length
        ? `To postcodes starting ${o.zones.flatMap((z) => z.prefixes).join(', ')}. Ice cream is collection only, so that it stays frozen.`
        : 'Not at the moment. You can collect any order from the shop.',
    ],
    [
      'I have an allergy. What can I eat?',
      'Every product lists its ingredients and allergens. Everything is made in the same kitchen, so we cannot promise that anything is free from traces. Please speak to us before ordering.',
    ],
    [
      'How does a custom cake work?',
      'Send a request with the date and your ideas. We reply with a quotation, and nothing is booked or charged until you accept it.',
    ],
    [
      'Can I change or cancel an order?',
      'Contact us as soon as you can and quote your order number. Our terms explain what is possible once baking has started.',
    ],
  ];
  return (
    <>
      <section className="wrap page-head contact-head">
        <h1>
          Come in, <b>it smells wonderful</b>
        </h1>
        <p className="lead">
          <OpenNow s={s} built={openNow(s)} />
          {s.sample && <Ph>based on sample hours</Ph>}
        </p>
      </section>
      <section className="wrap visit">
        <div className="visit-card">
          <h2>Visit</h2>
          <address>
            <Or value={t.address} ask="street address" />
            <br />
            <Or value={[t.city, t.postcode].filter(Boolean).join(' ')} ask="city and postcode" />
          </address>
          {where && (
            <a
              className="btn sm"
              href={`https://www.openstreetmap.org/search?query=${encodeURIComponent(where)}`}
              rel="noopener"
              target="_blank"
            >
              Get directions<span className="sr"> (opens in a new tab)</span>
            </a>
          )}
          <h3>Getting here</h3>
          <p>
            <Or value={t.directions} ask="nearest stop, parking and step-free access" />
          </p>
          <h3>Talk to us</h3>
          <p>
            {t.phone ? <a href={`tel:${t.phone.replace(/[^+\d]/g, '')}`}>{t.phone}</a> : <Ph>phone number</Ph>}
            <br />
            {t.email ? <a href={`mailto:${t.email}`}>{t.email}</a> : <Ph>email address</Ph>}
          </p>
          <p className="social">
            {t.social.length ? (
              t.social.map((x) => (
                <a key={x.url} href={x.url} rel="noopener">
                  {x.label}
                </a>
              ))
            ) : (
              <Ph>social media links</Ph>
            )}
          </p>
        </div>
        <div className="visit-card hours-card">
          <h2>Opening hours</h2>
          <Opening s={s} today={weekday(shopNow(s.timezone).date)} />
          {s.sample && (
            <p className="small">
              <Ph>sample hours</Ph>
            </p>
          )}
        </div>
        <MapBox lat={t.lat} lng={t.lng} />
      </section>
      <section className="section wrap ask">
        <div>
          <h2>
            Common <b>questions</b>
          </h2>
          <div className="faq">
            {faq.map(([q, a]) => (
              <details key={q}>
                <summary>{q}</summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </div>
        <div>
          <h2>
            Write <b>to us</b>
          </h2>
          <p className="quiet">
            For cakes and large orders, the <Link href="/custom-cakes">custom order form</Link> is quicker.
          </p>
          <ContactForm />
        </div>
      </section>
      <Json
        data={{
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: faq.map(([q, a]) => ({
            '@type': 'Question',
            name: q,
            acceptedAnswer: { '@type': 'Answer', text: a },
          })),
        }}
      />
    </>
  );
}
