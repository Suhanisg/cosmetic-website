import { useCallback, useEffect, useState } from "react";
import { MessageCircle, Trash2 } from "lucide-react";
import { api } from "../api";
import "./AdminCarts.css";

const TABS = [
  { key: "", label: "All" },
  { key: "new", label: "New" },
  { key: "contacted", label: "Contacted" },
];

const STATUS = [
  { key: "new", label: "New" },
  { key: "contacted", label: "Contacted" },
];

const rupee = (n) => `₹${Number(n || 0).toLocaleString("en-IN")}`;

const when = (d) =>
  new Date(d).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });

const lineText = (i) => `${i.qty} x ${i.name}${i.variant ? ` (${i.variant})` : ""}`;

const waLink = (lead) => {
  const list = lead.items.map((i) => `- ${lineText(i)}`).join("\n");
  const msg =
    `Hi ${lead.customerName}, this is Yoroma. Thank you for saving your cart with us.\n\n` +
    `${list}\n\nSubtotal: ${rupee(lead.subtotal)}\n\n` +
    `Would you like any help completing your order? We are happy to assist.`;
  return `https://wa.me/91${lead.whatsappNumber}?text=${encodeURIComponent(msg)}`;
};

function Summary({ items }) {
  const shown = items.slice(0, 3);
  const extra = items.length - shown.length;
  return (
    <ul className="acr-items">
      {shown.map((i, n) => (
        <li key={n}>{lineText(i)}</li>
      ))}
      {extra > 0 && <li className="acr-more">+{extra} more</li>}
    </ul>
  );
}

export default function AdminCarts() {
  const [data, setData] = useState(null);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(
    () =>
      api(`/carts${status ? `?status=${status}` : ""}`)
        .then((d) => {
          setData(d);
          setError("");
        })
        .catch((e) => setError(e.message)),
    [status]
  );

  useEffect(() => {
    load();
  }, [load]);

  const patch = (id, next) => {
    setData((d) => ({
      ...d,
      items: d.items.map((i) => (i.id === id ? { ...i, status: next } : i)),
    }));
    return api(`/carts/${id}`, { method: "PATCH", body: { status: next } })
      .then(load)
      .catch((e) => {
        setError(e.message);
        load();
      });
  };

  const followUp = (lead) => {
    window.open(waLink(lead), "_blank", "noopener,noreferrer");
    setData((d) => ({
      ...d,
      items: d.items.map((i) =>
        i.id === lead.id ? { ...i, status: "contacted", followUps: (i.followUps || 0) + 1 } : i
      ),
    }));
    api(`/carts/${lead.id}/followup`, { method: "POST" })
      .then(load)
      .catch((e) => {
        setError(e.message);
        load();
      });
  };

  const remove = (lead) => {
    if (!window.confirm(`Delete the saved cart of ${lead.customerName}?`)) return;
    api(`/carts/${lead.id}`, { method: "DELETE" })
      .then(load)
      .catch((e) => setError(e.message));
  };

  if (!data && !error) return <p className="acr-state">Loading…</p>;

  const counts = data?.counts || { total: 0, new: 0, contacted: 0 };
  const top = data?.top || [];
  const items = data?.items || [];
  const max = Math.max(1, ...top.map((t) => t.count));

  return (
    <div className="acr-page">
      {error && <p className="acr-error">{error}</p>}

      <div className="acr-stats">
        <div className="acr-stat">
          <span>Saved cart leads</span>
          <b>{counts.total}</b>
        </div>
        <div className="acr-stat">
          <span>New</span>
          <b>{counts.new}</b>
        </div>
        <div className="acr-stat">
          <span>Contacted</span>
          <b>{counts.contacted}</b>
        </div>
      </div>

      <section className="acr-card">
        <h3>Most added products</h3>
        <p className="acr-hint">How many times each product was added to a cart.</p>
        {top.length === 0 ? (
          <p className="acr-empty">No add-to-cart activity yet.</p>
        ) : (
          <ol className="acr-top">
            {top.map((t, i) => (
              <li key={t.productId}>
                <span className="acr-rank">{i + 1}</span>
                <div className="acr-top-main">
                  <div className="acr-top-row">
                    <b>{t.productName}</b>
                    <span>{t.count}</span>
                  </div>
                  <div className="acr-bar">
                    <i style={{ width: `${(t.count / max) * 100}%` }} />
                  </div>
                </div>
              </li>
            ))}
          </ol>
        )}
      </section>

      <section className="acr-card">
        <div className="acr-card-head">
          <h3>Saved cart leads</h3>
          <div className="acr-tabs" role="tablist">
            {TABS.map((t) => (
              <button
                key={t.key}
                type="button"
                role="tab"
                aria-selected={status === t.key}
                className={`acr-tab${status === t.key ? " is-on" : ""}`}
                onClick={() => setStatus(t.key)}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {items.length === 0 ? (
          <p className="acr-empty">No saved carts here yet.</p>
        ) : (
          <ul className="acr-list">
            {items.map((lead) => (
              <li key={lead.id} className="acr-lead">
                <div className="acr-who">
                  <b>{lead.customerName}</b>
                  <span>+91 {lead.whatsappNumber}</span>
                  <small>{when(lead.createdAt)}</small>
                </div>

                <div className="acr-cart">
                  <Summary items={lead.items} />
                  <strong>{rupee(lead.subtotal)}</strong>
                </div>

                <div className="acr-actions">
                  <div className="acr-seg" role="group" aria-label="Status">
                    {STATUS.map((s) => (
                      <button
                        key={s.key}
                        type="button"
                        className={`acr-seg-btn acr-seg-btn--${s.key}${lead.status === s.key ? " is-on" : ""}`}
                        title={
                          s.key === "contacted" && lead.lastFollowUpAt
                            ? `Last message: ${when(lead.lastFollowUpAt)}`
                            : undefined
                        }
                        onClick={() => lead.status !== s.key && patch(lead.id, s.key)}
                      >
                        {s.label}
                        {s.key === "contacted" && lead.followUps > 0 && (
                          <em className="acr-count">{lead.followUps}</em>
                        )}
                      </button>
                    ))}
                  </div>
                  <div className="acr-buttons">
                    <button type="button" className="acr-wa" onClick={() => followUp(lead)}>
                      <MessageCircle size={16} />
                      WhatsApp follow-up
                    </button>
                    <button
                      type="button"
                      className="acr-del"
                      aria-label="Delete"
                      onClick={() => remove(lead)}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}