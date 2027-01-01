import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Inquiry } from '@/components/inquiry';
import { Pic } from '@/components/pic';
import { shots } from '@/content/shots';
import { shop } from '@/server/catalog';
export const metadata: Metadata = {
  title: 'Custom cakes and special orders',
  description:
    'Birthday, wedding and themed cakes, dessert tables and candy arrangements. Send a request and we reply with a quotation.',
  alternates: { canonical: '/custom-cakes' },
};
const steps = [
  ['Tell us about it', 'The date, the number of guests and what you picture. Rough ideas are fine.'],
  ['We reply with a quotation', 'We check the date, ask about anything unclear, and send a price.'],
  ['You say yes', 'Nothing is booked and nothing is charged until you accept.'],
  ['We make it', 'Collect it from the shop, or we agree a delivery with you.'],
] as const;
export default async function Custom() {
  const { settings: s } = await shop();
  return (
    <>
      <section className="cakes-hero">
        <div className="wrap">
          <div>
            <p className="script">For the big days</p>
            <h1>
              A cake that <b>knows your name</b>
            </h1>
            <p className="lead">
              Weddings, birthdays, anniversaries, office parties. If it deserves a cake, it deserves one made for it.
            </p>
            <a className="btn" href="#request">
              Send a request
            </a>
          </div>
          <div className="cakes-pics">
            <div className="tall">
              <Pic photo={shots.cakes} sizes="(max-width: 900px) 60vw, 30vw" first quality={85} />
            </div>
            <div className="low">
              <Pic photo={shots.cakes2} sizes="(max-width: 900px) 40vw, 20vw" first />
            </div>
          </div>
        </div>
      </section>
      <section className="section wrap">
        <h2 className="solo">
          How <b>it goes</b>
        </h2>
        <ol className="steps">
          {steps.map(([t, d]) => (
            <li key={t}>
              <h3>{t}</h3>
              <p>{d}</p>
            </li>
          ))}
        </ol>
      </section>
      <section className="section band" id="request">
        <div className="wrap narrow">
          <div className="head">
            <h2>
              Your <b>request</b>
            </h2>
            <p>It takes about three minutes. Everything can be changed later.</p>
          </div>
          <Suspense>
            <Inquiry currency={s.currency} />
          </Suspense>
        </div>
      </section>
    </>
  );
}
