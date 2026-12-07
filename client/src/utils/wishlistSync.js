const BASE = import.meta.env.VITE_API_URL || "http://localhost:5000";
const ANON_KEY = "yoroma_anon_id";
const PHONE_KEY = "yoroma_wl_phone";

let memoryId = "";
const makeId = () =>
  crypto.randomUUID
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;

// is browser ki anonymous pehchaan (login ki zaroorat nahi)
export function getAnonId() {
  try {
    let id = localStorage.getItem(ANON_KEY);
    if (!id) {
      id = makeId();
      localStorage.setItem(ANON_KEY, id);
    }
    return id;
  } catch {
    return memoryId || (memoryId = makeId());
  }
}

export function getSavedPhone() {
  try {
    return localStorage.getItem(PHONE_KEY) || "";
  } catch {
    return "";
  }
}

export function cleanPhone(v) {
  const d = String(v || "").replace(/\D/g, "");
  const t = d.length === 12 && d.startsWith("91") ? d.slice(2) : d;
  return /^[6-9]\d{9}$/.test(t) ? t : "";
}

async function call(path, method, body) {
  const res = await fetch(`${BASE}/api/wishlist${path}`, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || "Something went wrong.");
  return data;
}

// product save -> backend (chup-chaap, fail ho to bhi store na ruke)
export function syncAdd({ id, name, price, image }) {
  call("", "POST", {
    anonId: getAnonId(),
    productId: String(id),
    productName: name,
    productPrice: price,
    productImage: image,
    phone: getSavedPhone(),
  }).catch(() => {});
}

export function syncRemove(id) {
  call(`/${getAnonId()}/${encodeURIComponent(String(id))}`, "DELETE").catch(() => {});
}

// number ko anonId se jodo (prompt se ya checkout se)
export async function linkPhone(phone, orderedProductIds = []) {
  const p = cleanPhone(phone);
  if (!p) throw new Error("Enter a valid 10-digit mobile number.");
  await call("/link", "POST", { anonId: getAnonId(), phone: p, orderedProductIds });
  try {
    localStorage.setItem(PHONE_KEY, p);
  } catch {
    /* ignore */
  }
}