import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  ArrowLeft,
  Check,
  MapPin,
  MessageCircle,
  Phone,
  Info,
  PackageCheck,
  ShoppingBag,
} from "lucide-react";
import logo from "../assets/logo.PNG";
import Footer from "../components/Footer";
import { brand } from "../data/brand";
import { loadLastOrder } from "../utils/checkout";
import { checkout } from "../data/checkout";
import useDeliveryCheck from "../data/useDeliveryCheck";
import "./ThankYou.css";

const day = (d) =>
  d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });

const addDays = (d, n) => {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
};

function deliveryRange(placed) {
  const from = addDays(placed, 3);
  const to = addDays(placed, 5);
  return from.getMonth() === to.getMonth()
    ? `${from.getDate()} – ${day(to)}`
    : `${day(from)} – ${day(to)}`;
}

function ThankYou() {
  const { state } = useLocation();
  const order = (state && state.order) || loadLastOrder();
  const { status, data: etaData, run } = useDeliveryCheck();
  const orderPin = order && order.address ? order.address.pincode : "";
  const orderAt = order ? order.at : null;

  useEffect(() => {
    if (orderPin) run(orderPin, { orderedAt: orderAt });
  }, [orderPin, orderAt, run]);

  if (!order) {
    return (
      <div className="ty-page">
        <header className="ty-top">
          <Link to="/" className="ty-logo">
            <img src={logo} alt="YOROMA" />
          </Link>
        </header>
        <div className="ty-empty">
          <h1 className="ty-title">No recent order found</h1>
          <p>Place an order and your confirmation will appear here.</p>
          <Link to="/" className="yo-btn yo-btn--primary ty-empty-btn">
            Continue shopping
          </Link>
        </div>
      </div>
    );
  }

  const placed = new Date(order.at);
  const items =
    order.items && order.items.length
      ? order.items
      : [
          {
            name: order.name,
            variant: order.variant,
            qty: order.qty || 1,
            price: Math.round(order.subtotal / (order.qty || 1)),
          },
        ];
  const cod = order.method === "cod";
  const a = order.address || {};
  const waiting = Boolean(a.pincode) && (status === "idle" || status === "loading");
  const range = waiting ? "Calculating…" : etaData?.estimate?.label || deliveryRange(placed);
  const digits = String(brand.whatsapp || brand.phone)
    .replace(/\D/g, "")
    .slice(-10);
  const wa = (text) =>
    `https://wa.me/91${digits}?text=${encodeURIComponent(text)}`;

  const steps = [
    {
      label: "Order confirmed",
      note: placed.toLocaleTimeString("en-IN", {
        hour: "numeric",
        minute: "2-digit",
      }),
      done: true,
    },
    { label: "Packed", note: "Soon" },
    { label: "Shipped", note: "Soon" },
    { label: "Delivered", note: range },
  ];

  return (
    <div className="ty-page">
      <header className="ty-top">
        <Link to="/" className="ty-logo" aria-label="YOROMA home">
          <img src={logo} alt="YOROMA" />
        </Link>
        <Link to="/" className="ty-back">
          <ArrowLeft size={15} />
          Back to shopping
        </Link>
      </header>

      <main className="ty-main">
        <section className="ty-hero">
          <div className="ty-arch">
            <span className="ty-check">
              <Check size={34} strokeWidth={2.4} />
            </span>
          </div>
          <p className="ty-eyebrow">ORDER CONFIRMED</p>
          <h1 className="ty-title">Thank you!</h1>
          <p className="ty-sub">
          Your order is being packed with care and will be handed over for dispatch soon.
          </p>
        </section>

        <section className="ty-card">
          <h2 className="ty-h2">Order details</h2>
          <dl className="ty-list">
            <div>
              <dt>Order ID</dt>
              <dd className="ty-id">#{order.id}</dd>
            </div>
            <div>
              <dt>Date</dt>
              <dd>
                {placed.toLocaleDateString("en-IN", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}
              </dd>
            </div>
            <div>
              <dt>Payment</dt>
              <dd>{cod ? "Partial COD" : "Paid online"}</dd>
            </div>
            <div>
              <dt>Estimated delivery</dt>
              <dd>{range}</dd>
            </div>
          </dl>
        </section>

        <section className="ty-card">
          <h2 className="ty-h2">Products</h2>
          <ul className="ty-items">
            {items.map((it, i) => (
              <li key={`${it.name}-${i}`}>
                <div className="ty-item-text">
                  <strong>{it.name}</strong>
                  <span>
                    {it.variant} · Qty {it.qty}
                  </span>
                </div>
                <span className="ty-item-price">₹{it.price * it.qty}</span>
              </li>
            ))}
          </ul>

          <div className="ty-sum">
            <div>
              <span>Item total</span>
              <span>₹{order.subtotal}</span>
            </div>
            {order.discountAmount > 0 && (
  <div>
    <span>Coupon ({order.couponCode})</span>
    <span>− ₹{order.discountAmount}</span>
  </div>
)}
            <div>
              <span>Shipping</span>
              <span>Free</span>
            </div>
            <div className="ty-sum-total">
              <span>Total</span>
              <span>₹{order.total}</span>
            </div>
            {cod ? (
              <>
                <div>
                  <span>Paid now (online)</span>
                  <span>₹{order.paidNow}</span>
                </div>
                <div className="ty-sum-due">
                  <span>Pay on delivery (cash)</span>
                  <span>₹{order.payOnDelivery}</span>
                </div>
              </>
            ) : (
              <div className="ty-sum-due">
                <span>Total paid</span>
                <span>₹{order.paidNow}</span>
              </div>
            )}
          </div>

          <p className="ty-refund">
            {cod
              ? `Your ₹${order.paidNow} advance is non-refundable if you cancel or return this order.`
              : `If you return this order, ₹${Math.min(checkout.advance, order.total)} will be deducted from your refund.`}
          </p>
        </section>

        <div className="ty-two">
          <section className="ty-card">
            <h2 className="ty-h2">Delivery details</h2>
            <div className="ty-address">
              <span className="ty-pin">
                <MapPin size={17} />
              </span>
              <div>
                <strong>{a.name}</strong>
                <span>
                  {a.line1}
                  {a.line2 ? `, ${a.line2}` : ""}
                </span>
                <span>
                  {a.city}, {a.state} – {a.pincode}
                </span>
                <span className="ty-phone">
                  <Phone size={13} />+91 {a.phone}
                </span>
              </div>
            </div>
          </section>

          <section className="ty-card">
            <h2 className="ty-h2">Order status</h2>
            <ol className="ty-steps">
              {steps.map((s) => (
                <li key={s.label} className={s.done ? "ty-step ty-step--done" : "ty-step"}>
                  <i>{s.done && <Check size={11} strokeWidth={3} />}</i>
                  <span className="ty-step-label">{s.label}</span>
                  <span className="ty-step-note">{s.note}</span>
                </li>
              ))}
            </ol>
          </section>
        </div>

      <div className="ty-actions">
  <Link
    to={`/track-order?orderId=${encodeURIComponent(order.id)}`}
    className="yo-btn yo-btn--primary ty-btn"
  >
    <PackageCheck size={18} />
    Track / Manage Order
  </Link>
  <Link to="/" className="yo-btn ty-btn ty-btn--outline">
    <ShoppingBag size={18} />
    Continue shopping
  </Link>
</div>

        <a
          className="ty-help"
          href={wa(`Hi! I have a question about my order #${order.id}.`)}
          target="_blank"
          rel="noopener noreferrer"
        >
          <MessageCircle size={16} />
          Questions? Chat with us
        </a>
      </main>

      <Footer />
    </div>
  );
}
export default ThankYou;