import { useCallback, useEffect, useState } from "react";
import { AlertCircle, Eye, EyeOff, Megaphone, Pencil, Plus, Tag, Trash2 } from "lucide-react";
import { api } from "../api";
import "./Faqs.css";
import "./Offers.css";

const toForm = (c) => ({
  code: c?.code || "",
  title: c?.title || "Offer at checkout",
  subtitle: c?.subtitle || "",
  discountType: c?.discountType || "PERCENTAGE",
  discountValue: c?.discountValue ?? "",
  minOrderAmount: c?.minOrderAmount ?? 0,
  maxDiscountAmount: c?.maxDiscountAmount ?? "",
  expiresAt: c?.expiresAt
    ? new Date(c.expiresAt).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" })
    : "",
  isActive: c?.isActive ?? true,
  showFloatingBanner: c?.showFloatingBanner ?? false,
});

const isExpired = (c) => c.expiresAt && new Date(c.expiresAt) <= new Date();

function CouponForm({ coupon, onDone, onCancel }) {
  const [f, setF] = useState(() => toForm(coupon));
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  const check = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.checked }));
  const percent = f.discountType === "PERCENTAGE";

  const submit = async (e) => {
    e.preventDefault();
    setErr("");
    setBusy(true);
    const body = {
      ...f,
      subtitle: f.subtitle.trim() || `Apply ${f.code}`,
      minOrderAmount: f.minOrderAmount || 0,
      maxDiscountAmount: percent ? f.maxDiscountAmount : "",
    };
    try {
      await api(coupon ? `/coupons/${coupon._id}` : "/coupons", {
        method: coupon ? "PATCH" : "POST",
        body,
      });
      onDone(coupon ? "Coupon updated" : "Coupon created");
    } catch (e2) {
      setErr(e2.message);
      setBusy(false);
    }
  };

  return (
    <form className="fq-card fq-add" onSubmit={submit}>
      <h3 className="fq-add-title">{coupon ? `Edit ${coupon.code}` : "Create a coupon"}</h3>

      <div className="ofr-grid">
        <label className="fq-field">
          <span>Code</span>
          <input
            className="fq-input"
            required
            minLength={3}
            maxLength={20}
            placeholder="SECRET10"
            value={f.code}
            onChange={(e) =>
              setF((x) => ({ ...x, code: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "") }))
            }
          />
        </label>
        <label className="fq-field">
          <span>Title</span>
          <input className="fq-input" required maxLength={60} value={f.title} onChange={set("title")} />
        </label>
        <label className="fq-field">
          <span>Subtitle</span>
          <input
            className="fq-input"
            maxLength={80}
            placeholder={`Apply ${f.code || "CODE"}`}
            value={f.subtitle}
            onChange={set("subtitle")}
          />
        </label>
        <label className="fq-field">
          <span>Discount type</span>
          <select className="fq-input" value={f.discountType} onChange={set("discountType")}>
            <option value="PERCENTAGE">Percentage (%)</option>
            <option value="FLAT">Flat amount (₹)</option>
          </select>
        </label>
        <label className="fq-field">
          <span>{percent ? "Discount (%)" : "Discount (₹)"}</span>
          <input
            className="fq-input"
            type="number"
            required
            min="1"
            max={percent ? 100 : undefined}
            value={f.discountValue}
            onChange={set("discountValue")}
          />
        </label>
        <label className="fq-field">
          <span>Minimum order (₹)</span>
          <input className="fq-input" type="number" min="0" value={f.minOrderAmount} onChange={set("minOrderAmount")} />
        </label>
        {percent && (
          <label className="fq-field">
            <span>Maximum discount (₹)</span>
            <input
              className="fq-input"
              type="number"
              min="1"
              placeholder="No limit"
              value={f.maxDiscountAmount}
              onChange={set("maxDiscountAmount")}
            />
          </label>
        )}
        <label className="fq-field">
          <span>Expiry date (optional)</span>
          <input className="fq-input" type="date" value={f.expiresAt} onChange={set("expiresAt")} />
        </label>
      </div>

      <div className="fq-checks">
        <label className="fq-check">
          <input type="checkbox" checked={f.isActive} onChange={check("isActive")} />
          Active
        </label>
        <label className="fq-check">
          <input type="checkbox" checked={f.showFloatingBanner} onChange={check("showFloatingBanner")} />
          Show Floating Banner
        </label>
      </div>
      <small className="fq-muted">Only one coupon can be in the floating banner at a time.</small>

      {err && (
        <p className="fq-err">
          <AlertCircle size={16} /> {err}
        </p>
      )}

      <div className="fq-btns">
        <button type="submit" className="fq-btn fq-btn--primary" disabled={busy}>
          {busy ? "Saving…" : coupon ? "Save changes" : "Create coupon"}
        </button>
        <button type="button" className="fq-btn" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}

