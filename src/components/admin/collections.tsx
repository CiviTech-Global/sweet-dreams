'use client';
import { useState } from 'react';
import type { Category, Collection, Dept } from '@/lib/types';
import { rooms } from '@/lib/shop';
import { Note } from './note';
import { useSave } from './use-save';
const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
export function CollectionForm({
  c,
  products,
  isNew = false,
}: {
  c: Collection;
  products: { slug: string; name: string; dept: Dept }[];
  isNew?: boolean;
}) {
  const s = useSave(),
    [v, set] = useState(c);
  return (
    <details className="panel">
      <summary>
        <b>{c.name || 'New collection'}</b>{' '}
        <span className="quiet">
          {isNew ? '' : `${c.kind}, ${c.products.length} products${c.active ? '' : ', hidden'}`}
        </span>
      </summary>
      <form
        className="form"
        onSubmit={(e) => {
          e.preventDefault();
          s.save('/api/admin/collections', 'PUT', { collection: v });
        }}
      >
        <div className="two">
          <div className="field">
            <label htmlFor={`n-${c.slug}`}>Name</label>
            <input
              id={`n-${c.slug}`}
              value={v.name}
              onChange={(e) => set({ ...v, name: e.target.value, slug: isNew ? slugify(e.target.value) : v.slug })}
            />
          </div>
          <div className="field">
            <label htmlFor={`k-${c.slug}`}>Shown as</label>
            <select
              id={`k-${c.slug}`}
              value={v.kind}
              onChange={(e) => set({ ...v, kind: e.target.value as Collection['kind'] })}
            >
              <option value="seasonal">Seasonal collection (home page)</option>
              <option value="gift">Gift collection (gifts page)</option>
              <option value="combination">Ice cream pairing</option>
            </select>
          </div>
        </div>
        <div className="field">
          <label htmlFor={`b-${c.slug}`}>Description</label>
          <textarea id={`b-${c.slug}`} value={v.blurb} onChange={(e) => set({ ...v, blurb: e.target.value })} />
        </div>
        <label className="check">
          <input type="checkbox" checked={v.active} onChange={(e) => set({ ...v, active: e.target.checked })} />
          Show on the site
        </label>
        <div className="field">
          <span className="label">Products</span>
          <div className="ticks">
            {products.map((p) => (
              <label className="check" key={p.slug}>
                <input
                  type="checkbox"
                  checked={v.products.includes(p.slug)}
                  onChange={() =>
                    set({
                      ...v,
                      products: v.products.includes(p.slug)
                        ? v.products.filter((x) => x !== p.slug)
                        : [...v.products, p.slug],
                    })
                  }
                />
                {p.name}
              </label>
            ))}
          </div>
        </div>
        <div className="field">
          <label htmlFor={`p-${c.slug}`}>Picture</label>
          {v.photo && <img src={v.photo.src} alt="" width={180} />}
          <input
            id={`p-${c.slug}`}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              const d = new FormData();
              d.set('file', f);
              const r = await s.save('/api/admin/pictures', 'POST', d);
              if (r) set({ ...v, photo: { src: r.src, alt: v.name } });
            }}
          />
        </div>
        <Note {...s} />
        <div>
          <button className="btn sm" disabled={s.busy}>
            Save collection
          </button>
        </div>
      </form>
    </details>
  );
}
export function CategoryForm({ c, isNew = false }: { c: Category; isNew?: boolean }) {
  const s = useSave(),
    [v, set] = useState(c);
  return (
    <form
      className="line-edit"
      onSubmit={(e) => {
        e.preventDefault();
        s.save('/api/admin/collections', 'PUT', { category: v });
      }}
    >
      <div className="field">
        <label htmlFor={`cn-${c.slug}`}>{isNew ? 'New category' : rooms[c.dept].nav}</label>
        <input
          id={`cn-${c.slug}`}
          value={v.name}
          onChange={(e) => set({ ...v, name: e.target.value, slug: isNew ? slugify(e.target.value) : v.slug })}
        />
      </div>
      {isNew && (
        <div className="field">
          <label htmlFor="cd">Room</label>
          <select id="cd" value={v.dept} onChange={(e) => set({ ...v, dept: e.target.value as Dept })}>
            {Object.entries(rooms).map(([k, r]) => (
              <option key={k} value={k}>
                {r.nav}
              </option>
            ))}
          </select>
        </div>
      )}
      <div className="field">
        <label htmlFor={`cs-${c.slug}`}>Position</label>
        <input
          id={`cs-${c.slug}`}
          type="number"
          min={0}
          value={v.sort}
          onChange={(e) => set({ ...v, sort: Number(e.target.value) })}
        />
      </div>
      <button className="btn soft sm" disabled={s.busy}>
        Save
      </button>
      {s.note && <small role="status">{s.note}</small>}
    </form>
  );
}
