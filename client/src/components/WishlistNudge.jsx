import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Heart, X } from "lucide-react";
import { useWishlist } from "../context/WishlistContext";
import { getProduct } from "../data/store";
// import { checkout } from "../data/checkout";
import { saveCheckout } from "../utils/checkout";
import "./WishlistNudge.css";

const OFF_KEY = "yoroma_wl_nudge_off"; // dismiss: sirf isi session ke liye
const START_KEY = "yoroma_session_start"; // is visit kab shuru hui
const HIDE_ON = ["/wishlist", "/cart", "/checkout", "/thank-you", "/admin", "/track-order"];
const SHOW_AFTER_MS = 1500;

const sessionStart = () => {
  try {
    let v = Number(sessionStorage.getItem(START_KEY));
    if (!v) {
      v = Date.now();
      sessionStorage.setItem(START_KEY, String(v));
    }
    return v;
  } catch {
    return Date.now();
  }
};

const isOff = () => {
  try {
    return sessionStorage.getItem(OFF_KEY) === "1";
  } catch {
    return false;
  }
};

export default function WishlistNudge() {
  const { items } = useWishlist();
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const start = useMemo(sessionStart, []);
  const [off, setOff] = useState(isOff);
  const [ready, setReady] = useState(false);
  const [closing, setClosing] = useState(false);

  // pichhli visit me save hue items (items newest-first hote hain)
  const old = items.filter((i) => i.at < start);
  const item = old[0];
  const hidden = HIDE_ON.some((p) => pathname.startsWith(p));
  const show = !!item && !off && !hidden;

  useEffect(() => {
    if (!show) {
      setReady(false);
      return;
    }
    const t = setTimeout(() => setReady(true), SHOW_AFTER_MS);
    return () => clearTimeout(t);
  }, [show]);

  if (!show || !ready) return null;

  const rememberOff = () => {
    try {
      sessionStorage.setItem(OFF_KEY, "1");
    } catch {
      /* ignore */
    }
  };

  // X: upar slide hoke band
  const dismiss = () => {
    rememberOff();
    setClosing(true);
    setTimeout(() => setOff(true), 220);
  };

  const viewWishlist = () => {
    rememberOff();
    setOff(true);
    navigate("/wishlist");
  };

  const buyNow = () => {
    const p = getProduct(item.id);
    rememberOff();
    setOff(true);
    if (!p) return navigate("/wishlist");
    saveCheckout({
      productId: p.id,
      sizeIndex: 0,
      shadeId: p.shades ? p.shades[0].id : null,
      qty: 1,
    });
    navigate("/checkout");
  };

  const name = item.name || getProduct(item.id)?.name || "item";
  const more = old.length - 1;
  const label = more > 0 ? `${name} + ${more} more` : name;

  return (
    <div className="wln-wrap">
      <div className={`wln-bar ${closing ? "wln-bar--out" : ""}`} role="status">
        <span className="wln-ico">
          <Heart size={17} fill="currentColor" />
        </span>

               <p className="wln-text">
          Still thinking about <strong>{label}</strong>? It's waiting in your
          wishlist. Order today before you forget!
        </p>

        <div className="wln-actions">
          <button className="wln-buy" onClick={buyNow}>
            Buy now
          </button>
          <button className="wln-view" onClick={viewWishlist}>
            View wishlist
          </button>
        </div>

        <button className="wln-x" aria-label="Dismiss" onClick={dismiss}>
          <X size={16} />
        </button>
      </div>
    </div>
  );
}