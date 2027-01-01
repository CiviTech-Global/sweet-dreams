import { redirect } from 'next/navigation';
import { CategoryForm, CollectionForm } from '@/components/admin/collections';
import { currentStaff } from '@/server/auth';
import { shop } from '@/server/catalog';
export const metadata = { title: 'Collections and categories' };
export default async function Collections() {
  if ((await currentStaff())?.role !== 'owner') redirect('/admin');
  const { products, categories, collections } = await shop(),
    list = products.map(({ slug, name, dept }) => ({ slug, name, dept }));
  return (
    <>
      <h1>Collections</h1>
      {collections.map((c) => (
        <CollectionForm key={c.slug} c={c} products={list} />
      ))}
      <CollectionForm
        key={`new-${collections.length}`}
        isNew
        c={{ slug: '', name: '', blurb: '', kind: 'seasonal', photo: null, products: [], active: false, sort: 100 }}
        products={list}
      />
      <section className="panel">
        <h2>Categories</h2>
        {categories.map((c) => (
          <CategoryForm key={c.slug} c={c} />
        ))}
        <CategoryForm key={`newc-${categories.length}`} isNew c={{ slug: '', dept: 'bakery', name: '', sort: 100 }} />
      </section>
    </>
  );
}
