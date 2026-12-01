import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronLeft, ChevronRight, Plus, Check, Heart } from "lucide-react";
import { products, cardImages, cardPrice } from "../data/products";
import { useCart } from "../context/CartContext";
import { useToast } from "../context/ToastContext";

import { useWishlist } from "../context/WishlistContext";
import "./SimilarProducts.css";

function SimilarProducts({
  excludeId,
  eyebrow = "SIMILAR PRODUCTS",
  title = "You may also like",
}) {
  const navigate = useNavigate();
    const { addItem } = useCart();
      const { has, toggle } = useWishlist();
        const { showToast } = useToast();
  const rowRef = useRef(null);
  const [edge, setEdge] = useState({ overflow: false, start: true, end: true });
  const [added, setAdded] = useState(null);
  const list = products.filter((p) => p.id !== excludeId);

  useEffect(() => {
    const row = rowRef.current;
    if (!row) return;

    const update = () => {
      setEdge({
        overflow: row.scrollWidth > row.clientWidth + 2,
        start: row.scrollLeft <= 2,
        end: row.scrollLeft + row.clientWidth >= row.scrollWidth - 2,
      });
    };

    update();
    row.addEventListener("scroll", update, { passive: true });
    const ro = new ResizeObserver(update);
    ro.observe(row);

    return () => {
      row.removeEventListener("scroll", update);
      ro.disconnect();
    };
  }, [list.length]);

  const slide = (dir) => {
    const row = rowRef.current;
    if (!row) return;
    const cards = row.querySelectorAll(".cmb-card");
    if (cards.length < 2) return;
    const step = cards[1].offsetLeft - cards[0].offsetLeft;
    const visible = Math.max(1, Math.floor(row.clientWidth / step));
    row.scrollBy({ left: dir * step * visible, behavior: "smooth" });
  };

  const addToCart = (e, p) => {
    e.stopPropagation();
    addItem({
      productId: p.id,
      sizeIndex: 0,
      shadeId: p.shades ? p.shades[0].id : null,
      qty: 1,
    });
        showToast(`${p.name} added to bag`, { label: "View bag", to: "/cart" });
    setAdded(p.id);
    setTimeout(() => setAdded(null), 1200);
  };

  return (
    <section id="similar" className="cmb-wrap">
      <div className="cmb-head">
        <div className="cmb-head-text">
          <p className="cmb-eyebrow">{eyebrow}</p>
          <h2 className="cmb-title">{title}</h2>
        </div>

        {edge.overflow && (
          <div className="cmb-arrows">
            <button
              className="cmb-arrow"
              onClick={() => slide(-1)}
              disabled={edge.start}
              aria-label="Previous products"
            >
              <ChevronLeft size={22} />
            </button>
            <button
              className="cmb-arrow"
              onClick={() => slide(1)}
              disabled={edge.end}
              aria-label="Next products"
            >
              <ChevronRight size={22} />
            </button>
          </div>
        )}
      </div>

      <div className="cmb-row" ref={rowRef}>
        {list.map((p, n) => {
          const imgs = cardImages(p);
          const { price, mrp } = cardPrice(p);
          const off = Math.round(((mrp - price) / mrp) * 100);
          const open = () => navigate(`/product/${p.id}`);

          return (
            <article
              className="cmb-card"
              key={`${p.id}-${n}`}
              role="link"
              tabIndex={0}
              onClick={open}
              onKeyDown={(e) => e.key === "Enter" && open()}
            >
              <span className="cmb-tag">{p.tag}</span>
                            <button
                className={`cmb-heart ${has(p.id) ? "cmb-heart--on" : ""}`}
                aria-label={has(p.id) ? "Remove from wishlist" : "Add to wishlist"}
                               onClick={(e) => {
                  e.stopPropagation();
                  if (!has(p.id)) {
                    showToast("Added to wishlist", {
                      label: "View wishlist",
                      to: "/wishlist",
                    });
                  }
                  toggle(p.id);
                }}
              >
                <Heart size={17} fill={has(p.id) ? "currentColor" : "none"} />
              </button>

              <div className={`cmb-img cmb-img--${imgs.length}`}>
                {imgs.map((im, i) => (
                  <img
                    key={i}
                    src={im.src}
                    alt={p.name}
                    style={{ filter: im.filter }}
                  />
                ))}
              </div>

              <div className="cmb-body">
                <p className="cmb-cat">{p.category}</p>
                <h3 className="cmb-name">{p.name}</h3>
                <div className="cmb-dots">
                  {p.swatches?.map((hex, i) => (
                    <span
                      key={i}
                      className="cmb-dot"
                      style={{ background: hex }}
                    />
                  ))}
                  <span className="cmb-note">{p.cardNote}</span>
                </div>

                <div className="cmb-foot">
                  <div className="cmb-price-row">
                    <span className="cmb-price">₹{price}</span>
                    <span className="cmb-mrp">₹{mrp}</span>
                    <span className="cmb-off">{off}% off</span>
                  </div>
                  <button
                    className={`cmb-plus ${added === p.id ? "cmb-plus--done" : ""}`}
                    aria-label={`Add ${p.name} to cart`}
                                       onClick={(e) => addToCart(e, p)}
                  >
                    {added === p.id ? <Check size={18} /> : <Plus size={18} />}
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
export default SimilarProducts;