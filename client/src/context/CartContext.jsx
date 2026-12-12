import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { getProduct } from "../data/store";
import { trackAddToCart } from "../data/cartLeadApi";

const CartContext = createContext(null);
const STORE_KEY = "yoroma_cart";

const makeKey = (i) => `${i.productId}|${i.sizeIndex || 0}|${i.shadeId || ""}`;

const readCart = () => {
  try {
    const raw = JSON.parse(localStorage.getItem(STORE_KEY) || "[]");
    return Array.isArray(raw) ? raw : [];
  } catch (e) {
    return [];
  }
};

export function CartProvider({ children }) {
  const [items, setItems] = useState(readCart);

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
      count: items.reduce((n, i) => n + i.qty, 0),
      addItem: (item) => {
        const product = getProduct(item.productId);
        if (product) trackAddToCart(product, item.qty || 1);
        setItems((list) => {
          const key = makeKey(item);
          const add = item.qty || 1;
          if (list.some((i) => i.key === key)) {
            return list.map((i) =>
              i.key === key ? { ...i, qty: Math.min(i.qty + add, 20) } : i
            );
          }
          return [
            ...list,
            {
              key,
              productId: item.productId,
              sizeIndex: item.sizeIndex || 0,
              shadeId: item.shadeId || null,
              qty: add,
            },
          ];
        });
      },
      setQty: (key, qty) =>
        setItems((list) =>
          list.map((i) =>
            i.key === key ? { ...i, qty: Math.max(1, Math.min(qty, 20)) } : i
          )
        ),
      removeItem: (key) => setItems((list) => list.filter((i) => i.key !== key)),
      clear: () => setItems([]),
    }),
    [items]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export const useCart = () => useContext(CartContext);