const BASE = import.meta.env.VITE_API_URL || "http://localhost:5000";

export async function checkDelivery(pincode, { orderedAt, signal } = {}) {
  const qs = new URLSearchParams({ pincode: String(pincode) });
  if (orderedAt) {
    const d = new Date(orderedAt);
    if (!Number.isNaN(d.getTime())) qs.set("orderedAt", d.toISOString());
  }
  const res = await fetch(`${BASE}/api/delivery/check?${qs.toString()}`, { signal });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || "Could not check this pincode. Please try again.");
  return data;
}