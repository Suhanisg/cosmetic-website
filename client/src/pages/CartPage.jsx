import { Link, useNavigate } from "react-router-dom";
import { Minus, Plus, Trash2, ShoppingBag, Tag } from "lucide-react";
import Announcement from "../components/Announcement";
import Header from "../components/Header";
import Breadcrumb from "../components/Breadcrumb";
import BrandInfo from "../components/BrandInfo";
import SaveCart from "../components/SaveCart";
import Footer from "../components/Footer";
import { useCart } from "../context/CartContext";
import { describeLine } from "../utils/cartLines";
import { checkout } from "../data/checkout";
import { saveCheckout } from "../utils/checkout";
import "./Landing.css";
import "./CartPage.css";

function CartPage() {
  const navigate = useNavigate();
  const { items, setQty, removeItem } = useCart();

  const lines = items.map(describeLine).filter(Boolean);
  const itemCount = lines.reduce((n, l) => n + l.qty, 0);
  const mrpTotal = lines.reduce((n, l) => n + l.unitMrp * l.qty, 0);
  const subtotal = lines.reduce((n, l) => n + l.unitPrice * l.qty, 0);
  const discount = mrpTotal - subtotal;
  const total = subtotal;

  const goCheckout = () => {
    saveCheckout({
      items: lines.map((l) => ({
        productId: l.product.id,
        sizeIndex: l.sizeIndex,
        shadeId: l.shadeId,
        qty: l.qty,
      })),
      source: "cart",
    });
    navigate("/checkout");
  };

  return (
    <div className="lp-page crt-page">
      <Announcement />
      <Header />
      <Breadcrumb items={[{ label: "Home", to: "/" }, { label: "Cart" }]} />

      <main className="crt-main">
        {lines.length === 0 ? (
          <div className="crt-empty">
            <span className="crt-empty-art">
              <ShoppingBag size={34} strokeWidth={1.5} />
            </span>
            <h1 className="crt-title">Your cart is empty</h1>
            <p>Looks like you have not added anything yet.</p>
            <Link to="/" className="yo-btn yo-btn--primary crt-empty-btn">
              Continue shopping
            </Link>
          </div>
        ) : (
          <>
            <div className="crt-head">
              <h1 className="crt-title">Your cart</h1>
              <span className="crt-count">
                {itemCount} {itemCount === 1 ? "item" : "items"}
              </span>
            </div>

            <div className="crt-grid">
              <ul className="crt-list">
                {lines.map((l) => (
                  <li key={l.key} className="crt-line">
                    <Link to={`/product/${l.product.id}`} className="crt-thumb">
                      <img
                        src={l.pic.src}
                        alt={l.name}
                        style={{ filter: l.pic.filter }}
                      />
                    </Link>

                    <div className="crt-info">
                      <Link to={`/product/${l.product.id}`} className="crt-name">
                        {l.name}
                      </Link>
                      <span className="crt-variant">{l.variant}</span>
                      <span className="crt-unit">
                        ₹{l.unitPrice} <s>₹{l.unitMrp}</s>
                      </span>

                      <div className="crt-actions">
                        <div className="crt-qty">
                          <button
                            onClick={() => setQty(l.key, l.qty - 1)}
                            aria-label="Decrease quantity"
                          >
                            <Minus size={14} />
                          </button>
                          <span>{l.qty}</span>
                          <button
                            onClick={() => setQty(l.key, l.qty + 1)}
                            aria-label="Increase quantity"
                          >
                            <Plus size={14} />
                          </button>
                        </div>
                        <button
                          className="crt-remove"
                          onClick={() => removeItem(l.key)}
                        >
                          <Trash2 size={15} />
                          Remove
                        </button>
                      </div>
                    </div>

                    <span className="crt-total">₹{l.unitPrice * l.qty}</span>
                  </li>
                ))}
              </ul>

              <aside className="crt-summary">
                <h2 className="crt-sum-title">Order summary</h2>
                <div className="crt-row">
                  <span>Item total (MRP)</span>
                  <span>₹{mrpTotal}</span>
                </div>
                <div className="crt-row">
                  <span>Discount</span>
                  <span className="crt-minus">− ₹{discount}</span>
                </div>
                <div className="crt-row">
                  <span>Shipping</span>
                  <span>Free</span>
                </div>
                <div className="crt-row crt-row--total">
                  <span>Total payable</span>
                  <span>₹{total}</span>
                </div>
                <p className="crt-note">
                  Free shipping. ₹{checkout.advance} is not refunded if you return
                  your order.
                </p>

                <button
                  className="yo-btn yo-btn--primary crt-buy"
                  onClick={goCheckout}
                >
                  <Tag size={18} />
                  Buy now
                </button>
                <SaveCart
                  items={lines.map((l) => ({
                    productId: l.product.id,
                    name: l.name,
                    variant: l.variant,
                    qty: l.qty,
                    price: l.unitPrice,
                  }))}
                />
                <Link to="/" className="crt-continue">
                  Continue shopping
                </Link>
              </aside>
            </div>
          </>
        )}
      </main>

      <BrandInfo />
      <Footer />

      {lines.length > 0 && (
        <div className="crt-bar">
          <div className="crt-bar-info">
            <span>Total</span>
            <strong>₹{total}</strong>
          </div>
          <button className="yo-btn yo-btn--primary crt-bar-btn" onClick={goCheckout}>
            <Tag size={18} />
            Buy now
          </button>
        </div>
      )}
    </div>
  );
}
export default CartPage;