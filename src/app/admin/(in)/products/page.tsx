import Link from 'next/link';
import { QuickStock } from '@/components/admin/actions';
import { fromPrice, money, rooms, depts } from '@/lib/shop';
import { currentStaff } from '@/server/auth';
import { shop } from '@/server/catalog';
export const metadata = { title: 'Products' };
export default async function Products() {
  const { products, categories, settings: s } = await shop(),
    owner = (await currentStaff())?.role === 'owner';
  return (
    <>
      <div className="row between">
        <h1>Products</h1>
        {owner && (
          <Link className="btn sm" href="/admin/products/new">
            Add a product
          </Link>
        )}
      </div>
      <p className="quiet">Change availability or stock here. It takes effect straight away.</p>
      {depts.map((d) => (
        <section key={d} className="panel">
          <h2>{rooms[d].name}</h2>
          <div className="table">
            <table>
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Category</th>
                  <th>From</th>
                  <th>Availability and stock</th>
                </tr>
              </thead>
              <tbody>
                {products
                  .filter((p) => p.dept === d)
                  .map((p) => (
                    <tr key={p.id}>
                      <td>{owner ? <Link href={`/admin/products/${p.id}`}>{p.name}</Link> : p.name}</td>
                      <td>{categories.find((c) => c.slug === p.category)?.name}</td>
                      <td>{money(fromPrice(p.variants), s.currency, s.locale)}</td>
                      <td>
                        <QuickStock id={p.id} name={p.name} availability={p.availability} stock={p.stock} />
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}
    </>
  );
}
