import { useSyncExternalStore } from "react";
import { reels as fallback } from "./reels";
import { fetchReels } from "./reelApi";

let state = fallback;
let started = false;
const listeners = new Set();

const emit = () => listeners.forEach((l) => l());

const load = () =>
  fetchReels()
    .then((d) => {
      if (!d || d.configured === false) return;
      if (d.hidden) {
        state = { ...fallback, items: [] };
      } else {
        state = {
          eyebrow: d.eyebrow || fallback.eyebrow,
          title: d.title || fallback.title,
          footnote: d.footnote ?? fallback.footnote,
          productId: d.productId || fallback.productId,
          items: (d.items || []).map((i) => ({
            id: i.id,
            title: i.title,
            src: i.src,
            poster: i.poster || "",
            link: i.link || "",
            productId: i.productId || "",
            tone: i.tone || "sand",
            by: "",
            duration: "",
          })),
        };
      }
      emit();
    })
    .catch(() => {});

const subscribe = (cb) => {
  listeners.add(cb);
  if (!started) {
    started = true;
    load();
  }
  return () => listeners.delete(cb);
};

export const useReelSection = () => useSyncExternalStore(subscribe, () => state, () => fallback);