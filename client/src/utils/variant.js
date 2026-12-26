export const forShade = (product, shadeId) => {
  if (!(product.shades?.length > 1)) return product;
  const shade = product.shades.find((s) => s.id === shadeId) || product.shades[0];
  if (shade.price == null && !shade.sizes?.length) return product;

  const sizes = shade.sizes?.length ? shade.sizes : undefined;
  const inStock = sizes ? sizes.some((s) => s.stockQty > 0) : shade.stockQty > 0;

  return {
    ...product,
    price: shade.price,
    mrp: shade.mrp,
    sizes,
    stock: inStock ? "In Stock" : "Out of Stock",
  };
};