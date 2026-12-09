import { useCallback, useEffect, useRef, useState } from "react";
import {
  Heart,
  Phone,
  Star,
  MessageCircle,
  Check,
  RotateCcw,
  Inbox,
  AlertCircle,
} from "lucide-react";
import { api } from "../api";
import "./Wishlist.css";

const TABS = [
  { id: "pending", label: "Pending" },
  { id: "followed", label: "Followed up" },
  { id: "all", label: "All" },
];

const fmtPhone = (p) => `+91 ${p.slice(0, 5)} ${p.slice(5)}`;

const fmtDate = (d) =>
  new Date(d).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });

const listNames = (n) =>
  n.length <= 1
    ? n[0] || ""
    : n.length === 2
    ? `${n[0]} and ${n[1]}`
    : `${n.slice(0, -1).join(", ")} and ${n[n.length - 1]}`;

// WhatsApp ka pehle se likha message
const waLink = (lead) => {
  const names = [...new Set(lead.items.map((i) => i.productName))];
  const text = `Hi! We noticed you saved ${listNames(
    names
  )} on Yoroma. Would you like help placing your order or an exclusive offer on it?`;
  return `https://wa.me/91${lead.phone}?text=${encodeURIComponent(text)}`;
};

function Stat({ icon, label, value, note }) {
  return (
    <div className="wl-card wl-stat">
      <span className="wl-stat-ico">{icon}</span>
      <div className="wl-stat-text">
        <span className="wl-stat-label">{label}</span>
        <strong className="wl-stat-value">{value}</strong>
        {note && <span className="wl-stat-note">{note}</span>}
      </div>
    </div>
  );
}

