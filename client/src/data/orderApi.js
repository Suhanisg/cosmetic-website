const BASE = import.meta.env.VITE_API_URL || "http://localhost:5000";

const post = async (path, body) => {
  let res;
  try {
    res = await fetch(`${BASE}/api/orders${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error("Could not connect. Please check your internet and try again.");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || "Something went wrong.");
  return data;
};

export const findOrdersByPhone = (body) => post("/find-by-phone", body);
export const lookupOrder = (body) => post("/lookup", body);
export const cancelOrder = (body) => post("/cancel", body);
export const returnOrder = (body) => post("/return", body);