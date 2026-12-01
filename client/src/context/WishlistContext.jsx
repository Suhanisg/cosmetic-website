import { createContext, useContext, useEffect, useMemo, useState } from "react";

const WishlistContext = createContext(null);
const STORE_KEY = "yoroma_wishlist";

const readList = () => {
  try {
    const raw = JSON.parse(localStorage.getItem(STORE_KEY) || "[]");
    return Array.isArray(raw) ? raw : [];
  } catch (e) {
    return [];
  }
};

export function WishlistProvider({ children }) {
  const [items, setItems] = useState(readList);

  useEffect(() => {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(items));
    } catch (e) {
      console.error(e);
    }
  }, [items]);

  const value = useMemo(
    () => ({
      items,
      count: items.length,
      has: (id) => items.some((i) => i.id === id),
      toggle: (id) =>
        setItems((list) =>
          list.some((i) => i.id === id)
            ? list.filter((i) => i.id !== id)
            : [{ id, at: Date.now() }, ...list]
        ),
      remove: (id) => setItems((list) => list.filter((i) => i.id !== id)),
      clear: () => setItems([]),
    }),
    [items]
  );

  return (
    <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>
  );
}

export const useWishlist = () => useContext(WishlistContext);