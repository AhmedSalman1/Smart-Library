import { fetchInitialCatalogData } from '@/features/catalog';

import { CatalogWithBorrowing } from './_components/catalog-with-borrowing';

export default async function HomePage() {
  const { initialBooks, initialCategories } = await fetchInitialCatalogData();

  return (
    <CatalogWithBorrowing initialBooks={initialBooks} initialCategories={initialCategories} />
  );
}
