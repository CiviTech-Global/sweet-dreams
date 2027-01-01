'use client';
import { useState } from 'react';
import { Field } from '@/components/form';
import { Note } from './note';
import { useSave } from './use-save';

export function AddMember() {
  const s = useSave();
  return (
    <form
      className="panel"
      noValidate
      onSubmit={async (e) => {
        e.preventDefault();
        const f = e.currentTarget;
        if (await s.save('/api/admin/team', 'POST', Object.fromEntries(new FormData(f)))) f.reset();
      }}
    >
      <h2>Add someone</h2>
      <div className="two">
        <Field name="name" label="Name" errors={s.fields} autoComplete="off" />
        <Field name="email" label="Email" type="email" errors={s.fields} autoComplete="off" />
        <Field
          as="select"
          name="role"
          label="Role"
          errors={s.fields}
          hint="Staff handle orders, requests and stock. Owners can change everything."
        >
          <option value="staff">Staff</option>
          <option value="owner">Owner</option>
        </Field>
        <Field
          name="password"
          label="First password"
          type="password"
          errors={s.fields}
          autoComplete="new-password"
          hint="At least 12 characters. Give it to them in person."
        />
      </div>
      <Note note={s.note} bad={s.bad} fields={{}} />
      <div>
        <button className="btn" disabled={s.busy}>
          Add to the team
        </button>
      </div>
    </form>
  );
}
export function Member({
  id,
  name,
  email,
  role,
  you,
}: {
  id: string;
  name: string;
  email: string;
  role: string;
  you: boolean;
}) {
  const s = useSave(),
    [sure, ask] = useState(false);
  return (
    <article className="panel">
      <header className="row between">
        <h2>
          {name}
          {you && ' (you)'}
        </h2>
        <span className="state">{role}</span>
      </header>
      <p>{email}</p>
      <form
        className="row"
        noValidate
        onSubmit={async (e) => {
          e.preventDefault();
          const f = e.currentTarget;
          if (await s.save(`/api/admin/team/${id}`, 'PATCH', Object.fromEntries(new FormData(f)))) f.reset();
        }}
      >
        <div className="field">
          <label htmlFor={`p-${id}`}>New password</label>
          <input id={`p-${id}`} name="password" type="password" autoComplete="new-password" />
        </div>
        <button className="btn soft sm" disabled={s.busy}>
          Change password
        </button>
        {!you &&
          (sure ? (
            <button
              type="button"
              className="btn sm"
              disabled={s.busy}
              onClick={() => s.save(`/api/admin/team/${id}`, 'DELETE')}
            >
              Yes, remove {name}
            </button>
          ) : (
            <button type="button" className="link" onClick={() => ask(true)}>
              Remove
            </button>
          ))}
      </form>
      <p className="small quiet">Changing a password signs that person out everywhere.</p>
      <Note {...s} />
    </article>
  );
}
