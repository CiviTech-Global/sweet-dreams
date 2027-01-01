import { database } from '@/server/db';
import { json, Refusal, route } from '@/server/http';
import { inquirySchema } from '@/server/input';
import { send, toStaff } from '@/server/mail';
import { inquiries } from '@/server/schema';
import { savePicture } from '@/server/uploads';
export const POST = route({ limit: 6, maxBytes: 34_000_000 }, async (req) => {
  const form = await req.formData(),
    files = form.getAll('files').filter((f): f is File => f instanceof File && f.size > 0),
    data = inquirySchema.parse(Object.fromEntries([...form].filter(([k]) => k !== 'files')));
  if (files.length > 4) throw new Refusal(422, 'You can add up to 4 pictures.');
  const names: string[] = [];
  for (const f of files) names.push(await savePicture(f, 'inquiries', 2000));
  const [q] = await (
    await database()
  )
    .insert(inquiries)
    .values({ ...data, files: names })
    .returning({ number: inquiries.number });
  const body = `Request ${q!.number}\n${data.event}, ${data.date}, ${data.guests} guests\n${data.product}\n\n${data.design}`;
  const [emailed] = await Promise.all([
    send(
      data.email,
      `We have your request (${q!.number})`,
      `Thank you, ${data.name}. We will read this and reply with questions or a quotation. Nothing is booked or charged until you have agreed to it.\n\n${body}`,
    ),
    toStaff(`New custom request ${q!.number}`, body),
  ]);
  return json({ number: q!.number, emailed }, 201);
});
