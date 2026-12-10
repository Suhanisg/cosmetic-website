import { useSyncExternalStore } from "react";
import { reviews as seed } from "./reviews";
import { fetchApprovedReviews } from "./reviewApi";

const LEVELS = [5, 4, 3, 2, 1];
const ratingOf = (r) => Number(r.rating ?? r.stars) || 0;
const baseName = (s) => String(s || "").split(/\s[-·]\s/)[0].trim().toLowerCase();

const seedList = seed.items.map((r) => ({
  ...r,
  rating: ratingOf(r),
  comment: r.comment ?? r.text,
}));
let remote = [];
let list = seedList;
let started = false;
const listeners = new Set();

const publish = () => {
  list = [...remote, ...seedList];
  listeners.forEach((fn) => fn());
};

const start = () => {
  if (started) return;
  started = true;
  fetchApprovedReviews()
    .then((items) => {
      remote = items;
      publish();
    })
    .catch(() => {
      started = false;
    });
};

const subscribe = (fn) => {
  start();
  listeners.add(fn);
  return () => listeners.delete(fn);
};
const getSnapshot = () => list;

export const refreshReviews = () => {
  started = false;
  start();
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