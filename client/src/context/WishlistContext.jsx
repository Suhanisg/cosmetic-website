import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import WishlistPrompt from "../components/WishlistPrompt";
import {
  getSavedPhone,
  linkPhone,
  syncAdd,
  syncRemove,
} from "../utils/wishlistSync";

const WishlistContext = createContext(null);
const STORE_KEY = "yoroma_wishlist";
const SKIP_KEY = "yoroma_wl_skip";

const readList = () => {
  try {
    const raw = JSON.parse(localStorage.getItem(STORE_KEY) || "[]");
    return Array.isArray(raw) ? raw : [];
  } catch (e) {
    return [];
  }
};

const promptSkipped = () => {
  try {
    return sessionStorage.getItem(SKIP_KEY) === "1";
  } catch {
    return false;
  }
};

export function WishlistProvider({ children }) {
  const [items, setItems] = useState(readList);
  const [prompt, setPrompt] = useState(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(items));
    } catch (e) {
      console.error(e);
    }
  }, [items]);

  const closePrompt = useCallback(() => setPrompt(null), []);
  const skipPrompt = useCallback(() => {
    try {
      sessionStorage.setItem(SKIP_KEY, "1"); // is session me dobara na puchhe
    } catch {
      /* ignore */
    }
    setPrompt(null);
  }, []);
  const savePhone = useCallback((phone) => linkPhone(phone), []);

  const value = useMemo(
    () => ({
      items,
      count: items.length,
      has: (id) => items.some((i) => i.id === id),

      // meta = { name, price, image } -> backend sync ke liye
      // return: "added" | "prompt" (number maangne wala sheet khula) | "removed"
      toggle: (id, meta = {}) => {
        if (items.some((i) => i.id === id)) {
          setItems((list) => list.filter((i) => i.id !== id));
          syncRemove(id);
          return "removed";
        }

        const entry = {
          id,
          at: Date.now(),
          name: meta.name || "",
          price: Number(meta.price) || 0,
          image: meta.image || "",
        };
        setItems((list) => [entry, ...list.filter((i) => i.id !== id)]);
        syncAdd({
          id,
          name: entry.name || `Product ${id}`,
          price: entry.price,
          image: entry.image,
        });

        if (!getSavedPhone() && !promptSkipped()) {
          setPrompt({ name: entry.name });
          return "prompt";
        }
        return "added";
      },

      remove: (id) => {
        setItems((list) => list.filter((i) => i.id !== id));
        syncRemove(id);
      },
      clear: () => {
        items.forEach((i) => syncRemove(i.id));
        setItems([]);
      },
    }),
    [items]
  );

  return (
    <WishlistContext.Provider value={value}>
      {children}
      <WishlistPrompt
        prompt={prompt}
        onSave={savePhone}
        onSkip={skipPrompt}
        onClose={closePrompt}
      />
    </WishlistContext.Provider>
  );
}

export const useWishlist = () => useContext(WishlistContext);