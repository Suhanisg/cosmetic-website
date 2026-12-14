const BASE = import.meta.env.VITE_API_URL || "http://localhost:5000";

const getList = async (path) => {
  try {
    const res = await fetch(`${BASE}/api/coupons${path}`);
    const data = res.ok ? await res.json() : [];
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
};

export const fetchActiveBanner = () => getList("/active-banner");
export const fetchAvailable = (subtotal) => getList(`/available?subtotal=${subtotal}`);

export async function validateCoupon(code, subtotal) {
  const res = await fetch(`${BASE}/api/coupons/validate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ code, subtotal }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || "Could not check this code.");
  return data;
}