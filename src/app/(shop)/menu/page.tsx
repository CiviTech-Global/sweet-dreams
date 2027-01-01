import type { Metadata } from 'next';
import { WholeMenu } from '@/components/whole-menu';
export const metadata: Metadata = {
  title: 'The whole menu',
  description: 'Search and filter everything we bake, dip and churn.',
  alternates: { canonical: '/menu' },
};
export default function Menu() {
  return <WholeMenu />;
}
