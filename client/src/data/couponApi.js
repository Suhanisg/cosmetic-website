const BASE = import.meta.env.VITE_API_URL || "http://localhost:5000";

export async function fetchActiveBanner() {
  try {
    const res = await fetch(`${BASE}/api/coupons/active-banner`);
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  }
}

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