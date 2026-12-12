const BASE = import.meta.env.VITE_API_URL || "http://localhost:5000";

const pick = (v) => (v === undefined || v === null ? "" : String(v));

export function toLines(raw = []) {
  return raw
    .map((r) => {
      const product = r.product || {};
      const shade = r.shade || {};
      const size = r.size;
      const sizeLabel = size && typeof size === "object" ? size.label : size;
      const variant =
        r.variant ||
        [r.shadeName || shade.name, r.sizeLabel || sizeLabel].filter(Boolean).join(", ");
      const price = Number(
        r.price ?? (size && typeof size === "object" ? size.price : undefined) ?? product.price ?? 0
      );
      return {
        productId: pick(r.productId || product.id || product.slug || r.id),
        name: pick(r.name || product.name || r.title),
        variant: pick(variant),
        qty: Math.max(1, Number(r.qty ?? r.quantity ?? 1) || 1),
        price: Number.isFinite(price) ? price : 0,
      };
    })
    .filter((l) => l.name);
}

export async function saveCartLead({ customerName, whatsappNumber, items }) {
  const res = await fetch(`${BASE}/api/carts`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ customerName, whatsappNumber, items }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || "Could not save your cart. Please try again.");
  return data;
}

export function trackAddToCart(product, qty = 1) {
  const productId = pick(product?.id || product?.slug);
  const productName = pick(product?.name);
  if (!productId || !productName) return;
  fetch(`${BASE}/api/carts/track`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ productId, productName, qty }),
    keepalive: true,
  }).catch(() => {});
}