export default function Wishlist() {
  const [summary, setSummary] = useState(null);
  const [leads, setLeads] = useState([]);
  const [counts, setCounts] = useState({ all: 0, pending: 0, followed: 0 });
  const [tab, setTab] = useState("pending");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
    const [confirming, setConfirming] = useState("");
  const [toast, setToast] = useState("");
  const first = useRef(true);

  const notify = (t) => {
    setToast(t);
    setTimeout(() => setToast(""), 2600);
  };

  const loadSummary = useCallback(async () => {
    try {
      setSummary(await api("/wishlist/summary"));
    } catch (e) {
      setError(e.message);
    }
  }, []);

  const loadLeads = useCallback(async () => {
    try {
      const d = await api(`/wishlist/leads?status=${tab}`);
      setLeads(d.leads);
      setCounts(d.counts);
      // pehli baar: pending khaali ho to sab dikhao
      if (first.current) {
        first.current = false;
        if (tab === "pending" && d.counts.pending === 0 && d.counts.all > 0) {
          setTab("all");
        }
      }
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [tab]);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  useEffect(() => {
    setError("");
    loadLeads();
  }, [loadLeads]);

  const setStatus = async (lead, followedUp, msg) => {
    setBusy(lead.phone);
    try {
      await api(`/wishlist/leads/${lead.phone}`, {
        method: "PATCH",
        body: { followedUp },
      });
      notify(msg);
      await loadLeads();
    } catch (e) {
      notify(e.message);
    } finally {
      setBusy("");
    }
  };

  // WhatsApp kholo. Status tab badlega jab aap "Yes, sent" dabaoge
  const sendWhatsApp = (lead) => {
    window.open(waLink(lead), "_blank", "noopener,noreferrer");
    setConfirming(lead.phone);
  };

  const confirmSent = async (lead) => {
    setBusy(lead.phone);
    try {
      await api(`/wishlist/leads/${lead.phone}`, {
        method: "PATCH",
        body: { followedUp: true, logSent: true },
      });
      notify("Saved as followed up");
      setConfirming("");
      await loadLeads();
    } catch (e) {
      notify(e.message);
    } finally {
      setBusy("");
    }
  };

  const products = summary?.products || [];
  const max = Math.max(1, ...products.map((p) => p.saves));

  return (
    <div className="adm-page wl-page">
      {error && (
        <div className="adm-alert adm-alert--error" role="alert">
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {/* ===== summary cards ===== */}
      <div className="wl-stats">
        <Stat
          icon={<Heart size={20} />}
          label="Total Wishlists"
          value={summary ? summary.totalSaves : "–"}
          note="Product saves from all visitors"
        />
        <Stat
          icon={<Phone size={20} />}
          label="Leads with WhatsApp Number"
          value={summary ? summary.leadsWithPhone : "–"}
          note="Unique numbers captured"
        />
        <Stat
          icon={<Star size={20} />}
          label="Most Wishlisted Product"
          value={summary ? summary.top?.name || "No data yet" : "–"}
          note={summary?.top ? `${summary.top.saves} saves` : ""}
        />
      </div>

      {/* ===== A: product demand ===== */}
      <section className="wl-card">
        <h2 className="wl-h2">Product demand</h2>
        <p className="wl-sub">Which products customers are saving the most.</p>

        {products.length === 0 ? (
          <div className="wl-empty">
            <Inbox size={26} />
            <p>No wishlist activity yet.</p>
          </div>
        ) : (
          <div className="wl-scroll">
            <table className="wl-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Total saves</th>
                  <th>Leads with phone</th>
                  <th>Orders</th>
                </tr>
              </thead>
              <tbody>
                {products.map((p) => (
                  <tr key={p.productId}>
                    <td className="wl-name">{p.name}</td>
                    <td>
                      <div className="wl-saves">
                        <strong>{p.saves}</strong>
                        <span className="wl-bar">
                          <i style={{ width: `${(p.saves / max) * 100}%` }} />
                        </span>
                      </div>
                    </td>
                    <td>{p.leads}</td>
                    <td>{p.orders}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* ===== B: leads ===== */}
      <section className="wl-card">
        <h2 className="wl-h2">Wishlist leads</h2>
        <p className="wl-sub">
          People who left their WhatsApp number. Message them about the products
          they saved.
        </p>

        <div className="wl-tabs" role="tablist">
          {TABS.map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={tab === t.id}
              className={`wl-tab ${tab === t.id ? "wl-tab--on" : ""}`}
              onClick={() => {
                setLoading(true);
                setTab(t.id);
              }}
            >
              {t.label}
              <span>{counts[t.id]}</span>
            </button>
          ))}
        </div>

        {loading ? (
          <div className="wl-center">
            <span className="adm-spinner" />
          </div>
        ) : leads.length === 0 ? (
          <div className="wl-empty">
            <Inbox size={26} />
            <p>
              {tab === "followed"
                ? "No followed up leads yet."
                : "No leads here. Customers who share their number while wishlisting will show up."}
            </p>
          </div>
        ) : (
          <div className="wl-scroll">
            <table className="wl-table wl-table--leads">
              <thead>
                <tr>
                  <th>Phone number</th>
                  <th>Wishlisted product(s)</th>
                  <th>Saved</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {leads.map((l) => {
                  const shown = l.items.slice(0, 3);
                  const rest = l.items.length - shown.length;
                  return (
                    <tr key={l.phone}>
                      <td className="wl-phone">{fmtPhone(l.phone)}</td>
                      <td>
                        <div className="wl-chips">
                          {shown.map((i) => (
                            <span key={i.productId} className="wl-chip">
                              {i.productName}
                              {i.productPrice > 0 && ` · ₹${i.productPrice}`}
                            </span>
                          ))}
                          {rest > 0 && (
                            <span className="wl-chip wl-chip--more">
                              +{rest} more
                            </span>
                          )}
                        </div>
                      </td>
                                           <td>
                        <span
                          className={`wl-pill ${
                            l.followedUp ? "wl-pill--done" : "wl-pill--pending"
                          }`}
                        >
                          {l.followedUp ? "Followed up" : "Pending"}
                        </span>
                        {l.followUpCount > 0 && (
                          <span className="wl-sent">
                            Messaged {l.followUpCount}× ·{" "}
                            {fmtDate(l.lastFollowedUpAt)}
                          </span>
                        )}
                      </td>
                                            <td>
                        {confirming === l.phone ? (
                          <div className="wl-confirm">
                            <span>Message sent?</span>
                            <button
                              className="wl-btn wl-btn--primary"
                              disabled={busy === l.phone}
                              onClick={() => confirmSent(l)}
                            >
                              Yes, sent
                            </button>
                            <button
                              className="wl-btn"
                              onClick={() => setConfirming("")}
                            >
                              Not sent
                            </button>
                          </div>
                        ) : (
                          <div className="wl-actions">
                            <button
                              className="wl-btn wl-btn--primary"
                              disabled={busy === l.phone}
                              onClick={() => sendWhatsApp(l)}
                            >
                              <MessageCircle size={15} />
                              {l.followedUp || l.followUpCount > 0
                                ? "Send again"
                                : "Send WhatsApp"}
                            </button>
                            <button
                              className="wl-btn"
                              disabled={busy === l.phone}
                              onClick={() =>
                                setStatus(
                                  l,
                                  !l.followedUp,
                                  l.followedUp
                                    ? "Moved back to pending"
                                    : "Marked as followed up"
                                )
                              }
                              title={
                                l.followedUp
                                  ? "Mark as pending"
                                  : "Mark as followed up"
                              }
                            >
                              {l.followedUp ? (
                                <RotateCcw size={15} />
                              ) : (
                                <Check size={15} />
                              )}
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {toast && <div className="wl-toast">{toast}</div>}
    </div>
  );
}