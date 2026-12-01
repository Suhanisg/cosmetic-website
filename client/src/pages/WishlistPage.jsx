import { useMemo, useState } from "react";
import { useToast } from "../context/ToastContext";
import { Link } from "react-router-dom";
import {
  Heart,
  ShoppingBag,
  Share2,
  Trash2,
  Check,
  ChevronDown,
} from "lucide-react";
import Announcement from "../components/Announcement";
import Header from "../components/Header";
import Breadcrumb from "../components/Breadcrumb";
import SimilarProducts from "../components/SimilarProducts";
import BrandInfo from "../components/BrandInfo";
import Footer from "../components/Footer";
import { useWishlist } from "../context/WishlistContext";
import { useCart } from "../context/CartContext";
import { getProduct, cardImages, cardPrice } from "../data/products";
import "./Landing.css";
import "./WishlistPage.css";

const inStock = (p) => !p.stock || p.stock === "In Stock";
const money = (n) => `₹${n.toLocaleString("en-IN")}`;

function WishlistPage() {
  const { items, remove, clear } = useWishlist();
  const { addItem } = useCart();
  const [sort, setSort] = useState("recent");
  const [confirmClear, setConfirmClear] = useState(false);
  const [copied, setCopied] = useState(false);
  


  const list = useMemo(() => {
    const rows = items
      .map((i) => {
        const p = getProduct(i.id);
        if (!p) return null;
        const { price, mrp } = cardPrice(p);
        return { p, at: i.at, price, mrp };
      })
      .filter(Boolean);
    if (sort === "low") return [...rows].sort((a, b) => a.price - b.price);
    if (sort === "high") return [...rows].sort((a, b) => b.price - a.price);
    return rows;
  }, [items, sort]);

  const worth = list.reduce((n, r) => n + r.price, 0);
  const ready = list.filter((r) => inStock(r.p));

  const { showToast } = useToast();
  const toCart = (p) =>
    addItem({
      productId: p.id,
      sizeIndex: 0,
      shadeId: p.shades ? p.shades[0].id : null,
      qty: 1,
    });

  const moveOne = (p) => {
    toCart(p);
    remove(p.id);
    showToast(`${p.name} moved to bag`, { label: "View bag", to: "/cart" });
  };

  const moveAll = () => {
    ready.forEach((r) => {
      toCart(r.p);
      remove(r.p.id);
    });
    showToast(
      `${ready.length} ${ready.length === 1 ? "item" : "items"} moved to bag`,
      { label: "View bag", to: "/cart" }
    );
  };
  const share = async () => {
    const names = list.map((r) => r.p.name).join(", ");
    const text = `My YOROMA wishlist: ${names}`;
    const url = window.location.origin;
    try {
      if (navigator.share) {
        await navigator.share({ title: "My YOROMA wishlist", text, url });
        return;
      }
      await navigator.clipboard.writeText(`${text} ${url}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="lp-page wsh-page">
      <Announcement />
      <Header />
      <Breadcrumb items={[{ label: "Home", to: "/" }, { label: "Wishlist" }]} />

      <main className="wsh-main">
        {list.length === 0 ? (
          <div className="wsh-empty">
            <span className="wsh-empty-art">
              <Heart size={34} strokeWidth={1.5} />
            </span>
            <h1 className="wsh-title">Your wishlist is empty</h1>
            <p>Tap the heart on any product to save it here for later.</p>
            <Link to="/" className="yo-btn yo-btn--primary wsh-empty-btn">
              Explore products
            </Link>
          </div>
        ) : (
          <>
            <div className="wsh-head">
              <h1 className="wsh-title">Your wishlist</h1>
              <span className="wsh-count">
                {list.length} {list.length === 1 ? "item" : "items"}
              </span>
              <span className="wsh-worth">worth {money(worth)}</span>
            </div>

            <div className="wsh-tools">
              <label className="wsh-sort">
                <span>Sort by</span>
                <select value={sort} onChange={(e) => setSort(e.target.value)}>
                  <option value="recent">Recently added</option>
                  <option value="low">Price: low to high</option>
                  <option value="high">Price: high to low</option>
                </select>
                <ChevronDown size={16} />
              </label>

              <div className="wsh-tool-row">
                <button className="wsh-tool" onClick={share}>
                  {copied ? <Check size={16} /> : <Share2 size={16} />}
                  {copied ? "Copied" : "Share"}
                </button>
                <button
                  className="wsh-tool wsh-tool--primary"
                  onClick={moveAll}
                  disabled={ready.length === 0}
                >
                  <ShoppingBag size={16} />
                  Move all to cart
                </button>
                {confirmClear ? (
                  <span className="wsh-confirm">
                    Remove all?
                    <button
                      onClick={() => {
                        clear();
                        setConfirmClear(false);
                      }}
                    >
                      Yes
                    </button>
                    <button onClick={() => setConfirmClear(false)}>No</button>
                  </span>
                ) : (
                  <button
                    className="wsh-tool wsh-tool--ghost"
                    onClick={() => setConfirmClear(true)}
                  >
                    <Trash2 size={16} />
                    Clear all
                  </button>
                )}
              </div>
            </div>

            <ul className="wsh-grid">
              {list.map(({ p, price, mrp }) => {
                const imgs = cardImages(p);
                const off = Math.round(((mrp - price) / mrp) * 100);
                const ok = inStock(p);

                return (
                  <li key={p.id} className="wsh-card">
                    <button
                      className="wsh-heart"
                      onClick={() => remove(p.id)}
                      aria-label="Remove from wishlist"
                    >
                      <Heart size={18} fill="currentColor" />
                    </button>

                    <Link
                      to={`/product/${p.id}`}
                      className={`wsh-img wsh-img--${imgs.length}`}
                    >
                      {p.tag && <span className="wsh-tag">{p.tag}</span>}
                      {imgs.map((im, i) => (
                        <img
                          key={i}
                          src={im.src}
                          alt={p.name}
                          style={{ filter: im.filter }}
                        />
                      ))}
                    </Link>

                    <div className="wsh-body">
                      <p className="wsh-cat">{p.category}</p>
                      <Link to={`/product/${p.id}`} className="wsh-name">
                        {p.name}
                      </Link>
                      <p className="wsh-note">{p.cardNote}</p>
                      <div className="wsh-price">
                        <span>₹{price}</span>
                        <s>₹{mrp}</s>
                        <b>{off}% off</b>
                      </div>
                      <p className={`wsh-stock ${ok ? "" : "wsh-stock--out"}`}>
                        <i />
                        {ok ? "In stock" : "Out of stock"}
                      </p>
                      <button
                        className="wsh-move"
                        onClick={() => moveOne(p)}
                        disabled={!ok}
                      >
                        <ShoppingBag size={16} />
                        Move to cart
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </main>

      <SimilarProducts eyebrow="KEEP EXPLORING" title="You may also like" />
      <BrandInfo />
      <Footer />

     
    </div>
  );
}
export default WishlistPage;