import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { ProductForm } from '@/components/admin/product-form';
import { currentStaff } from '@/server/auth';
import { shop } from '@/server/catalog';
export const metadata = { title: 'Edit product' };
export default async function Edit({ params }: { params: Promise<{ id: string }> }) {
  if ((await currentStaff())?.role !== 'owner') redirect('/admin/products');
  const { id } = await params,
    { products, categories, settings } = await shop(),
    p = products.find((x) => x.id === id);
  if (!p && id !== 'new') notFound();
  return (
    <>
      <p>
        <Link className="link" href="/admin/products">
          All products
        </Link>
      </p>
      <h1>{p?.name ?? 'New product'}</h1>
      <ProductForm key={id} product={p} categories={categories} currency={settings.currency} />
    </>
  );
}
