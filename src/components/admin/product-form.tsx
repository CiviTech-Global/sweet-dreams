'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ALLERGENS, DAYS, rooms } from '@/lib/shop';
import type { Category, Product } from '@/lib/types';
import { Note } from './note';
import { useSave } from './use-save';

const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
const fresh: Omit<Product, 'id'> = {
  slug: '',
  name: '',
  dept: 'bakery',
  category: '',
  short: '',
  description: '',
  ingredients: '',
  allergens: [],
  dietary: [],
  photos: [],
  variants: [{ id: 'one', name: 'One', price: 0 }],
  options: [],
  availability: 'hidden',
  stock: null,
  leadDays: 0,
  pickupOnly: false,
  bakeDays: [],
  bestseller: false,
  isNew: true,
  signature: false,
  season: null,
  flavour: false,
  tint: null,
  notes: [],
  sort: 500,
};
export function ProductForm({
  product,
  categories,
  currency,
}: {
  product?: Product;
  categories: Category[];
  currency: string;
}) {
  const s = useSave(),
    router = useRouter(),
    [p, set] = useState<Omit<Product, 'id'>>(product ?? fresh),
    [options, setOptions] = useState(JSON.stringify(p.options, null, 2)),
    [bad, setBad] = useState(''),
    [sure, ask] = useState(false),
    put = (x: Partial<Product>) => set({ ...p, ...x });
  const text = (k: 'name' | 'short' | 'slug', label: string, hint?: string) => (
    <div className="field">
      <label htmlFor={k}>{label}</label>
      <input
        id={k}
        value={p[k]}
        onChange={(e) =>
          put(
            k === 'name' && !product
              ? { name: e.target.value, slug: slugify(e.target.value) }
              : { [k]: e.target.value },
          )
        }
      />
      {hint && <span className="hint">{hint}</span>}
    </div>
  );
  const area = (k: 'description' | 'ingredients', label: string) => (
    <div className="field">
      <label htmlFor={k}>{label}</label>
      <textarea id={k} rows={4} value={p[k]} onChange={(e) => put({ [k]: e.target.value })} />
    </div>
  );
  const tick = (k: 'bestseller' | 'isNew' | 'signature' | 'flavour' | 'pickupOnly', label: string) => (
    <label className="check">
      <input type="checkbox" checked={p[k]} onChange={(e) => put({ [k]: e.target.checked })} />
      {label}
    </label>
  );
  const toggle = <T,>(l: T[], v: T) => (l.includes(v) ? l.filter((x) => x !== v) : [...l, v]);
  return (
    <form
      className="form admin-form"
      onSubmit={async (e) => {
        e.preventDefault();
        let o: Product['options'];
        try {
          o = JSON.parse(options);
          setBad('');
        } catch {
          setBad('The options are not valid JSON.');
          return;
        }
        const {
            slug,
            name,
            dept,
            category,
            short,
            description,
            ingredients,
            allergens,
            dietary,
            photos,
            variants,
            availability,
            stock,
            leadDays,
            pickupOnly,
            bakeDays,
            bestseller,
            isNew,
            signature,
            season,
            flavour,
            tint,
            notes,
            sort,
          } = p,
          body = {
            slug,
            name,
            dept,
            category,
            short,
            description,
            ingredients,
            allergens,
            dietary: dietary.filter((d) => d.label || d.evidence),
            photos,
            variants,
            options: o,
            availability,
            stock,
            leadDays,
            pickupOnly,
            bakeDays,
            bestseller,
            isNew,
            signature,
            season,
            flavour,
            tint,
            notes,
            sort,
          };
        const r = await s.save(
          product ? `/api/admin/products/${product.id}` : '/api/admin/products',
          product ? 'PUT' : 'POST',
          body,
        );
        if (r && !product) router.push(`/admin/products/${r.id}`);
      }}
    >
      <fieldset className="panel">
        <legend>Basics</legend>
        <div className="two">
          {text('name', 'Name')}
          {text('slug', 'Web address', '/products/…')}
        </div>
        <div className="two">
          <div className="field">
            <label htmlFor="dept">Room</label>
            <select
              id="dept"
              value={p.dept}
              onChange={(e) => put({ dept: e.target.value as Product['dept'], category: '' })}
            >
              {Object.entries(rooms).map(([v, r]) => (
                <option key={v} value={v}>
                  {r.nav}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="category">Category</label>
            <select id="category" value={p.category} required onChange={(e) => put({ category: e.target.value })}>
              <option value="" disabled>
                Choose
              </option>
              {categories
                .filter((c) => c.dept === p.dept)
                .map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.name}
                  </option>
                ))}
            </select>
          </div>
        </div>
        {text('short', 'Short description', 'Shown on cards and in search results.')}
        {area('description', 'Full description')}
      </fieldset>
      <fieldset className="panel">
        <legend>Sizes and prices, in {currency}</legend>
        {p.variants.map((v, i) => (
          <div className="line-edit" key={i}>
            <div className="field">
              <label htmlFor={`v${i}`}>Size</label>
              <input
                id={`v${i}`}
                value={v.name}
                onChange={(e) =>
                  put({
                    variants: p.variants.map((x, n) =>
                      n === i
                        ? {
                            ...x,
                            name: e.target.value,
                            id: product?.variants.some((y) => y.id === x.id) ? x.id : slugify(e.target.value) || 'size',
                          }
                        : x,
                    ),
                  })
                }
              />
            </div>
            <div className="field">
              <label htmlFor={`c${i}`}>Price</label>
              <input
                id={`c${i}`}
                type="number"
                step="0.01"
                min="0"
                value={v.price / 100}
                onChange={(e) =>
                  put({
                    variants: p.variants.map((x, n) =>
                      n === i ? { ...x, price: Math.round(Number(e.target.value) * 100) } : x,
                    ),
                  })
                }
              />
            </div>
            <button
              type="button"
              className="link"
              disabled={p.variants.length < 2}
              onClick={() => put({ variants: p.variants.filter((_, n) => n !== i) })}
            >
              Remove
            </button>
          </div>
        ))}
        <div>
          <button
            type="button"
            className="btn soft sm"
            onClick={() =>
              put({ variants: [...p.variants, { id: `size-${p.variants.length + 1}`, name: '', price: 0 }] })
            }
          >
            Add a size
          </button>
        </div>
      </fieldset>
      <fieldset className="panel">
        <legend>Ingredients and allergens</legend>
        {area('ingredients', 'Ingredients')}
        <div className="field">
          <span className="label">Contains</span>
          <div className="ticks">
            {ALLERGENS.map((a) => (
              <label className="check" key={a}>
                <input
                  type="checkbox"
                  checked={p.allergens.includes(a)}
                  onChange={() => put({ allergens: toggle(p.allergens, a) })}
                />
                {a}
              </label>
            ))}
          </div>
        </div>
        <div className="field">
          <span className="label">Dietary labels</span>
          <span className="hint">
            A label such as “Vegan” appears only with a note of what supports it: a checked recipe, a supplier statement
            or a certificate.
          </span>
          {p.dietary.map((d, i) => (
            <div className="line-edit" key={i}>
              <div className="field">
                <label htmlFor={`d${i}`}>Label</label>
                <input
                  id={`d${i}`}
                  value={d.label}
                  onChange={(e) =>
                    put({ dietary: p.dietary.map((x, n) => (n === i ? { ...x, label: e.target.value } : x)) })
                  }
                />
              </div>
              <div className="field">
                <label htmlFor={`e${i}`}>What supports it</label>
                <input
                  id={`e${i}`}
                  value={d.evidence}
                  onChange={(e) =>
                    put({ dietary: p.dietary.map((x, n) => (n === i ? { ...x, evidence: e.target.value } : x)) })
                  }
                />
              </div>
              <button
                type="button"
                className="link"
                onClick={() => put({ dietary: p.dietary.filter((_, n) => n !== i) })}
              >
                Remove
              </button>
            </div>
          ))}
          <div>
            <button
              type="button"
              className="btn soft sm"
              onClick={() => put({ dietary: [...p.dietary, { label: '', evidence: '' }] })}
            >
              Add a label
            </button>
          </div>
        </div>
      </fieldset>
      <fieldset className="panel">
        <legend>Pictures</legend>
        <div className="pics-edit">
          {p.photos.map((x, i) => (
            <div key={x.src}>
              <img src={x.src} alt="" width={140} height={105} />
              <div className="field">
                <label htmlFor={`alt${i}`}>What it shows</label>
                <input
                  id={`alt${i}`}
                  value={x.alt}
                  onChange={(e) =>
                    put({ photos: p.photos.map((y, n) => (n === i ? { ...y, alt: e.target.value } : y)) })
                  }
                />
              </div>
              <div className="row">
                {i > 0 && (
                  <button
                    type="button"
                    className="link"
                    onClick={() => put({ photos: [x, ...p.photos.filter((_, n) => n !== i)] })}
                  >
                    Use first
                  </button>
                )}
                <button
                  type="button"
                  className="link"
                  onClick={() => put({ photos: p.photos.filter((_, n) => n !== i) })}
                >
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>
        <div className="field">
          <label htmlFor="pic">Add a picture</label>
          <input
            id="pic"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              const d = new FormData();
              d.set('file', f);
              const r = await s.save('/api/admin/pictures', 'POST', d);
              if (r) put({ photos: [...p.photos, { src: r.src, alt: p.name }] });
              e.target.value = '';
            }}
          />
        </div>
      </fieldset>
      <fieldset className="panel">
        <legend>Availability</legend>
        <div className="two">
          <div className="field">
            <label htmlFor="av">Status</label>
            <select
              id="av"
              value={p.availability}
              onChange={(e) => put({ availability: e.target.value as Product['availability'] })}
            >
              <option value="available">Available</option>
              <option value="preorder">Pre-order</option>
              <option value="soldout">Sold out</option>
              <option value="hidden">Hidden</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="stock">Stock</label>
            <input
              id="stock"
              type="number"
              min={0}
              value={p.stock ?? ''}
              onChange={(e) => put({ stock: e.target.value === '' ? null : Number(e.target.value) })}
            />
            <span className="hint">Leave empty for no limit.</span>
          </div>
          <div className="field">
            <label htmlFor="lead">Days of notice</label>
            <input
              id="lead"
              type="number"
              min={0}
              max={60}
              value={p.leadDays}
              onChange={(e) => put({ leadDays: Number(e.target.value) })}
            />
          </div>
        </div>
        <div className="field">
          <span className="label">Baked on</span>
          <div className="ticks">
            {DAYS.map((d, i) => (
              <label className="check" key={d}>
                <input
                  type="checkbox"
                  checked={p.bakeDays.includes(i)}
                  onChange={() => put({ bakeDays: toggle(p.bakeDays, i).sort() })}
                />
                {d}
              </label>
            ))}
          </div>
          <span className="hint">None ticked means every open day.</span>
        </div>
        {tick('pickupOnly', 'Collection only')}
      </fieldset>
      <fieldset className="panel">
        <legend>Where it appears</legend>
        <div className="ticks">
          {tick('bestseller', 'Bestseller')}
          {tick('isNew', 'New')}
          {tick('signature', 'Signature')}
          {tick('flavour', 'In the ice cream counter')}
        </div>
        <div className="two">
          <div className="field">
            <label htmlFor="season">Season</label>
            <input
              id="season"
              value={p.season ?? ''}
              placeholder="Winter"
              onChange={(e) => put({ season: e.target.value || null })}
            />
          </div>
          <div className="field">
            <label htmlFor="sort">Position</label>
            <input
              id="sort"
              type="number"
              min={0}
              value={p.sort}
              onChange={(e) => put({ sort: Number(e.target.value) })}
            />
          </div>
        </div>
        <details>
          <summary>Options customers can choose (advanced)</summary>
          <div className="field">
            <label htmlFor="opts">Options as JSON</label>
            <textarea
              id="opts"
              rows={10}
              value={options}
              onChange={(e) => setOptions(e.target.value)}
              spellCheck={false}
              className="code"
            />
            <span className="hint">Kinds: choice, text and assortment. See docs/architecture.md.</span>
          </div>
        </details>
      </fieldset>
      {bad && (
        <p className="notice bad" role="alert">
          {bad}
        </p>
      )}
      <Note {...s} />
      <div className="row">
        <button className="btn" disabled={s.busy}>
          {s.busy ? 'Saving…' : 'Save product'}
        </button>
        {product &&
          (sure ? (
            <>
              <button
                type="button"
                className="btn soft"
                onClick={async () => {
                  if (await s.save(`/api/admin/products/${product.id}`, 'DELETE')) router.push('/admin/products');
                }}
              >
                Yes, delete it for good
              </button>
              <button type="button" className="link" onClick={() => ask(false)}>
                Keep it
              </button>
            </>
          ) : (
            <button type="button" className="link" onClick={() => ask(true)}>
              Delete
            </button>
          ))}
      </div>
    </form>
  );
}
