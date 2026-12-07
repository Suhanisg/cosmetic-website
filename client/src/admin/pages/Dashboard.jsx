import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ClipboardList,
  IndianRupee,
  Clock,
  Truck,
  Package,
  Check,
} from "lucide-react";
import { useAdminAuth } from "../AuthContext";
import { api } from "../api";
import "./Dashboard.css";

const STATS = [
  { key: "todayOrders", label: "Today's orders", sub: "Placed today", icon: ClipboardList },
  { key: "todayRevenue", label: "Today's order value", sub: "Placed today", icon: IndianRupee, money: true },
  { key: "pending", label: "Pending orders", sub: "Not shipped yet", icon: Clock },
  {
    key: "readyToShip",
    label: "Ready to ship",
    sub: "Awaiting dispatch",
    icon: Truck,
    to: "/admin/orders?filter=ready",
  },
];

const STEPS = [
  { label: "Database connected", done: true },
  { label: "Admin login & panel layout", done: true },
  { label: "Products — add, edit, photos, shades", done: true },
  { label: "Orders — status & WhatsApp updates", done: true },
  { label: "Wishlist insights", done: false },
  { label: "Reviews, Reels, FAQ & Offers", done: false },
  { label: "Live dashboard numbers", done: true },
];

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

const money = (n) => `₹${n.toLocaleString("en-IN")}`;

export default function Dashboard() {
  const { admin } = useAdminAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const first = (admin?.name || "").split(" ")[0];
  const today = new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const doneCount = STEPS.filter((s) => s.done).length;

  useEffect(() => {
    api("/dashboard")
      .then(setData)
      .catch((e) => setError(e.message));
  }, []);

  return (
    <div className="adm-page">
      <div className="adm-welcome">
        <h2>
          {greeting()}
          {first ? `, ${first}` : ""} 👋
        </h2>
        <p className="adm-muted">{today}</p>
      </div>

      {error && <p className="dsh-error">{error}</p>}

      <div className="adm-stats">
        {STATS.map(({ key, label, sub, icon: Icon, money: isMoney, to }) => {
          const Wrap = to ? Link : "div";
          return (
            <Wrap
              key={key}
              {...(to ? { to } : {})}
              className={`adm-card adm-stat ${to ? "dsh-stat-link" : ""}`}
            >
              <span className="adm-stat-icon">
                <Icon size={20} />
              </span>
              <div>
                <p className="adm-stat-label">{label}</p>
                <p className="adm-stat-value">
                  {data ? (isMoney ? money(data[key]) : data[key]) : "—"}
                </p>
                <p className="dsh-stat-sub">{sub}</p>
              </div>
            </Wrap>
          );
        })}
      </div>

      <div className="adm-grid-2">
        <div className="adm-card">
          <h3 className="adm-card-title">Recent orders</h3>
          {data?.recent.length ? (
            <ul className="dsh-list">
              {data.recent.map((o) => (
                <li key={o._id}>
                  <Link to="/admin/orders">
                    <strong>{o.address.name}</strong>
                    <small>
                      {o.orderNo} · {o.status}
                    </small>
                  </Link>
                  <span>{money(o.total)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <div className="adm-empty">
              <ClipboardList size={30} />
              <p>No orders yet</p>
            </div>
          )}
        </div>

        <div className="adm-card">
          <h3 className="adm-card-title">Top products</h3>
          {data?.top.length ? (
            <ul className="dsh-list">
              {data.top.map((p) => (
                <li key={p._id}>
                  <strong>{p.name}</strong>
                  <span>{p.sold} sold</span>
                </li>
              ))}
            </ul>
          ) : (
            <div className="adm-empty">
              <Package size={30} />
              <p>Nothing to show yet</p>
            </div>
          )}
        </div>
      </div>

      <div className="adm-card">
        <div className="adm-card-head">
          <h3 className="adm-card-title">Setup progress</h3>
          <span className="adm-pill">
            {doneCount} of {STEPS.length} done
          </span>
        </div>
        <div className="adm-progress" aria-hidden="true">
          <span style={{ width: `${(doneCount / STEPS.length) * 100}%` }} />
        </div>
        <ul className="adm-steps">
          {STEPS.map((s) => (
            <li key={s.label} className={s.done ? "adm-step--done" : ""}>
              <span className="adm-step-dot">{s.done && <Check size={12} />}</span>
              {s.label}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}