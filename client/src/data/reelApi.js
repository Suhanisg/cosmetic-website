const BASE = import.meta.env.VITE_API_URL || "http://localhost:5000";

export async function fetchReels() {
  const res = await fetch(`${BASE}/api/reels`);
  if (!res.ok) throw new Error("Could not load reels.");
  return res.json();
}