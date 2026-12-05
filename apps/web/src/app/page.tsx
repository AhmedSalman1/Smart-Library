import { CatalogView, fetchInitialCatalogData } from '@/features/catalog';

export default async function HomePage() {
  const { initialBooks, initialCategories } = await fetchInitialCatalogData();

  return <CatalogView initialBooks={initialBooks} initialCategories={initialCategories} />;
}
