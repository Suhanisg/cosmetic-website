import { getProduct, cardImages } from "../data/products";

export function describeLine(item) {
  const product = getProduct(item.productId);
  if (!product) return null;

  const sizeIndex = item.sizeIndex || 0;
  const size = product.sizes ? product.sizes[sizeIndex] || product.sizes[0] : null;
  const shade = product.shades
    ? product.shades.find((s) => s.id === item.shadeId) || product.shades[0]
    : null;
  const unit = size || { price: product.price, mrp: product.mrp };
  const variant =
    [size && size.label, shade && shade.name].filter(Boolean).join(" · ") ||
    product.cardNote;
  const pic = shade
    ? { src: shade.images[0], filter: shade.filter }
    : cardImages(product)[0];

  return {
    key: `${item.productId}|${sizeIndex}|${item.shadeId || ""}`,
    product,
    name: product.name,
    variant,
    pic,
    sizeIndex,
    shadeId: shade ? shade.id : null,
    unitPrice: unit.price,
    unitMrp: unit.mrp,
    qty: item.qty || 1,
  };
}