function CouponCard({ c, busy, onToggle, onEdit, onDelete }) {
  const [tone, status] = isExpired(c)
    ? ["rejected", "Expired"]
    : c.isActive
      ? ["approved", "Active"]
      : ["pending", "Off"];

  return (
    <article className={`fq-card fq-card--${tone}`}>
      <div className="fq-meta">
        <strong className="ofr-code">{c.code}</strong>
        <span className={`fq-badge fq-badge--${tone}`}>{status}</span>
        {c.showFloatingBanner && <span className="fq-chip">In floating banner</span>}
        <span className="fq-date">
          {c.expiresAt
            ? `Valid till ${new Date(c.expiresAt).toLocaleDateString("en-IN", {
                day: "numeric",
                month: "short",
                year: "numeric",
                timeZone: "Asia/Kolkata",
              })}`
            : "No expiry"}
        </span>
      </div>

      <p className="ofr-deal">
        {c.discountType === "PERCENTAGE" ? `${c.discountValue}% off` : `₹${c.discountValue} off`}
        {c.maxDiscountAmount && c.discountType === "PERCENTAGE" ? ` up to ₹${c.maxDiscountAmount}` : ""}
        {c.minOrderAmount > 0 ? ` on orders of ₹${c.minOrderAmount} or more` : ""}
      </p>
      <p className="fq-from">
        <strong>{c.title}</strong>
        {c.subtitle && <> · {c.subtitle}</>}
      </p>

      <div className="fq-btns">
        <button className="fq-btn" disabled={busy} onClick={() => onToggle(c, "isActive")}>
          {c.isActive ? <EyeOff size={16} /> : <Eye size={16} />}
          {c.isActive ? "Turn off" : "Turn on"}
        </button>
        <button className="fq-btn" disabled={busy} onClick={() => onToggle(c, "showFloatingBanner")}>
          <Megaphone size={16} />
          {c.showFloatingBanner ? "Remove banner" : "Show in banner"}
        </button>
        <button className="fq-btn" disabled={busy} onClick={() => onEdit(c)}>
          <Pencil size={16} />
          Edit
        </button>
        <button
          className="fq-btn fq-btn--danger"
          disabled={busy}
          onClick={() => onDelete(c)}
          aria-label={`Delete ${c.code}`}
        >
          <Trash2 size={16} />
        </button>
      </div>
    </article>
  );
}

export default function Offers() {
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(null); // null | "new" | coupon
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState("");

  const notify = (text) => {
    setToast(text);
    setTimeout(() => setToast(""), 2800);
  };

  const load = useCallback(async () => {
    try {
      const d = await api("/coupons");
      setCoupons(d.coupons);
      setError("");
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const act = async (request, okMsg) => {
    setBusy(true);
    try {
      await request();
      await load();
      notify(okMsg);
    } catch (e) {
      notify(e.message);
    } finally {
      setBusy(false);
    }
  };

  const toggle = (c, key) =>
    act(() => api(`/coupons/${c._id}`, { method: "PATCH", body: { [key]: !c[key] } }), "Coupon updated");

  const remove = (c) => {
    if (!window.confirm(`Delete coupon ${c.code} permanently?`)) return;
    act(() => api(`/coupons/${c._id}`, { method: "DELETE" }), "Coupon deleted");
  };

  const edit = (c) => {
    setEditing(c);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const done = (msg) => {
    setEditing(null);
    notify(msg);
    load();
  };

  return (
    <div className="adm-page fq-page">
      <div className="fq-top">
        <p className="adm-muted">{coupons.length} coupons</p>
        <div className="fq-actions">
          <button className="fq-btn fq-btn--primary" onClick={() => setEditing("new")}>
            <Plus size={16} />
            Add coupon
          </button>
        </div>
      </div>

      {editing && (
        <CouponForm
          key={editing === "new" ? "new" : editing._id}
          coupon={editing === "new" ? null : editing}
          onDone={done}
          onCancel={() => setEditing(null)}
        />
      )}

      {error && (
        <div className="adm-alert adm-alert--error" role="alert">
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="fq-center">
          <span className="adm-spinner" />
        </div>
      ) : coupons.length === 0 ? (
        !error && (
          <div className="fq-empty">
            <Tag size={30} />
            <p>No coupons yet. Use “Add coupon” to create one.</p>
          </div>
        )
      ) : (
        <div className="fq-list">
          {coupons.map((c) => (
            <CouponCard key={c._id} c={c} busy={busy} onToggle={toggle} onEdit={edit} onDelete={remove} />
          ))}
        </div>
      )}

      {toast && <div className="fq-toast">{toast}</div>}
    </div>
  );
}