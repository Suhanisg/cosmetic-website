import {
  ClipboardList,
  IndianRupee,
  Clock,
  AlertTriangle,
  Package,
  Check,
} from "lucide-react";
import { useAdminAuth } from "../AuthContext";

const STATS = [
  { label: "Today's orders", icon: ClipboardList },
  { label: "Today's revenue", icon: IndianRupee },
  { label: "Pending orders", icon: Clock },
  { label: "Low stock items", icon: AlertTriangle },
];

const STEPS = [
  { label: "Database connected", done: true },
  { label: "Admin login & panel layout", done: true },
  { label: "Products — add, edit, photos, shades", done: false },
  { label: "Orders — status & WhatsApp updates", done: false },
  { label: "Wishlist insights", done: false },
  { label: "Reviews, Reels, FAQ & Offers", done: false },
  { label: "Live dashboard numbers", done: false },
];

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

export default function Dashboard() {
  const { admin } = useAdminAuth();
  const first = (admin?.name || "").split(" ")[0];
  const today = new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const doneCount = STEPS.filter((s) => s.done).length;

  return (
    <div className="adm-page">
      <div className="adm-welcome">
        <h2>
          {greeting()}
          {first ? `, ${first}` : ""} 👋
        </h2>
        <p className="adm-muted">{today}</p>
      </div>

      <div className="adm-stats">
        {STATS.map(({ label, icon: Icon }) => (
          <div key={label} className="adm-card adm-stat">
            <span className="adm-stat-icon">
              <Icon size={20} />
            </span>
            <div>
              <p className="adm-stat-label">{label}</p>
              <p className="adm-stat-value">—</p>
            </div>
          </div>
        ))}
      </div>

      <div className="adm-grid-2">
        <div className="adm-card">
          <h3 className="adm-card-title">Recent orders</h3>
          <div className="adm-empty">
            <ClipboardList size={30} />
            <p>No orders yet</p>
            <small>
              Orders will show up here once checkout is connected to the
              database.
            </small>
          </div>
        </div>

        <div className="adm-card">
          <h3 className="adm-card-title">Top products</h3>
          <div className="adm-empty">
            <Package size={30} />
            <p>Nothing to show yet</p>
            <small>Your best sellers will appear here after the first orders.</small>
          </div>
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