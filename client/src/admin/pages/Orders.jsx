import { useEffect, useState } from "react";
import { MessageCircle, RefreshCw, Truck } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import { api } from "../api";
import "./Orders.css";

const STATUSES = [
  "confirmed",
  "packed",
  "shipped",
  "in_transit",
  "out_for_delivery",
  "delivered",
  "return_requested",
  "rto",
  "cancelled",
  "returned",
];
const LABELS = {
  confirmed: "Confirmed",
  packed: "Packed",
  shipped: "Shipped",
  in_transit: "In transit",
  out_for_delivery: "Out for delivery",
  delivered: "Delivered",
  return_requested: "Return requested",
  rto: "RTO (returning)",
  cancelled: "Cancelled",
  returned: "Returned",
};
const CLOSED = ["cancelled", "returned"];
const ADVANCE = 50;
const FILTERS = ["all", "ready", ...STATUSES];

const label = (s) => LABELS[s] || s;
const awbOf = (o) => o.awbNumber || o.trackingId || "";
const stamp = (d) => new Date(d).toLocaleString("en-IN");

const whatsappLink = (o) => {
  const awb = awbOf(o);
  const tracking = awb ? ` Delhivery tracking ID: ${awb}.` : "";
  const text = `Hi ${o.address.name}, your YOROMA order ${o.orderNo} is now ${label(o.status).toLowerCase()}.${tracking}`;
  return `https://wa.me/91${o.address.phone}?text=${encodeURIComponent(text)}`;
};

function OrderCard({ order, onSave, onTrack, onShip }) {
  const [awb, setAwb] = useState(awbOf(order));
  const [weight, setWeight] = useState("");
  const [shipping, setShipping] = useState(false);
  const a = order.address;
  const cod = order.method === "cod";
  const hasAwb = Boolean(awbOf(order));
  const ready = ["confirmed", "packed"].includes(order.status) && !hasAwb;
  const history = [...(order.statusHistory || [])].reverse();

  const changeStatus = (e) => {
    const status = e.target.value;
    if (CLOSED.includes(status) && !window.confirm(`Mark ${order.orderNo} as ${status}?`)) {
      return;
    }
    onSave(order, { status });
  };

  const ship = async () => {
    if (shipping) return;
    setShipping(true);
    await onShip(order, weight);
    setShipping(false);
  };

  return (
    <li className="ord-card">
      <div className="ord-head">
        <div>
          <strong>{order.orderNo}</strong>
          <small>{stamp(order.createdAt)}</small>
          {["cancelled", "return_requested"].includes(order.status) && (
            <span className={`ord-badge ord-badge--${order.status}`}>{label(order.status)}</span>
          )}
        </div>
        <select
          className={`ord-status ord-status--${order.status}`}
          value={order.status}
          disabled={CLOSED.includes(order.status)}
          onChange={changeStatus}
        >
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {label(s)}
            </option>
          ))}
        </select>
      </div>

      <div className="ord-body">
        <div>
          {order.items.map((it, i) => (
            <p key={i}>
              {it.name} ({it.variant}) × {it.qty} · ₹{it.price * it.qty}
            </p>
          ))}
        </div>
        <div>
          <p>
            <strong>{a.name}</strong> · {a.phone}
          </p>
          <p>
            {[a.line1, a.line2, a.city, a.state].filter(Boolean).join(", ")} - {a.pincode}
          </p>
        </div>
      </div>

      <p className="ord-pay">
        {cod
          ? `COD · Total ₹${order.total} · Advance paid ₹${order.paidNow} · Collect ₹${order.payOnDelivery}`
          : `Paid online · ₹${order.paidNow}`}
      </p>
      {order.couponCode && (
  <p className="ord-pay">
    Coupon {order.couponCode} · Subtotal ₹{order.subtotal} · Discount -₹{order.discountAmount}
  </p>
)}

      {order.status === "cancelled" && (
        <div className="ord-request">
          <p>
            <strong>Cancel reason:</strong> {order.cancelReason || "Not given"}
          </p>
          <p>
            {cod
              ? `COD advance ₹${order.paidNow} is non-refundable.`
              : `Paid online ₹${order.paidNow}. Check and refund from the Razorpay dashboard.`}
          </p>
        </div>
      )}

      {order.status === "return_requested" && (
        <div className="ord-request">
          <p>
            <strong>Return reason:</strong> {order.returnReason || "Not given"}
          </p>
          {order.returnRequestedAt && <p>Requested: {stamp(order.returnRequestedAt)}</p>}
          <p>Arrange the pickup, then mark it Returned. To reject, change it back to Delivered.</p>
        </div>
      )}

      {order.status === "returned" && (
        <p className="ord-refund">
          {cod
            ? `The ₹${order.paidNow} advance is non-refundable.`
            : `Refund ₹${Math.max(order.total - ADVANCE, 0)} from the Razorpay dashboard.`}
        </p>
      )}

      {order.status === "rto" && (
        <p className="ord-refund">
          Delhivery is returning this parcel to {order.pickupLocation || "the warehouse"}. Mark it
          Returned once it reaches you.
        </p>
      )}

      {hasAwb && (
        <div className="ord-ship-info">
          <p>
            <strong>AWB {awbOf(order)}</strong> · {order.courierName || "Delhivery"}
            {order.pickupLocation ? ` · Pickup: ${order.pickupLocation}` : ""}
          </p>
          {order.estimatedDeliveryRange && order.estimatedDeliveryRange.label && (
            <p>Expected delivery: {order.estimatedDeliveryRange.label}</p>
          )}
          {order.shippedAt && <p>Shipped: {stamp(order.shippedAt)}</p>}
          {order.deliveredAt && <p>Delivered: {stamp(order.deliveredAt)}</p>}
        </div>
      )}

      {order.trackingStatus && (
        <p className="ord-track">
          Delhivery: {order.trackingStatus}
          {order.trackingLocation ? ` · ${order.trackingLocation}` : ""}
          {order.trackingUpdatedAt ? ` · updated ${stamp(order.trackingUpdatedAt)}` : ""}
        </p>
      )}

      {history.length > 0 && (
        <details className="ord-hist">
          <summary>Status history ({history.length})</summary>
          <ol>
            {history.map((h, i) => (
              <li key={i}>
                <span className={`ord-hist-dot ord-status--${h.status}`} />
                <div>
                  <strong>{label(h.status)}</strong>
                  <small>
                    {stamp(h.at)}
                    {h.location ? ` · ${h.location}` : ""}
                    {h.source ? ` · ${h.source}` : ""}
                  </small>
                  {h.note && <p>{h.note}</p>}
                </div>
              </li>
            ))}
          </ol>
        </details>
      )}

      <div className="ord-foot">
        {ready && (
          <>
            <input
              className="ord-weight"
              type="number"
              inputMode="numeric"
              min="10"
              placeholder="Weight in grams (optional)"
              value={weight}
              onChange={(e) => setWeight(e.target.value)}
            />
            <button className="ord-ship-btn" onClick={ship} disabled={shipping}>
              <Truck size={15} />
              {shipping ? "Creating shipment..." : "Ship via Delhivery"}
            </button>
          </>
        )}
        <input
          placeholder="Delhivery AWB / tracking ID"
          value={awb}
          onChange={(e) => setAwb(e.target.value)}
        />
        <button onClick={() => onSave(order, { awbNumber: awb })}>Save</button>
        {hasAwb && (
          <button onClick={() => onTrack(order)}>
            <RefreshCw size={14} /> Refresh tracking
          </button>
        )}
        <a href={whatsappLink(order)} target="_blank" rel="noopener noreferrer">
          <MessageCircle size={15} /> WhatsApp
        </a>
      </div>
    </li>
  );
}

