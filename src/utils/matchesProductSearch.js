export const matchesProductSearch = (product, searchTerm) => {
  const term = searchTerm.trim().toLowerCase();
  if (!term) return true;

  return [
    product.name,
    product.sku,
    product.category?.name,
  ].some((value) => value?.toLowerCase().includes(term));
};
