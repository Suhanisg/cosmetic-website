import { useCallback, useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Clock, Star, Trash2, X, XCircle } from "lucide-react";
import { api } from "../api";
import "./AdminReviews.css";

const TABS = [
  { key: "pending", label: "Pending" },
  { key: "approved", label: "Approved" },
  { key: "rejected", label: "Rejected" },
  { key: "", label: "All" },
];

const RATING_OPTIONS = [
  { value: "", label: "All ratings" },
  { value: "5", label: "5 star" },
  { value: "4", label: "4 star" },
  { value: "3", label: "3 star" },
  { value: "2", label: "2 star" },
  { value: "1", label: "1 star" },
];

function RatingSelect({ value, onChange }) {
  const [open, setOpen] = useState(false);
  const box = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => {
      if (box.current && !box.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("touchstart", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("touchstart", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const current = RATING_OPTIONS.find((o) => o.value === value) || RATING_OPTIONS[0];

  return (
    <div className="rvm-dd" ref={box}>
      <button
        type="button"
        className={`rvm-dd-btn ${open ? "rvm-dd-btn--open" : ""}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        <span>{current.label}</span>
        <ChevronDown size={16} />
      </button>
      {open && (
        <ul className="rvm-dd-menu" role="listbox">
          {RATING_OPTIONS.map((o) => (
            <li key={o.value || "all"} role="option" aria-selected={o.value === value}>
              <button
                type="button"
                className={`rvm-dd-opt ${o.value === value ? "rvm-dd-opt--on" : ""}`}
                onClick={() => {
                  onChange(o.value);
                  setOpen(false);
                }}
              >
                <span>{o.label}</span>
                {o.value === value && <Check size={16} />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

const when = (d) =>
  new Date(d).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });

const health = (avg) => {
  if (!avg) return { label: "No data", tone: "none" };
  if (avg >= 4.2) return { label: "Good", tone: "good" };
  if (avg >= 3.5) return { label: "Average", tone: "mid" };
  return { label: "Needs attention", tone: "bad" };
};

function Stars({ value }) {
  return (
    <span className="rvm-stars" aria-label={`${value} out of 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} size={14} fill={n <= value ? "currentColor" : "none"} strokeWidth={1.6} />
      ))}
    </span>
  );
}

export default function AdminReviews() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("pending");
  const [product, setProduct] = useState("");
  const [rating, setRating] = useState("");
  const [busy, setBusy] = useState("");
  const [photo, setPhoto] = useState("");

  const load = useCallback(() => {
    const qs = new URLSearchParams();
    if (status) qs.set("status", status);
    if (product) qs.set("product", product);
    if (rating) qs.set("rating", rating);
    return api(`/reviews?${qs.toString()}`)
      .then((d) => {
        setData(d);
        setError("");
      })
      .catch((e) => setError(e.message));
  }, [status, product, rating]);

  useEffect(() => {
    load();
  }, [load]);

  const act = async (id, fn) => {
    setBusy(id);
    setError("");
    try {
      await fn();
      await load();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy("");
    }
  };

  const moderate = (id, next) =>
    act(id, () => api(`/reviews/${id}`, { method: "PATCH", body: { status: next } }));

  const remove = (id) => {
    if (!window.confirm("Delete this review permanently?")) return;
    act(id, () => api(`/reviews/${id}`, { method: "DELETE" }));
  };

  const totals = data?.totals;
  const cards = [
    { label: "Waiting for approval", icon: Clock, value: totals ? totals.pending : "—" },
    { label: "Approved (live on store)", icon: Check, value: totals ? totals.approved : "—" },
    { label: "Rejected", icon: XCircle, value: totals ? totals.rejected : "—" },
  ];

  return (
    <div className="adm-page rvm-page">
      {error && <p className="rvm-error">{error}</p>}

      <div className="rvm-stats">
        {cards.map(({ label, icon: Icon, value }) => (
          <div key={label} className="adm-card adm-stat">
            <span className="adm-stat-icon">
              <Icon size={20} />
            </span>
            <div>
              <p className="adm-stat-label">{label}</p>
              <p className="adm-stat-value">{value}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="adm-card">
        <h3 className="adm-card-title">Product-wise reviews</h3>
        <p className="rvm-note">
          Rating health is calculated from every review customers submitted, so you can spot
          problem products early. Click a product to see only its reviews.
        </p>
        {!data ? (
          <p className="rvm-empty">Loading...</p>
        ) : data.products.length === 0 ? (
          <p className="rvm-empty">No reviews submitted yet.</p>
        ) : (
          <div className="rvm-table-wrap">
            <table className="rvm-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Avg rating</th>
                  <th>Good (4-5★)</th>
                  <th>Okay (3★)</th>
                  <th>Bad (1-2★)</th>
                  <th>Live</th>
                  <th>Pending</th>
                  <th>Health</th>
                </tr>
              </thead>
              <tbody>
                {data.products.map((p) => {
                  const h = health(p.submitted.average);
                  return (
                    <tr
                      key={p.name}
                      className={`rvm-row ${product === p.name ? "rvm-row--on" : ""}`}
                      onClick={() => setProduct((cur) => (cur === p.name ? "" : p.name))}
                    >
                      <td className="rvm-pname">{p.name}</td>
                      <td>
                        <strong>{p.submitted.average.toFixed(1)}</strong>
                        <span className="rvm-dim"> / 5 ({p.submitted.total})</span>
                      </td>
                      <td className="rvm-good">{p.submitted.positive}</td>
                      <td className="rvm-mid">{p.submitted.neutral}</td>
                      <td className="rvm-bad">{p.submitted.negative}</td>
                      <td>{p.approved}</td>
                      <td>{p.pending}</td>
                      <td>
                        <span className={`rvm-health rvm-health--${h.tone}`}>{h.label}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="adm-card">
        <div className="rvm-toolbar">
          <div className="rvm-tabs" role="tablist">
            {TABS.map((t) => (
              <button
                key={t.label}
                role="tab"
                aria-selected={status === t.key}
                className={`rvm-tab ${status === t.key ? "rvm-tab--on" : ""}`}
                onClick={() => setStatus(t.key)}
              >
                {t.label}
                {t.key && totals ? ` (${totals[t.key]})` : ""}
              </button>
            ))}
          </div>

          <div className="rvm-filters">
            <RatingSelect value={rating} onChange={setRating} />
            {product && (
              <button className="rvm-chip" onClick={() => setProduct("")}>
                {product}
                <X size={14} />
              </button>
            )}
          </div>
        </div>

        {!data ? (
          <p className="rvm-empty">Loading...</p>
        ) : data.items.length === 0 ? (
          <p className="rvm-empty">No reviews here.</p>
        ) : (
          <ul className="rvm-list">
            {data.items.map((r) => (
              <li key={r.id} className="rvm-item">
                <div className="rvm-item-head">
                  <div>
                    <strong className="rvm-name">{r.name}</strong>
                    {r.city && <span className="rvm-dim"> · {r.city}</span>}
                    <div className="rvm-meta">
                      <Stars value={r.rating} />
                      <span className="rvm-dim">{r.product || r.productName}</span>
                      {r.rating <= 2 && <span className="rvm-flag">Low rating</span>}
                    </div>
                  </div>
                  <div className="rvm-side">
                    <span className={`rvm-status rvm-status--${r.status}`}>{r.status}</span>
                    <span className="rvm-dim rvm-date">{when(r.createdAt)}</span>
                  </div>
                </div>

                <p className="rvm-comment">{r.comment}</p>

                {r.photos.length > 0 && (
                  <div className="rvm-photos">
                    {r.photos.map((src) => (
                      <button key={src} className="rvm-photo" onClick={() => setPhoto(src)}>
                        <img src={src} alt="" />
                      </button>
                    ))}
                  </div>
                )}

                <div className="rvm-actions">
                  {r.status !== "approved" && (
                    <button
                      className="rvm-btn rvm-btn--ok"
                      disabled={busy === r.id}
                      onClick={() => moderate(r.id, "approved")}
                    >
                      <Check size={15} /> Approve
                    </button>
                  )}
                  {r.status !== "rejected" && (
                    <button
                      className="rvm-btn"
                      disabled={busy === r.id}
                      onClick={() => moderate(r.id, "rejected")}
                    >
                      <XCircle size={15} /> {r.status === "approved" ? "Hide" : "Reject"}
                    </button>
                  )}
                  <button
                    className="rvm-btn rvm-btn--del"
                    disabled={busy === r.id}
                    onClick={() => remove(r.id)}
                  >
                    <Trash2 size={15} /> Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {photo && (
        <div className="rvm-lightbox" onClick={() => setPhoto("")}>
          <img src={photo} alt="" onClick={(e) => e.stopPropagation()} />
          <button className="rvm-lb-close" onClick={() => setPhoto("")} aria-label="Close">
            <X size={22} />
          </button>
        </div>
      )}
    </div>
  );
}