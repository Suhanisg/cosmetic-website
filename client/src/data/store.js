import dummyPhoto from "../assets/dummyphoto.jpeg";

const BASE = import.meta.env.VITE_API_URL || "http://localhost:5000";

export let products = [];

const withFallback = (images) =>
  images?.length ? images : [dummyPhoto, dummyPhoto, dummyPhoto, dummyPhoto];

const normalize = (p) => ({
  ...p,
  images: withFallback(p.images),
  shades: p.shades?.map((s) => ({
    ...s,
    images: withFallback(s.images?.length ? s.images : p.images),
  })),
  pack: p.pack?.map((item) => ({
    ...item,
    src: item.src || p.images?.[0] || dummyPhoto,
  })),
  offer: p.offer?.text ? p.offer : undefined,
    includes: p.includes?.length ? p.includes : undefined,
});

export async function loadProducts() {
  const res = await fetch(`${BASE}/api/products`);
  if (!res.ok) throw new Error("Could not load products");
  const data = await res.json();
  products = data.products.map(normalize);
}

export const getProduct = (id) => products.find((p) => p.id === id);

export const cardImages = (p) => {
  if (p.pack) return p.pack;
  const source = p.shades ? p.shades[0] : p;
  const src = source.images && source.images[0];
  return src ? [{ src, filter: source.filter || "none" }] : [];
};

export const cardPrice = (p) =>
  p.sizes ? { price: p.sizes[0].price, mrp: p.sizes[0].mrp } : p;