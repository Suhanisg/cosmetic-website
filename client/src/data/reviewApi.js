const BASE = import.meta.env.VITE_API_URL || "http://localhost:5000";

export async function fetchApprovedReviews() {
  const res = await fetch(`${BASE}/api/reviews`);
  if (!res.ok) throw new Error("Could not load reviews.");
  const data = await res.json();
  return data.items || [];
}

export async function submitReview(form) {
  const res = await fetch(`${BASE}/api/reviews`, { method: "POST", body: form });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || "Could not send your review.");
  return data;
}