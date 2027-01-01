import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Ph } from '@/components/bits';
import { ALLERGENS } from '@/lib/shop';
type Doc = { title: string; intro: string; parts: [string, string, string?][] };
/** What the software really does is stated. What only the business can decide is left as a marked placeholder. */
const docs: Record<string, Doc> = {
  privacy: {
    title: 'Privacy',
    intro: 'What this website stores, and why.',
    parts: [
      [
        'Orders',
        'We store your name, email, phone number, order and, for deliveries, your address, so that we can make and hand over what you ordered.',
        'how long orders are kept',
      ],
      [
        'Requests and messages',
        "Custom order requests, the pictures you attach and contact messages are stored for the shop's staff only. Location data inside pictures is removed.",
        'how long they are kept',
      ],
      ['Newsletter', 'If you join, we store your email address and the date you agreed.', 'how to leave the list'],
      ['Card payments', "Card payments are taken on Stripe's own page. Card numbers never reach this website."],
      [
        'This browser',
        'Your basket is saved in your own browser. Staff who sign in get one cookie. There is no advertising or visitor tracking.',
      ],
      [
        'Your rights',
        'You can ask to see, correct or delete what we hold about you.',
        'contact details, and the law that applies',
      ],
    ],
  },
  terms: {
    title: 'Terms of sale',
    intro: 'The rules for ordering from us.',
    parts: [
      ['Who you are buying from', '', 'registered business name, address and registration number'],
      [
        'Ordering',
        'An order is placed when this website shows you an order number. The price is the one shown at checkout.',
      ],
      [
        'Custom orders',
        'A request is not an order. We send a quotation, and an agreement begins only when you accept it.',
        'deposit and payment terms',
      ],
      ['Changes and cancellation', '', 'how late an order can be changed or cancelled, and what is refunded'],
      ['Pictures', 'Photographs show the style of a product. Handmade things vary.'],
    ],
  },
  delivery: {
    title: 'Delivery and returns',
    intro: 'How orders reach you, and what happens if something is wrong.',
    parts: [
      [
        'Collection',
        'Choose a time at checkout. Your order is held at the counter.',
        'how long an uncollected order is kept',
      ],
      [
        'Delivery',
        'The areas, fees and minimum orders are shown at checkout when you enter a postcode.',
        'what happens if nobody is home',
      ],
      ['If something is wrong', '', 'how to report a problem, and how refunds work for fresh food'],
    ],
  },
  allergens: {
    title: 'Allergens',
    intro: 'Please read this if you, or someone you are buying for, has an allergy or intolerance.',
    parts: [
      [
        'One kitchen',
        `Everything is made in the same kitchen, which handles ${ALLERGENS.join(', ').toLowerCase()}. We cannot promise that any product is free from traces.`,
        'confirm the full list for your kitchen',
      ],
      [
        'On each product',
        'Ingredients and allergens are listed on every product page. Labels such as “vegan” appear only when the shop has recorded what supports them.',
      ],
      ['Before you order', 'If an allergy is severe, speak to us first.', 'phone number for allergy questions'],
    ],
  },
};
type P = { params: Promise<{ doc: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const d = (await params).doc,
    x = Object.hasOwn(docs, d) ? docs[d] : null;
  return x ? { title: x.title, description: x.intro, alternates: { canonical: `/legal/${d}` } } : {};
}
export default async function Legal({ params }: P) {
  const d = (await params).doc,
    x = Object.hasOwn(docs, d) ? docs[d]! : notFound();
  return (
    <article className="wrap section tight narrow prose">
      <h1>{x.title}</h1>
      <p className="lead">{x.intro}</p>
      <p className="notice">
        Draft. A business owner, and where needed a lawyer, must complete and approve this page before launch.
      </p>
      {x.parts.map(([t, b, ask]) => (
        <section key={t}>
          <h2>{t}</h2>
          {b && <p>{b}</p>}
          {ask && (
            <p>
              <Ph>{ask}</Ph>
            </p>
          )}
        </section>
      ))}
    </article>
  );
}
