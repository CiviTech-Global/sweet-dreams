import { desc } from 'drizzle-orm';
import { InquiryActions } from '@/components/admin/actions';
import { database } from '@/server/db';
import { inquiries } from '@/server/schema';
export const metadata = { title: 'Custom requests' };
export default async function Inquiries() {
  const list = await (await database()).select().from(inquiries).orderBy(desc(inquiries.createdAt)).limit(100);
  return (
    <>
      <h1>Custom requests</h1>
      {!list.length && <p>No requests yet.</p>}
      {list.map((q) => (
        <article className="panel order" key={q.id}>
          <header>
            <h2>Request {q.number}</h2>
            <span className={`state ${q.status}`}>{q.status}</span>
            <b>
              {q.event}, {q.date}
            </b>
            <b>
              {q.guests} guests, budget {q.budget.toLowerCase()}
            </b>
          </header>
          <div className="two">
            <dl className="facts-list">
              {(
                [
                  ['Wants', q.product],
                  ['Flavours', q.flavours],
                  ['Design', q.design],
                  ['Also', q.extra],
                  ['From', `${q.name}, ${q.phone}, ${q.email}`],
                ] as const
              )
                .filter(([, v]) => v)
                .map(([k, v]) => (
                  <div key={k}>
                    <dt>{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
              {q.files.length > 0 && (
                <div>
                  <dt>Pictures</dt>
                  <dd className="row">
                    {q.files.map((f, i) => (
                      <a key={f} href={`/api/admin/files/${f}`} target="_blank">
                        <img src={`/api/admin/files/${f}`} alt={`Reference picture ${i + 1}`} width={120} />
                      </a>
                    ))}
                  </dd>
                </div>
              )}
            </dl>
            <InquiryActions id={q.id} status={q.status} note={q.staffNote} />
          </div>
        </article>
      ))}
    </>
  );
}
