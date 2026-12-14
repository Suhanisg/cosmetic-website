import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ExternalLink, MessageCircle, Search, X } from "lucide-react";
import Announcement from "../components/Announcement";
import Header from "../components/Header";
import Footer from "../components/Footer";
import { brand } from "../data/brand";
import { cancelOrder, lookupOrder, returnOrder } from "../data/orderApi";
import "./Landing.css";
import "./TrackOrder.css";

const LABELS = {
  pending_payment: "Order placed",
  confirmed: "Confirmed",
  packed: "Packed",
  shipped: "Shipped",
  in_transit: "In transit",
  out_for_delivery: "Out for delivery",
  delivered: "Delivered",
  return_requested: "Return requested",
  returned: "Returned",
  rto: "Returning to seller",
  cancelled: "Cancelled",
};

const CANCEL_REASONS = [
  "Ordered by mistake",
  "Want to change the address",
  "Want to change the product",
  "Delivery is taking too long",
  "Other",
];

const RETURN_REASONS = [
  "Product arrived damaged or leaked",
  "Wrong product received",
  "Product is defective",
  "Other",
];

const day = (d) =>
  new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

const when = (d) =>
  new Date(d).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });

function ActionModal({ type, busy, error, onClose, onSubmit }) {
  const isReturn = type === "return";
  const [choice, setChoice] = useState("");
  const [details, setDetails] = useState("");

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && !busy && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [busy, onClose]);

  const needsDetails = isReturn && choice === "Other" && details.trim().length < 3;
  const blocked = busy || (isReturn && (!choice || needsDetails));
  const reason = [choice, details.trim()].filter(Boolean).join(" - ");

  return (
    <div className="tko-overlay" onClick={() => !busy && onClose()}>
      <div
        className="tko-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="tko-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <button type="button" className="tko-close" onClick={onClose} disabled={busy} aria-label="Close">
          <X size={18} />
        </button>
        <h2 id="tko-modal-title">{isReturn ? "Request a return" : "Cancel this order?"}</h2>
        <p>
          {isReturn
            ? "Opened or used products cannot be returned unless they arrived damaged or wrong."
            : "This cannot be undone."}
        </p>

        <label className="tko-field">
          <span>Reason {isReturn ? "" : "(optional)"}</span>
          <select value={choice} onChange={(e) => setChoice(e.target.value)}>
            <option value="">Select a reason</option>
            {(isReturn ? RETURN_REASONS : CANCEL_REASONS).map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </label>

        <label className="tko-field">
          <span>Details {isReturn && choice === "Other" ? "" : "(optional)"}</span>
          <textarea rows={3} maxLength={200} value={details} onChange={(e) => setDetails(e.target.value)} />
        </label>

        {error && <p className="tko-error">{error}</p>}

        <div className="tko-modal-actions">
          <button type="button" className="tko-btn tko-btn--line" onClick={onClose} disabled={busy}>
            {isReturn ? "Close" : "Keep order"}
          </button>
          <button type="button" className="tko-btn" onClick={() => onSubmit(reason)} disabled={blocked}>
            {busy ? "Please wait..." : isReturn ? "Submit request" : "Cancel order"}
          </button>
        </div>
      </div>
    </div>
  );
}

