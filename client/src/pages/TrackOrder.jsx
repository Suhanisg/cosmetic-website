import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ArrowLeft, ChevronRight, ExternalLink, MessageCircle, Search, X } from "lucide-react";
import Announcement from "../components/Announcement";
import Header from "../components/Header";
import Footer from "../components/Footer";
import { brand } from "../data/brand";
import { cancelOrder, findOrdersByPhone, lookupOrder, returnOrder } from "../data/orderApi";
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


  const CANCEL_FEE = 50;
const toPhone = (value) => value.replace(/\D/g, "").slice(-10);

const whatsapp = (message) => {
  const digits = String(brand.whatsapp || brand.phone).replace(/\D/g, "").slice(-10);
  return `https://wa.me/91${digits}?text=${encodeURIComponent(message)}`;
};

function PhoneField({ value, onChange }) {
  return (
    <label className="tko-field">
      <span>Phone number</span>
      <input
        type="tel"
        inputMode="tel"
        autoComplete="tel-national"
        maxLength={16}
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/[^\d+\s-]/g, ""))}
        placeholder="10 digit number"
      />
    </label>
  );
}

function OrderList({ orders, onSelect, loading }) {
  return (
    <div className="tko-list">
      <p className="tko-muted">
        {orders.length} {orders.length === 1 ? "order" : "orders"} found
      </p>
      {orders.map((o) => (
        <button
          type="button"
          className="tko-card tko-item"
          key={o.orderId}
          onClick={() => onSelect(o.orderId)}
          disabled={loading}
        >
          <span className="tko-row tko-row--top">
            <span>
              <strong className="tko-id">{o.orderId}</strong>
              <small>{day(o.createdAt)}</small>
            </span>
            <span className={`tko-badge tko-badge--${o.status}`}>{LABELS[o.status] || o.status}</span>
          </span>
          <span className="tko-row">
            <span>
              {o.itemsSummary.names.join(", ")}
              <small>
                {o.itemsSummary.count} {o.itemsSummary.count === 1 ? "item" : "items"} · {o.city}, {o.state}
              </small>
              <small>{o.paymentStatus}</small>
              {o.awb && (
                <small>
                  {o.courierName} AWB: {o.awb}
                </small>
              )}
              {o.expectedDelivery && ["shipped", "in_transit", "out_for_delivery"].includes(o.status) && (
                <small>Expected: {o.expectedDelivery}</small>
              )}
            </span>
            <strong>₹{o.totalAmount}</strong>
          </span>
          <span className="tko-view">
            View order
            <ChevronRight size={15} />
          </span>
        </button>
      ))}
    </div>
  );
}

