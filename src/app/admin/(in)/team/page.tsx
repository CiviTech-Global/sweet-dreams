import { asc } from 'drizzle-orm';
import { redirect } from 'next/navigation';
import { AddMember, Member } from '@/components/admin/team';
import { currentStaff } from '@/server/auth';
import { database } from '@/server/db';
import { users } from '@/server/schema';
export const metadata = { title: 'Team' };
export default async function Team() {
  const u = await currentStaff();
  if (u?.role !== 'owner') redirect('/admin');
  const list = await (
    await database()
  )
    .select({ id: users.id, name: users.name, email: users.email, role: users.role })
    .from(users)
    .orderBy(asc(users.createdAt));
  return (
    <>
      <h1>Team</h1>
      {list.map((m) => (
        <Member key={m.id} {...m} you={m.id === u.id} />
      ))}
      <AddMember />
    </>
  );
}
