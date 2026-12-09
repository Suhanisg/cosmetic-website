import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useWishlist } from "../context/WishlistContext";
import { useToast } from "../context/ToastContext";
import {
  Heart,
  Star,
  Share2,
  Check,
  Minus,
  Plus,
  Tag,
  Truck,
  ShoppingBag,
  Link2,
} from "lucide-react";
import { useCart } from "../context/CartContext";
import { saveCheckout } from "../utils/checkout";
import { useReviewStats } from "../data/reviewStore";

function ProductInfo({
  product,
  shade,
  onShadeChange,
  sizeIndex,
  onSizeChange,
}) {
  const navigate = useNavigate();
  const { average, total } = useReviewStats(product.name);
  const { addItem } = useCart();
  const { showToast } = useToast();
  const [added, setAdded] = useState(false);
  const { has, toggle } = useWishlist();
  const wished = has(product.id);
  const [qty, setQty] = useState(1);
  const [pin, setPin] = useState("");
  const [pinMsg, setPinMsg] = useState("");
  const [shareOpen, setShareOpen] = useState(false);
  const shareRef = useRef(null);

  const sel = product.sizes
    ? product.sizes[sizeIndex]
    : { price: product.price, mrp: product.mrp };
  const off = Math.round(((sel.mrp - sel.price) / sel.mrp) * 100);
  const save = sel.mrp - sel.price;

  // bahar click ya Esc dabane par share dropdown band
  useEffect(() => {
    if (!shareOpen) return;
    const onDown = (e) => {
      if (shareRef.current && !shareRef.current.contains(e.target)) {
        setShareOpen(false);
      }
    };
    const onKey = (e) => {
      if (e.key === "Escape") setShareOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("touchstart", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("touchstart", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [shareOpen]);

  const shareWhatsApp = () => {
    const text = `${product.name} - just ₹${sel.price}! Check it out: ${window.location.href}`;
    window.open(
      `https://wa.me/?text=${encodeURIComponent(text)}`,
      "_blank",
      "noopener,noreferrer",
    );
    setShareOpen(false);
  };

  const copyLink = async () => {
    const url = window.location.href;
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      // purane browsers / http ke liye fallback
      const ta = document.createElement("textarea");
      ta.value = url;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    setShareOpen(false);
    showToast("Link copied");
  };

  const buyNow = () => {
    saveCheckout({
      productId: product.id,
      sizeIndex,
      shadeId: shade ? shade.id : null,
      qty,
    });
    navigate("/checkout");
  };

  const addToCart = () => {
    addItem({
      productId: product.id,
      sizeIndex,
      shadeId: shade ? shade.id : null,
      qty,
    });
    setAdded(true);
    setTimeout(() => setAdded(false), 1600);
    showToast("Added to bag", { label: "View bag", to: "/cart" });
  };

 const toggleWish = () => {
  const image =
    typeof product.image === "string"
      ? product.image
      : typeof product.images?.[0] === "string"
        ? product.images[0]
        : "";

  const result = toggle(product.id, {
    name: product.name,
    price: sel.price,
    image,
  });

  // "prompt" me number wala sheet khud dikhta hai, to toast alag se nahi
  if (result === "added") {
    showToast("Added to wishlist", {
      label: "View wishlist",
      to: "/wishlist",
    });
  }
};

  const checkPin = () => {
    setPinMsg(
      /^\d{6}$/.test(pin)
        ? "✓ Delivery available at this pincode"
        : "Please enter a valid 6-digit pincode",
    );
  };

  return (
    <section className="pinfo-wrap">
      {/* ===== TOP: rating + name + price (bina card background) ===== */}
      <div className="pinfo-head">
        <div className="pinfo-rating">
          <div className="pinfo-stars">
            {[1, 2, 3, 4, 5].map((n) => (
              <Star
                key={n}
                size={15}
                fill={n <= Math.round(average) ? "currentColor" : "none"}
              />
            ))}
          </div>
          <span className="pinfo-rating-text">
            {total
              ? `${average.toFixed(1)} (${total} ${total === 1 ? "review" : "reviews"})`
              : "No reviews yet"}
          </span>
          <span className="pinfo-badge">{product.badge}</span>
        </div>

        <div className="pinfo-top">
          <h1 className="pinfo-name">{product.name}</h1>
          <div className="pinfo-top-actions">
            <button
              className={`pinfo-round ${wished ? "pinfo-round--on" : ""}`}
              onClick={toggleWish}
              aria-label="Add to wishlist"
            >
              <Heart size={20} fill={wished ? "currentColor" : "none"} />
            </button>

            <div className="pinfo-share" ref={shareRef}>
              <button
                className={`pinfo-round ${shareOpen ? "pinfo-round--on" : ""}`}
                aria-label="Share"
                aria-haspopup="menu"
                aria-expanded={shareOpen}
                onClick={() => setShareOpen((o) => !o)}
              >
                <Share2 size={18} />
              </button>

              {shareOpen && (
                <div className="pinfo-share-menu" role="menu">
                  <button
                    className="pinfo-share-item"
                    role="menuitem"
                    onClick={shareWhatsApp}
                  >
                    <span className="pinfo-share-icon pinfo-share-icon--wa">
                      <svg
                        viewBox="0 0 24 24"
                        width="18"
                        height="18"
                        fill="currentColor"
                        aria-hidden="true"
                      >
                        <path d="M12.04 2a9.9 9.9 0 0 0-8.5 14.96L2 22l5.2-1.5A9.93 9.93 0 1 0 12.04 2Zm0 18.2c-1.5 0-2.97-.4-4.25-1.17l-.3-.18-3.08.89.9-3-.2-.31A8.2 8.2 0 1 1 12.04 20.2Zm4.5-6.13c-.25-.12-1.46-.72-1.69-.8-.23-.09-.39-.13-.56.12-.16.24-.64.8-.78.97-.14.16-.29.18-.54.06-.25-.12-1.04-.38-1.98-1.22-.73-.65-1.23-1.46-1.37-1.7-.14-.25-.02-.38.1-.5.11-.11.25-.29.37-.43.12-.15.16-.25.25-.41.08-.17.04-.31-.02-.43-.06-.12-.56-1.34-.76-1.84-.2-.48-.4-.41-.56-.42h-.47c-.16 0-.43.06-.65.31-.23.25-.86.84-.86 2.05s.88 2.38 1 2.55c.12.16 1.73 2.64 4.2 3.7.59.26 1.05.41 1.4.52.59.19 1.13.16 1.55.1.47-.07 1.46-.6 1.66-1.17.21-.58.21-1.07.14-1.17-.06-.1-.22-.16-.47-.28Z" />
                      </svg>
                    </span>
                    WhatsApp
                  </button>

                  <button
                    className="pinfo-share-item"
                    role="menuitem"
                    onClick={copyLink}
                  >
                    <span className="pinfo-share-icon">
                      <Link2 size={16} />
                    </span>
                    Copy link
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
        <p className="pinfo-subtitle">{shade?.subtitle ?? product.subtitle}</p>

        <div className="pinfo-price-row">
          <span className="pinfo-price">₹{sel.price}</span>
          <span className="pinfo-mrp">MRP ₹{sel.mrp}</span>
          <span className="pinfo-off">
            ({off}% OFF) Save ₹{save}
          </span>
        </div>
        <p className="pinfo-tax">Inclusive of all taxes</p>
      </div>

      {/* ===== CARD 2: what's in this pack (agar product me ho) ===== */}
      {product.includes && (
        <div className="pinfo-card">
          <p className="pinfo-label">What's in this pack</p>
          <ul className="pinfo-inbox">
            {product.includes.map((it, i) => (
              <li key={i}>
                <span
                  className="pinfo-inbox-dot"
                  style={{ background: it.hex }}
                />
                <span>
                  <strong>{it.name}</strong> · {it.note}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* ===== CARD 3: shade + size + quantity ===== */}
      <div className="pinfo-card">
        {product.shades && (
          <>
            <p className="pinfo-label">
              Available shades:{" "}
              <span className="pinfo-shade-name">{shade.note}</span>
            </p>
            <div className="pinfo-shades" role="radiogroup" aria-label="Shade">
              {product.shades.map((s) => (
                <button
                  key={s.id}
                  role="radio"
                  aria-checked={shade.id === s.id}
                  className={`pinfo-shade ${
                    shade.id === s.id ? "pinfo-shade--selected" : ""
                  }`}
                  style={{ "--swatch": s.hex }}
                  onClick={() => onShadeChange(s.id)}
                >
                  <span className="pinfo-shade-ring">
                    <span className="pinfo-shade-dot" />
                  </span>
                  <span className="pinfo-shade-text">{s.name}</span>
                </button>
              ))}
            </div>
          </>
        )}

        {product.sizes && (
          <>
            <p className="pinfo-label">Size</p>
            <div className="pinfo-sizes" role="radiogroup" aria-label="Size">
              {product.sizes.map((s, i) => (
                <button
                  key={s.label}
                  role="radio"
                  aria-checked={sizeIndex === i}
                  className={`pinfo-size ${
                    sizeIndex === i ? "pinfo-size--selected" : ""
                  }`}
                  onClick={() => onSizeChange(i)}
                >
                  <span className="pinfo-size-dot" />
                  <span className="pinfo-size-label">{s.label}</span>
                  <span className="pinfo-size-price">₹{s.price}</span>
                </button>
              ))}
            </div>
          </>
        )}

        <div className="pinfo-qty-row">
          <span className="pinfo-label pinfo-label--inline">Quantity:</span>
          <div className="pinfo-qty">
            <button
              onClick={() => setQty(Math.max(1, qty - 1))}
              aria-label="Decrease"
            >
              <Minus size={16} />
            </button>
            <span>{qty}</span>
            <button onClick={() => setQty(qty + 1)} aria-label="Increase">
              <Plus size={16} />
            </button>
          </div>
          <span className="pinfo-stock">
            <span className="pinfo-stock-dot" /> {product.stock}
          </span>
        </div>
      </div>

      {/* ===== Buttons (card ke bahar) ===== */}
      <div className="pinfo-ctas">
        <button className="yo-btn yo-btn--primary" onClick={buyNow}>
          <Tag size={18} />
          Buy now
        </button>
        <button className="yo-btn yo-btn--gold" onClick={addToCart}>
          {added ? <Check size={18} /> : <ShoppingBag size={18} />}
          {added ? "Added" : "Add to bag"}
        </button>
      </div>

      {/*
      {product.offer && (
        <div className="pinfo-offer">
          <Tag size={16} />
          <p>
            <strong>Special offer:</strong> {product.offer.text}. Use code{" "}
            <strong className="pinfo-code">{product.offer.code}</strong>
          </p>
        </div>
      )} */}

      {/* ===== CARD 4: highlights ===== */}
      <ul className="pinfo-list pinfo-card">
        {product.highlights.map((h) => (
          <li key={h}>
            <Check size={16} />
            <span>{h}</span>
          </li>
        ))}
      </ul>

      {/* ===== CARD 5: delivery ===== */}
      <div className="pinfo-delivery pinfo-card">
        <Truck size={18} />
        <span className="pinfo-delivery-title">Delivery</span>
        <input
          type="text"
          inputMode="numeric"
          maxLength={6}
          placeholder="Enter Pincode"
          value={pin}
          onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
        />
        <button className="pinfo-check" onClick={checkPin}>
          Check
        </button>
        <p className="pinfo-delivery-note">{pinMsg || product.deliveryNote}</p>
      </div>
    </section>
  );
}
export default ProductInfo;