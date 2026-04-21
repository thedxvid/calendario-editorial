import { listProducts } from '@/lib/data/campaign-actions';
import { ProductsClient } from './products-client';

export const dynamic = 'force-dynamic';

export default async function ProductsPage() {
  const products = await listProducts();
  return <ProductsClient initialProducts={products} />;
}
