import { useSyncExternalStore } from "react";
import { reviews as seed } from "./reviews";

const LEVELS = [5, 4, 3, 2, 1];
const ratingOf = (r) => Number(r.rating ?? r.stars) || 0;
const baseName = (s) => String(s || "").split(/\s[-·]\s/)[0].trim().toLowerCase();

let list = seed.items.map((r) => ({
  ...r,
  rating: ratingOf(r),
  comment: r.comment ?? r.text,
}));
const listeners = new Set();

const subscribe = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};
const getSnapshot = () => list;

export const addReview = (review) => {
  list = [review, ...list];
  listeners.forEach((fn) => fn());
};

export const belongsTo = (r, productName) => {
  const target = String(productName || "").trim().toLowerCase();
  if (!target) return true;
  if (r.productName) return String(r.productName).trim().toLowerCase() === target;
  const text = String(r.product || "").toLowerCase();
  return baseName(text) === target || text.includes(target);
};

export const computeStats = (items) => {
  const counts = LEVELS.reduce((acc, n) => {
    acc[n] = items.filter((r) => ratingOf(r) === n).length;
    return acc;
  }, {});
  const total = items.length;
  const average = total
    ? LEVELS.reduce((sum, n) => sum + n * counts[n], 0) / total
    : 0;
  return { counts, total, average };
};

export const useAllReviews = () => useSyncExternalStore(subscribe, getSnapshot);

export const useReviewStats = (productName) => {
  const all = useAllReviews();
  const own = all.filter((r) => belongsTo(r, productName));
  return { ...computeStats(own), items: own };
};

export { ratingOf };