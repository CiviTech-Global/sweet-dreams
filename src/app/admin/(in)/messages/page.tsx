import { count, desc } from 'drizzle-orm';
import { Handled } from '@/components/admin/actions';
import { currentStaff } from '@/server/auth';
import { database } from '@/server/db';
import { messages, subscribers } from '@/server/schema';
export const metadata = { title: 'Messages' };
export default async function Messages() {
  const db = await database(),
    [list, [n], u] = await Promise.all([
      db.select().from(messages).orderBy(messages.handled, desc(messages.createdAt)).limit(100),
      db.select({ n: count() }).from(subscribers),
      currentStaff(),
    ]);
  return (
    <>
      <h1>Messages</h1>
      {!list.length && <p>No messages yet.</p>}
      {list.map((m) => (
        <article className="panel" key={m.id}>
          <header className="row between">
            <h2>{m.topic}</h2>
            <Handled id={m.id} done={m.handled} />
          </header>
          <p>
            {m.name}, <a href={`mailto:${m.email}`}>{m.email}</a>, {m.createdAt.toISOString().slice(0, 10)}
          </p>
          <p className="pre">{m.body}</p>
        </article>
      ))}
      <section className="panel">
        <h2>Newsletter</h2>
        <p>{n?.n ?? 0} people have joined the list.</p>
        {u?.role === 'owner' && (
          <a className="btn soft sm" href="/api/admin/subscribers" download>
            Download the list
          </a>
        )}
      </section>
    </>
  );
}
