import type { Metadata } from 'next';
import Link from 'next/link';
import { Ph } from '@/components/bits';
import { Pic } from '@/components/pic';
import { brand } from '@/content/brand';
import { shots } from '@/content/shots';
export const metadata: Metadata = {
  title: 'About us',
  description: `What ${brand.name} believes in, how we work and who does the baking.`,
  alternates: { canonical: '/about' },
};
export default function About() {
  return (
    <>
      <section className="about-hero wrap">
        <h1>
          Dessert is a small thing. <b>That is why it has to be good.</b>
        </h1>
        <div className="about-pic">
          <Pic photo={shots.about} sizes="(max-width: 900px) 92vw, 60vw" first quality={85} />
        </div>
        <p className="lead">
          {brand.name} puts a bakery, a candy shop and an ice cream parlour behind one door. Nobody should have to
          choose between a croissant, a caramel and a cone.
        </p>
      </section>
      <section className="section wrap story">
        <div>
          <h2>
            What we <b>believe</b>
          </h2>
        </div>
        <div className="prose">
          <p>
            A good dessert is a short holiday. It should taste of what it is made from, look like somebody cared, and be
            gone slightly too soon.
          </p>
          <p>
            We like the old methods because they work: slow dough, copper pans, small batches. We like new ideas for the
            same reason.
          </p>
        </div>
        <div>
          <h2>
            How we <b>got here</b>
          </h2>
        </div>
        <div className="prose">
          <p>
            <Ph>Your history goes here: the year you opened, who started it, and the first thing you sold.</Ph>
          </p>
          <p>
            <Ph>A moment worth telling: a family recipe, a first oven, a customer who came back every Saturday.</Ph>
          </p>
        </div>
      </section>
      <section className="craft dark">
        <div className="craft-pic">
          <Pic photo={shots.about2} sizes="(max-width: 900px) 100vw, 52vw" />
        </div>
        <div className="craft-text">
          <h2>
            What goes <b>in</b>
          </h2>
          <dl>
            <div>
              <dt>Plain ingredients</dt>
              <dd>Every product page lists what is in it. If you cannot find an answer there, ask us.</dd>
            </div>
            <div>
              <dt>Small batches</dt>
              <dd>Making less at a time means it is fresher when it reaches you.</dd>
            </div>
            <div>
              <dt>Suppliers</dt>
              <dd>
                <Ph>name the mills, dairies and growers you buy from</Ph>
              </dd>
            </div>
          </dl>
        </div>
      </section>
      <section className="section wrap">
        <div className="head">
          <h2>
            The people <b>with flour on them</b>
          </h2>
          <p>Real names and portraits belong here. We have not invented any.</p>
        </div>
        <ul className="people">
          {['Head baker', 'Chocolatier', 'Ice cream maker', 'Shop manager'].map((r) => (
            <li key={r}>
              <span className="portrait" role="img" aria-label="Portrait to come" />
              <h3>
                <Ph>name</Ph>
              </h3>
              <p>{r}</p>
            </li>
          ))}
        </ul>
      </section>
      <section className="section band">
        <div className="wrap narrow centre">
          <h2>
            Our side of <b>the counter</b>
          </h2>
          <p className="lead">
            Tell us if something was not right and we will put it right. Tell us what you are celebrating and we will
            make more of it. And please, ask for a taste.
          </p>
          <div className="row">
            <Link className="btn" href="/contact">
              Come and see us
            </Link>
            <Link className="btn line" href="/menu">
              Explore the menu
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