function OrderResult({ order, onAction }) {
  const cod = order.paymentMethod === "cod";
  const closed = ["cancelled", "returned", "return_requested", "rto"].includes(order.status);
  const digits = String(brand.whatsapp || brand.phone).replace(/\D/g, "").slice(-10);
  const message = `Hi! I need help with my order ${order.orderNo}.${order.awb ? ` Tracking ID: ${order.awb}.` : ""}`;

  return (
    <>
      <section className="tko-card">
        <div className="tko-row tko-row--top">
          <div>
            <strong className="tko-id">{order.orderNo}</strong>
            <small>Placed on {day(order.createdAt)}</small>
          </div>
          <span className={`tko-badge tko-badge--${order.status}`}>{LABELS[order.status] || order.status}</span>
        </div>
        {order.refundNote && <p className="tko-note">{order.refundNote}</p>}

        <ol className="tko-timeline">
          {order.statusHistory.map((h, i) => (
            <li key={`${h.status}-${i}`}>
              <strong>{LABELS[h.status] || h.status}</strong>
              <small>
                {when(h.at)}
                {h.location ? ` · ${h.location}` : ""}
              </small>
              {h.note && <p>{h.note}</p>}
            </li>
          ))}
        </ol>
      </section>

      <section className="tko-card">
        <h2>Shipment</h2>
        {order.awb ? (
          <>
            <div className="tko-row">
              <span>{order.courierName} AWB</span>
              <strong>{order.awb}</strong>
            </div>
            {order.expectedDelivery && order.status !== "delivered" && !closed && (
              <div className="tko-row">
                <span>Expected delivery</span>
                <strong>{order.expectedDelivery}</strong>
              </div>
            )}
            {order.deliveredAt && (
              <div className="tko-row">
                <span>Delivered on</span>
                <strong>{day(order.deliveredAt)}</strong>
              </div>
            )}
            <a className="tko-btn" href={order.trackUrl} target="_blank" rel="noopener noreferrer">
              <ExternalLink size={16} />
              Track on Delhivery
            </a>
          </>
        ) : (
          <p className="tko-muted">
            {order.status === "cancelled"
              ? "This order was cancelled and will not be shipped."
              : closed || order.status === "delivered"
                ? "No tracking ID is available for this order."
                : "Shipment not dispatched yet — tracking ID will appear here once shipped."}
          </p>
        )}
      </section>

      <section className="tko-card">
        <h2>Order summary</h2>
        {order.items.map((it, i) => (
          <div className="tko-row" key={i}>
            <span>
              {it.name}
              <small>
                {it.variant} · Qty {it.qty}
              </small>
            </span>
            <strong>₹{it.price * it.qty}</strong>
          </div>
        ))}
        <hr />
        {order.discountAmount > 0 && (
          <div className="tko-row">
            <span>Coupon ({order.couponCode})</span>
            <strong>− ₹{order.discountAmount}</strong>
          </div>
        )}
        <div className="tko-row">
          <span>Total</span>
          <strong>₹{order.totalAmount}</strong>
        </div>
        <div className="tko-row">
          <span>{cod ? "Advance paid online" : "Paid online"}</span>
          <strong>₹{order.paidNow}</strong>
        </div>
        {cod && !["cancelled", "delivered", "returned", "return_requested", "rto"].includes(order.status) && (
          <div className="tko-row">
            <span>Pay on delivery</span>
            <strong>₹{order.payOnDelivery}</strong>
          </div>
        )}
        <p className="tko-muted">{order.paymentStatus}</p>
      </section>

      <div className="tko-actions">
        {order.canCancel && (
          <button type="button" className="tko-btn tko-btn--line" onClick={() => onAction("cancel")}>
            Cancel Order
          </button>
        )}
        {order.canReturn && (
          <button type="button" className="tko-btn tko-btn--line" onClick={() => onAction("return")}>
            Request Return
          </button>
        )}
        <a
          className="tko-btn tko-btn--line"
          href={`https://wa.me/91${digits}?text=${encodeURIComponent(message)}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          <MessageCircle size={16} />
          Need Help on WhatsApp
        </a>
        {order.canReturn && <p className="tko-muted">Returns can be requested till {day(order.returnUntil)}.</p>}
      </div>
    </>
  );
}

function TrackOrder() {
  const [params] = useSearchParams();
  const [orderId, setOrderId] = useState(params.get("orderId") || "");
  const [phone, setPhone] = useState("");
  const [verified, setVerified] = useState(null);
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [action, setAction] = useState("");
  const [actionError, setActionError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    document.title = "Track Order · YOROMA";
  }, []);

  const search = async (e) => {
    e.preventDefault();
    if (loading) return;
    const body = { orderId: orderId.trim(), phone };
    if (!body.orderId || phone.length !== 10) {
      setError("Enter your order ID and 10 digit mobile number.");
      return;
    }
    setLoading(true);
    setError("");
    setOrder(null);
    try {
      setOrder(await lookupOrder(body));
      setVerified(body);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const openAction = (type) => {
    setActionError("");
    setAction(type);
  };

  const submitAction = async (reason) => {
    setBusy(true);
    setActionError("");
    try {
      const send = action === "return" ? returnOrder : cancelOrder;
      setOrder(await send({ ...verified, reason }));
      setAction("");
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="lp-page tko-page">
      <Announcement />
      <Header />

      <main className="tko-main">
        <div className="tko-head">
          <h1>Track / Manage Order</h1>
          <p>Enter your order ID and the mobile number used at checkout.</p>
        </div>

        <form className="tko-card" onSubmit={search} noValidate>
          <label className="tko-field">
            <span>Order ID</span>
            <input value={orderId} onChange={(e) => setOrderId(e.target.value)} placeholder="YOR-XXXXXXXXXX" />
          </label>
          <label className="tko-field">
            <span>Phone number</span>
            <input
              inputMode="numeric"
              autoComplete="tel-national"
              maxLength={10}
              value={phone}
              onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
              placeholder="10 digit number"
            />
          </label>
          {error && <p className="tko-error">{error}</p>}
          <button type="submit" className="tko-btn" disabled={loading}>
            <Search size={16} />
            {loading ? "Checking..." : "Track order"}
          </button>
        </form>

        {order && <OrderResult order={order} onAction={openAction} />}
      </main>

      {action && (
        <ActionModal
          type={action}
          busy={busy}
          error={actionError}
          onClose={() => setAction("")}
          onSubmit={submitAction}
        />
      )}

      <Footer />
    </div>
  );
}

export default TrackOrder;