export default function Orders() {
  const [orders, setOrders] = useState([]);
  const [params] = useSearchParams();
  const initial = params.get("filter");
  const [filter, setFilter] = useState(FILTERS.includes(initial) ? initial : "all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api("/orders")
      .then((d) => setOrders(d.orders))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const replace = (updated) =>
    setOrders((list) => list.map((o) => (o._id === updated._id ? updated : o)));

  const save = async (order, body) => {
    setError("");
    try {
      const { order: updated } = await api(`/orders/${order._id}`, { method: "PATCH", body });
      replace(updated);
    } catch (e) {
      setError(e.message);
    }
  };

  const track = async (order) => {
    setError("");
    try {
      const { order: updated } = await api(`/orders/${order._id}/track`, { method: "POST" });
      replace(updated);
    } catch (e) {
      setError(e.message);
    }
  };

  const ship = async (order, weight) => {
    if (!window.confirm(`Create a Delhivery shipment for ${order.orderNo}?`)) return;
    setError("");
    try {
      const body = weight ? { weightGrams: Number(weight) } : {};
      const { order: updated } = await api(`/orders/${order._id}/ship`, { method: "POST", body });
      replace(updated);
    } catch (e) {
      setError(e.message);
    }
  };

  const shown = orders.filter((o) => {
    if (filter === "all") return true;
    if (filter === "ready") {
      return ["confirmed", "packed"].includes(o.status) && !awbOf(o);
    }
    return o.status === filter;
  });

  return (
    <div className="ord-page">
      <div className="ord-top">
        <p>{shown.length} orders</p>
        <select value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="all">All orders</option>
          <option value="ready">Ready to ship</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {label(s)}
              {["cancelled", "return_requested"].includes(s)
                ? ` (${orders.filter((o) => o.status === s).length})`
                : ""}
            </option>
          ))}
        </select>
      </div>

      {error && <p className="ord-error">{error}</p>}

      {loading ? (
        <p>Loading...</p>
      ) : !shown.length ? (
        <p className="ord-empty">No orders yet</p>
      ) : (
        <ul className="ord-list">
          {shown.map((o) => (
            <OrderCard key={o._id} order={o} onSave={save} onTrack={track} onShip={ship} />
          ))}
        </ul>
      )}
    </div>
  );
}