function ActionModal({ type, order, busy, error, onClose, onSubmit }) {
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

{!isReturn && (
  <div className="tko-warn">
    <strong>₹{CANCEL_FEE} cancellation fee applies</strong>
    <span>
      ₹{CANCEL_FEE} will be deducted from your refund, whether you paid online or an advance for COD.
      {order.paidNow > CANCEL_FEE
        ? ` You will get ₹${order.paidNow - CANCEL_FEE} back.`
        : " No refund will be due on this order."}
    </span>
  </div>
)}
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
          <button type="button" className="tko-btn" onClick={() => onSubmit({ reason })} disabled={blocked}>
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
          href={whatsapp(message)}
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
  const linkedId = params.get("orderId") || "";
  const [mode, setMode] = useState(linkedId ? "id" : "phone");
  const [orderId, setOrderId] = useState(linkedId);
  const [phone, setPhone] = useState("");
  const [pincode, setPincode] = useState("");
  const [orders, setOrders] = useState(null);
  const [listPhone, setListPhone] = useState("");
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

  useEffect(() => {
    if (!linkedId) return;
    setMode("id");
    setOrderId(linkedId);
    setOrder(null);
    setError("");
  }, [linkedId]);

  const run = async (task) => {
    setLoading(true);
    setError("");
    try {
      await task();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const openOrder = (body) =>
    run(async () => {
      setOrder(await lookupOrder(body));
      setVerified(body);
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

  const search = (e) => {
    e.preventDefault();
    if (loading) return;
    const number = toPhone(phone);
    if (!/^[6-9]\d{9}$/.test(number)) {
      setError("Enter a valid 10 digit mobile number.");
      return;
    }
    if (mode === "id") {
      if (!orderId.trim()) {
        setError("Enter your order ID.");
        return;
      }
      setOrder(null);
      openOrder({ orderId: orderId.trim(), phone: number });
      return;
    }
    if (pincode.length !== 6) {
      setError("Enter the 6 digit delivery pincode.");
      return;
    }
    setOrder(null);
    setOrders(null);
    run(async () => {
      const data = await findOrdersByPhone({ phone: number, pincode });
      setOrders(data.orders);
      setListPhone(number);
    });
  };

  const switchMode = (next) => {
    setMode(next);
    setOrder(null);
    setError("");
  };

  const openAction = (type) => {
    setActionError("");
    setAction(type);
  };

  const submitAction = async (details) => {
    setBusy(true);
    setActionError("");
    try {
      const send = action === "return" ? returnOrder : cancelOrder;
      const updated = await send({ ...verified, ...details });
      setOrder(updated);
      setOrders((list) =>
        list ? list.map((o) => (o.orderId === updated.orderNo ? { ...o, status: updated.status } : o)) : list
      );
      setAction("");
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const fromList = mode === "phone" && order;

  return (
    <div className="lp-page tko-page">
      <Announcement />
      <Header />

      <main className="tko-main">
        <div className="tko-head">
          <h1>Track / Manage Order</h1>
          <p>
            {mode === "phone"
              ? "Enter the mobile number and delivery pincode used at checkout."
              : "Enter your order ID and the mobile number used at checkout."}
          </p>
        </div>

        {fromList ? (
          <button type="button" className="tko-back" onClick={() => setOrder(null)}>
            <ArrowLeft size={15} />
            Back to my orders
          </button>
        ) : (
          <>
            <div className="tko-tabs">
              <button
                type="button"
                className={mode === "phone" ? "tko-tab tko-tab--on" : "tko-tab"}
                aria-pressed={mode === "phone"}
                onClick={() => switchMode("phone")}
              >
                By phone number
              </button>
              <button
                type="button"
                className={mode === "id" ? "tko-tab tko-tab--on" : "tko-tab"}
                aria-pressed={mode === "id"}
                onClick={() => switchMode("id")}
              >
                By order ID
              </button>
            </div>

            <form className="tko-card" onSubmit={search} noValidate>
              {mode === "id" && (
                <label className="tko-field">
                  <span>Order ID</span>
                  <input value={orderId} onChange={(e) => setOrderId(e.target.value)} placeholder="YOR-XXXXXXXXXX" />
                </label>
              )}
              <PhoneField value={phone} onChange={setPhone} />
              {mode === "phone" && (
                <label className="tko-field">
                  <span>Delivery pincode</span>
                  <input
                    inputMode="numeric"
                    autoComplete="postal-code"
                    maxLength={6}
                    value={pincode}
                    onChange={(e) => setPincode(e.target.value.replace(/\D/g, ""))}
                    placeholder="6 digit pincode"
                  />
                </label>
              )}
              {error && <p className="tko-error">{error}</p>}
              <button type="submit" className="tko-btn" disabled={loading}>
                <Search size={16} />
                {loading ? "Checking..." : mode === "phone" ? "Find My Orders" : "Track order"}
              </button>
            </form>
          </>
        )}

        {mode === "phone" && !order && orders && orders.length > 0 && (
          <OrderList
            orders={orders}
            loading={loading}
            onSelect={(id) => openOrder({ orderId: id, phone: listPhone })}
          />
        )}

        {mode === "phone" && !order && orders && orders.length === 0 && (
          <div className="tko-card tko-empty">
            <p>No orders found for these details. Double-check the phone number and pincode used at checkout or contact support on WhatsApp.</p>
            <a
              className="tko-btn tko-btn--line"
              href={whatsapp("Hi! I cannot find my order. Please help.")}
              target="_blank"
              rel="noopener noreferrer"
            >
              <MessageCircle size={16} />
              Contact on WhatsApp
            </a>
          </div>
        )}

        {order && <OrderResult order={order} onAction={openAction} />}
      </main>

      {action && (
        <ActionModal
  type={action}
  order={order}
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
