import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { WholeMenu } from '@/components/whole-menu';
import { shop } from '@/server/catalog';
type P = { params: Promise<{ slug: string }> };
const find = async ({ params }: P) => {
  const { slug } = await params;
  return (await shop()).collections.find((c) => c.slug === slug && c.active);
};
export async function generateMetadata(props: P): Promise<Metadata> {
  const c = await find(props);
  return c ? { title: c.name, description: c.blurb, alternates: { canonical: `/collections/${c.slug}` } } : {};
}
export default async function CollectionPage(props: P) {
  return <WholeMenu collection={(await find(props)) ?? notFound()} />;
}
