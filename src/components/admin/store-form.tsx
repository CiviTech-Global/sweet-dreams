'use client';
import { useState } from 'react';
import { DAYS } from '@/lib/shop';
import type { Settings } from '@/lib/types';
import { Note } from './note';
import { useSave } from './use-save';
const list = (s: string) =>
  s
    .split(/[\n,]/)
    .map((x) => x.trim())
    .filter(Boolean);
export function StoreForm({ settings, cards, mail }: { settings: Settings; cards: boolean; mail: boolean }) {
  const s = useSave(),
    [v, set] = useState(settings),
    [closures, close] = useState(settings.closures.join('\n')),
    st = v.store,
    o = v.ordering,
    store = (x: Partial<Settings['store']>) => set({ ...v, store: { ...st, ...x } }),
    ord = (x: Partial<Settings['ordering']>) => set({ ...v, ordering: { ...o, ...x } }),
    num = (e: { target: { value: string } }) => Number(e.target.value),
    coord = (x: string) => (x.trim() === '' ? null : Number(x));
  const T = (
    id: keyof Settings['store'] & ('address' | 'city' | 'postcode' | 'country' | 'phone' | 'email'),
    label: string,
  ) => (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input id={id} value={st[id]} onChange={(e) => store({ [id]: e.target.value })} />
    </div>
  );
  const N = (id: 'leadMinutes' | 'maxDays' | 'slotMinutes' | 'slotCapacity', label: string) => (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input id={id} type="number" min={0} value={o[id]} onChange={(e) => ord({ [id]: num(e) })} />
    </div>
  );
  return (
    <form
      className="form admin-form"
      onSubmit={(e) => {
        e.preventDefault();
        s.save('/api/admin/settings', 'PUT', {
          ...v,
          closures: list(closures),
          store: { ...st, social: st.social.filter((x) => x.label || x.url) },
          ordering: {
            ...o,
            zones: o.zones.map((z) => ({ ...z, prefixes: z.prefixes.map((p) => p.trim()).filter(Boolean) })),
          },
        });
      }}
    >
      <fieldset className="panel">
        <legend>Going live</legend>
        <label className="check">
          <input type="checkbox" checked={o.open} onChange={(e) => ord({ open: e.target.checked })} />
          <span>
            <b>Accept online orders.</b> Customers can place real orders, which appear under Orders.
          </span>
        </label>
        <label className="check">
          <input type="checkbox" checked={v.sample} onChange={(e) => set({ ...v, sample: e.target.checked })} />
          <span>
            <b>Show the preview notice.</b> Turn this off once products, prices, recipes and shop details are real.
            Search engines are kept away until then.
          </span>
        </label>
        <label className="check">
          <input type="checkbox" checked={o.payAtCounter} onChange={(e) => ord({ payAtCounter: e.target.checked })} />
          <span>Let customers pay at the counter when they collect.</span>
        </label>
        <p className="small quiet">
          Card payments:{' '}
          {cards ? 'connected through Stripe.' : 'not connected. Add the Stripe keys to the server to enable them.'}{' '}
          Email: {mail ? 'connected.' : 'not connected, so no confirmations are sent.'}
        </p>
      </fieldset>
      <fieldset className="panel">
        <legend>Shop details</legend>
        <div className="two">
          {T('address', 'Street address')}
          {T('city', 'City')}
          {T('postcode', 'Postcode')}
          {T('country', 'Country')}
          {T('phone', 'Phone')}
          {T('email', 'Email')}
        </div>
        <div className="two">
          <div className="field">
            <label htmlFor="lat">Latitude</label>
            <input
              id="lat"
              type="number"
              step="any"
              value={st.lat ?? ''}
              onChange={(e) => store({ lat: coord(e.target.value) })}
            />
          </div>
          <div className="field">
            <label htmlFor="lng">Longitude</label>
            <input
              id="lng"
              type="number"
              step="any"
              value={st.lng ?? ''}
              onChange={(e) => store({ lng: coord(e.target.value) })}
            />
          </div>
        </div>
        <div className="field">
          <label htmlFor="dir">How to get here</label>
          <textarea id="dir" value={st.directions} onChange={(e) => store({ directions: e.target.value })} />
        </div>
        <div className="field">
          <span className="label">Social media</span>
          {st.social.map((x, i) => (
            <div className="line-edit" key={i}>
              <div className="field">
                <label htmlFor={`sl${i}`}>Name</label>
                <input
                  id={`sl${i}`}
                  value={x.label}
                  onChange={(e) =>
                    store({ social: st.social.map((y, n) => (n === i ? { ...y, label: e.target.value } : y)) })
                  }
                />
              </div>
              <div className="field">
                <label htmlFor={`su${i}`}>Link</label>
                <input
                  id={`su${i}`}
                  type="url"
                  value={x.url}
                  onChange={(e) =>
                    store({ social: st.social.map((y, n) => (n === i ? { ...y, url: e.target.value } : y)) })
                  }
                />
              </div>
              <button
                type="button"
                className="link"
                onClick={() => store({ social: st.social.filter((_, n) => n !== i) })}
              >
                Remove
              </button>
            </div>
          ))}
          <div>
            <button
              type="button"
              className="btn soft sm"
              onClick={() => store({ social: [...st.social, { label: '', url: '' }] })}
            >
              Add a link
            </button>
          </div>
        </div>
      </fieldset>
      <fieldset className="panel">
        <legend>Opening hours</legend>
        {[1, 2, 3, 4, 5, 6, 0].map((d) => {
          const h = v.hours[d] ?? null,
            put = (x: Settings['hours'][number]) => set({ ...v, hours: v.hours.map((y, n) => (n === d ? x : y)) });
          return (
            <div className="hours-edit" key={d}>
              <label className="check">
                <input
                  type="checkbox"
                  checked={Boolean(h)}
                  onChange={(e) => put(e.target.checked ? { open: '09:00', close: '18:00' } : null)}
                />
                {DAYS[d]}
              </label>
              {h ? (
                <>
                  <input
                    type="time"
                    aria-label={`${DAYS[d]} opens`}
                    value={h.open}
                    onChange={(e) => put({ ...h, open: e.target.value })}
                  />
                  <input
                    type="time"
                    aria-label={`${DAYS[d]} closes`}
                    value={h.close}
                    onChange={(e) => put({ ...h, close: e.target.value })}
                  />
                </>
              ) : (
                <span>Closed</span>
              )}
            </div>
          );
        })}
        <div className="two">
          <div className="field">
            <label htmlFor="closures">Extra closed dates</label>
            <textarea id="closures" value={closures} onChange={(e) => close(e.target.value)} placeholder="2027-12-25" />
            <span className="hint">One date per line, year first.</span>
          </div>
          <div className="field">
            <label htmlFor="tz">Time zone</label>
            <input id="tz" value={v.timezone} onChange={(e) => set({ ...v, timezone: e.target.value })} />
            <span className="hint">Such as Europe/Paris.</span>
          </div>
        </div>
      </fieldset>
      <fieldset className="panel">
        <legend>Ordering</legend>
        <div className="two">
          {N('leadMinutes', 'Notice needed, in minutes')}
          <div className="field">
            <label htmlFor="cut">Daily cut-off for made-to-order</label>
            <input id="cut" type="time" value={o.cutoff} onChange={(e) => ord({ cutoff: e.target.value })} />
          </div>
          {N('maxDays', 'How many days ahead')}
          {N('slotMinutes', 'Length of a time slot, in minutes')}
          {N('slotCapacity', 'Orders per time slot')}
        </div>
        <label className="check">
          <input type="checkbox" checked={o.pickup} onChange={(e) => ord({ pickup: e.target.checked })} />
          Offer collection
        </label>
        <label className="check">
          <input type="checkbox" checked={o.delivery} onChange={(e) => ord({ delivery: e.target.checked })} />
          Offer local delivery
        </label>
        <div className="field">
          <span className="label">Delivery zones</span>
          {o.zones.map((z, i) => {
            const put = (x: Partial<typeof z>) => ord({ zones: o.zones.map((y, n) => (n === i ? { ...y, ...x } : y)) });
            return (
              <div className="line-edit four" key={z.id}>
                <div className="field">
                  <label htmlFor={`zn${i}`}>Name</label>
                  <input id={`zn${i}`} value={z.name} onChange={(e) => put({ name: e.target.value })} />
                </div>
                <div className="field">
                  <label htmlFor={`zp${i}`}>Postcodes starting with</label>
                  <input
                    id={`zp${i}`}
                    value={z.prefixes.join(',')}
                    onChange={(e) => put({ prefixes: e.target.value.split(',') })}
                  />
                </div>
                <div className="field">
                  <label htmlFor={`zf${i}`}>Fee</label>
                  <input
                    id={`zf${i}`}
                    type="number"
                    step="0.01"
                    min={0}
                    value={z.fee / 100}
                    onChange={(e) => put({ fee: Math.round(num(e) * 100) })}
                  />
                </div>
                <div className="field">
                  <label htmlFor={`zm${i}`}>Minimum order</label>
                  <input
                    id={`zm${i}`}
                    type="number"
                    step="0.01"
                    min={0}
                    value={z.minimum / 100}
                    onChange={(e) => put({ minimum: Math.round(num(e) * 100) })}
                  />
                </div>
                <button
                  type="button"
                  className="link"
                  onClick={() => ord({ zones: o.zones.filter((_, n) => n !== i) })}
                >
                  Remove
                </button>
              </div>
            );
          })}
          <div>
            <button
              type="button"
              className="btn soft sm"
              onClick={() =>
                ord({ zones: [...o.zones, { id: crypto.randomUUID(), name: '', prefixes: [], fee: 0, minimum: 0 }] })
              }
            >
              Add a zone
            </button>
          </div>
        </div>
      </fieldset>
      <fieldset className="panel">
        <legend>Money</legend>
        <div className="two">
          <div className="field">
            <label htmlFor="cur">Currency code</label>
            <input
              id="cur"
              value={v.currency}
              maxLength={3}
              onChange={(e) => set({ ...v, currency: e.target.value.toUpperCase() })}
            />
          </div>
          <div className="field">
            <label htmlFor="taxl">Tax name</label>
            <input
              id="taxl"
              value={v.tax.label}
              onChange={(e) => set({ ...v, tax: { ...v.tax, label: e.target.value } })}
            />
          </div>
          <div className="field">
            <label htmlFor="taxr">Tax rate, percent</label>
            <input
              id="taxr"
              type="number"
              step="0.01"
              min={0}
              value={v.tax.bps / 100}
              onChange={(e) => set({ ...v, tax: { ...v.tax, bps: Math.round(num(e) * 100) } })}
            />
          </div>
          <div className="field">
            <label htmlFor="pack">Packaging fee per order</label>
            <input
              id="pack"
              type="number"
              step="0.01"
              min={0}
              value={o.packagingFee / 100}
              onChange={(e) => ord({ packagingFee: Math.round(num(e) * 100) })}
            />
          </div>
        </div>
      </fieldset>
      <Note {...s} />
      <div>
        <button className="btn" disabled={s.busy}>
          {s.busy ? 'Saving…' : 'Save store settings'}
        </button>
      </div>
    </form>
  );
}
