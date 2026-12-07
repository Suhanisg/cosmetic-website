import { useEffect, useState } from "react";
import { MessageCircle, RefreshCw } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import { api } from "../api";
import "./Orders.css";

const STATUSES = ["confirmed", "packed", "shipped", "delivered", "cancelled", "returned"];
const CLOSED = ["cancelled", "returned"];
const ADVANCE = 50;
const FILTERS = ["all", "ready", ...STATUSES];

const label = (s) => s.charAt(0).toUpperCase() + s.slice(1);

const whatsappLink = (o) => {
  const tracking = o.trackingId ? ` Delhivery tracking ID: ${o.trackingId}.` : "";
  const text = `Hi ${o.address.name}, your YOROMA order ${o.orderNo} is now ${o.status}.${tracking}`;
  return `https://wa.me/91${o.address.phone}?text=${encodeURIComponent(text)}`;
};

function OrderCard({ order, onSave, onTrack }) {
  const [tracking, setTracking] = useState(order.trackingId || "");
  const a = order.address;
  const cod = order.method === "cod";

  const changeStatus = (e) => {
    const status = e.target.value;
    if (CLOSED.includes(status) && !window.confirm(`Mark ${order.orderNo} as ${status}?`)) {
      return;
    }
    onSave(order, { status });
  };

  return (
    <li className="ord-card">
      <div className="ord-head">
        <div>
          <strong>{order.orderNo}</strong>
          <small>{new Date(order.createdAt).toLocaleString("en-IN")}</small>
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

      {order.status === "returned" && (
        <p className="ord-refund">
          {cod
            ? `The ₹${order.paidNow} advance is non-refundable.`
            : `Refund ₹${Math.max(order.total - ADVANCE, 0)} from the Razorpay dashboard.`}
        </p>
      )}

      {order.trackingStatus && (
        <p className="ord-track">
          Delhivery: {order.trackingStatus}
          {order.trackingLocation ? ` · ${order.trackingLocation}` : ""}
          {order.trackingUpdatedAt
            ? ` · updated ${new Date(order.trackingUpdatedAt).toLocaleString("en-IN")}`
            : ""}
        </p>
      )}

      <div className="ord-foot">
        <input
          placeholder="Delhivery tracking ID"
          value={tracking}
          onChange={(e) => setTracking(e.target.value)}
        />
        <button onClick={() => onSave(order, { trackingId: tracking })}>Save</button>
        {order.trackingId && (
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

  const save = async (order, body) => {
    setError("");
    try {
      const { order: updated } = await api(`/orders/${order._id}`, { method: "PATCH", body });
      setOrders((list) => list.map((o) => (o._id === updated._id ? updated : o)));
    } catch (e) {
      setError(e.message);
    }
  };

  const track = async (order) => {
    setError("");
    try {
      const { order: updated } = await api(`/orders/${order._id}/track`, { method: "POST" });
      setOrders((list) => list.map((o) => (o._id === updated._id ? updated : o)));
    } catch (e) {
      setError(e.message);
    }
  };

  const shown = orders.filter((o) => {
    if (filter === "all") return true;
    if (filter === "ready") {
      return ["confirmed", "packed"].includes(o.status) && !o.trackingId;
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
            <OrderCard key={o._id} order={o} onSave={save} onTrack={track} />
          ))}
        </ul>
      )}
    </div>
  );
}