import { useCallback, useEffect, useRef, useState } from "react";
import {
  Plus,
  Search,
  Trash2,
  Check,
  X,
  MessageCircle,
  Mail,
  RotateCcw,
  EyeOff,
  Save,
  AlertCircle,
  Inbox,
} from "lucide-react";
import { api } from "../api";
import "./Faqs.css";

const TABS = [
  { id: "pending", label: "Pending" },
  { id: "approved", label: "Published" },
  { id: "rejected", label: "Rejected" },
  { id: "all", label: "All" },
];

const CATS = [
  { value: "all", label: "All products" },
  { value: "Sindoor", label: "Sindoor" },
  { value: "Combo", label: "Combo" },
  { value: "Kumkum", label: "Kumkum" },
];

const GROUPS = [
  { value: "product", label: "Product" },
  { value: "delivery", label: "Delivery" },
  { value: "payment", label: "Payment" },
  { value: "returns", label: "Returns" },
  { value: "community", label: "Customer questions" },
];

const STATUS_LABEL = {
  pending: "Pending",
  approved: "Published",
  rejected: "Rejected",
};

const groupLabel = (v) => GROUPS.find((g) => g.value === v)?.label || v;

const toDraft = (i) => ({
  question: i.question,
  answer: i.answer || "",
  group: i.group,
  tags: i.tags && i.tags.length ? i.tags : ["all"],
});

// customer ke contact se WhatsApp / email link banao
function replyLink(item, d) {
  const contact = (item.contact || "").trim();
  if (!contact || !d.answer.trim()) return null;

  const text = `Hi${item.userName ? ` ${item.userName}` : ""}! Thanks for your question on YOROMA:\n"${d.question}"\n\n${d.answer}`;
  const digits = contact.replace(/[\s-]/g, "");

  if (/^(\+?91)?[6-9]\d{9}$/.test(digits)) {
    return {
      kind: "wa",
      href: `https://wa.me/91${digits.slice(-10)}?text=${encodeURIComponent(text)}`,
    };
  }
  if (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(contact)) {
    return {
      kind: "mail",
      href: `mailto:${contact}?subject=${encodeURIComponent("Your question on YOROMA")}&body=${encodeURIComponent(text)}`,
    };
  }
  return null;
}

/* question + answer + section + kin products pe dikhe */
function Fields({ d, setD }) {
  const set = (k) => (e) => setD((x) => ({ ...x, [k]: e.target.value }));
  const toggleTag = (tag) =>
    setD((x) => ({
      ...x,
      tags: x.tags.includes(tag)
        ? x.tags.filter((t) => t !== tag)
        : [...x.tags, tag],
    }));
  const extra = d.tags.filter((t) => !CATS.some((c) => c.value === t));

  return (
    <>
      <label className="fq-field">
        <span>Question</span>
        <textarea
          className="fq-input"
          rows={2}
          maxLength={300}
          value={d.question}
          onChange={set("question")}
        />
      </label>

      <label className="fq-field">
        <span>Answer</span>
        <textarea
          className="fq-input"
          rows={4}
          maxLength={2000}
          value={d.answer}
          onChange={set("answer")}
          placeholder="Write the answer customers will see…"
        />
      </label>

      <div className="fq-two">
        <label className="fq-field">
          <span>Section</span>
          <select className="fq-input" value={d.group} onChange={set("group")}>
            {GROUPS.map((g) => (
              <option key={g.value} value={g.value}>
                {g.label}
              </option>
            ))}
          </select>
        </label>

        <div className="fq-field">
          <span>Show on</span>
          <div className="fq-checks">
            {CATS.map((c) => (
              <label key={c.value} className="fq-check">
                <input
                  type="checkbox"
                  checked={d.tags.includes(c.value)}
                  onChange={() => toggleTag(c.value)}
                />
                {c.label}
              </label>
            ))}
          </div>
          <small className="fq-muted">
            Nothing ticked = shown on all products.
            {extra.length > 0 && ` Also tied to: ${extra.join(", ")}`}
          </small>
        </div>
      </div>
    </>
  );
}

function FaqCard({ item, onSave, onDelete }) {
  const [d, setD] = useState(() => toDraft(item));
  const [busy, setBusy] = useState("");
  const [err, setErr] = useState("");

  // server se naya data aaye tabhi draft reset ho
  useEffect(() => {
    setD(toDraft(item));
  }, [item.updatedAt]); // eslint-disable-line react-hooks/exhaustive-deps

  const dirty = JSON.stringify(d) !== JSON.stringify(toDraft(item));
  const canPublish = d.answer.trim().length > 0 && d.question.trim().length > 0;
  const reply = item.source === "customer" ? replyLink(item, d) : null;

  const run = async (label, patch, okMsg) => {
    setErr("");
    setBusy(label);
    try {
      await onSave(item._id, { ...d, ...patch }, okMsg);
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy("");
    }
  };

  return (
    <article className={`fq-card fq-card--${item.status}`}>
      <div className="fq-meta">
        <span className={`fq-badge fq-badge--${item.status}`}>
          {STATUS_LABEL[item.status]}
        </span>
        <span className="fq-chip">{groupLabel(item.group)}</span>
        <span className="fq-chip">
          {item.source === "customer" ? "Asked by customer" : "Added by you"}
        </span>
        <span className="fq-date">
          {new Date(item.createdAt).toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric",
          })}
        </span>
      </div>

      {item.source === "customer" && (item.userName || item.contact) && (
        <p className="fq-from">
          From <strong>{item.userName || "Anonymous"}</strong>
          {item.contact && <> · {item.contact}</>}
        </p>
      )}

      <Fields d={d} setD={setD} />

      {err && (
        <p className="fq-err">
          <AlertCircle size={16} /> {err}
        </p>
      )}

      <div className="fq-btns">
        {item.status !== "approved" && (
          <button
            className="fq-btn fq-btn--primary"
            disabled={!canPublish || !!busy}
            title={canPublish ? "" : "Write an answer first"}
            onClick={() => run("publish", { status: "approved" }, "Published on the store")}
          >
            <Check size={16} />
            {busy === "publish" ? "Publishing…" : "Publish"}
          </button>
        )}

        {item.status === "approved" && (
          <button
            className="fq-btn fq-btn--primary"
            disabled={!dirty || !canPublish || !!busy}
            onClick={() => run("save", {}, "Changes saved")}
          >
            <Save size={16} />
            {busy === "save" ? "Saving…" : "Save changes"}
          </button>
        )}

        {item.status === "pending" && (
          <button
            className="fq-btn"
            disabled={!dirty || !!busy}
            onClick={() => run("draft", {}, "Draft saved")}
          >
            <Save size={16} />
            {busy === "draft" ? "Saving…" : "Save draft"}
          </button>
        )}

        {item.status === "pending" && (
          <button
            className="fq-btn fq-btn--warn"
            disabled={!!busy}
            onClick={() => run("reject", { status: "rejected" }, "Question rejected")}
          >
            <X size={16} />
            Reject
          </button>
        )}

        {item.status === "approved" && (
          <button
            className="fq-btn"
            disabled={!!busy}
            onClick={() => run("unpublish", { status: "pending" }, "Moved back to pending")}
          >
            <EyeOff size={16} />
            Unpublish
          </button>
        )}

        {item.status === "rejected" && (
          <button
            className="fq-btn"
            disabled={!!busy}
            onClick={() => run("restore", { status: "pending" }, "Moved back to pending")}
          >
            <RotateCcw size={16} />
            Restore
          </button>
        )}

        {reply && (
          <a
            className="fq-btn fq-btn--link"
            href={reply.href}
            target="_blank"
            rel="noopener noreferrer"
          >
            {reply.kind === "wa" ? <MessageCircle size={16} /> : <Mail size={16} />}
            {reply.kind === "wa" ? "Reply on WhatsApp" : "Reply by email"}
          </a>
        )}

        <button
          className="fq-btn fq-btn--danger"
          disabled={!!busy}
          onClick={() => onDelete(item._id)}
          aria-label="Delete FAQ"
        >
          <Trash2 size={16} />
        </button>
      </div>
    </article>
  );
}

function AddFaq({ onDone, onCancel }) {
  const [d, setD] = useState({
    question: "",
    answer: "",
    group: "product",
    tags: ["all"],
  });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    setErr("");
    setBusy(true);
    try {
      await api("/faqs", { method: "POST", body: d });
      onDone();
    } catch (e2) {
      setErr(e2.message);
      setBusy(false);
    }
  };

  return (
    <form className="fq-card fq-add" onSubmit={submit}>
      <h3 className="fq-add-title">Add a new FAQ</h3>
      <Fields d={d} setD={setD} />
      {err && (
        <p className="fq-err">
          <AlertCircle size={16} /> {err}
        </p>
      )}
      <div className="fq-btns">
        <button
          type="submit"
          className="fq-btn fq-btn--primary"
          disabled={busy || !d.question.trim() || !d.answer.trim()}
        >
          {busy ? "Saving…" : "Publish FAQ"}
        </button>
        <button type="button" className="fq-btn" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}

const EMPTY_TEXT = {
  pending: "No new questions. Questions customers send from the store will show up here.",
  approved: "No published FAQs yet. Use “Add FAQ” to create one.",
  rejected: "Nothing rejected.",
  all: "No FAQs yet.",
};

export default function Faqs() {
  const [tab, setTab] = useState("pending");
  const [q, setQ] = useState("");
  const [items, setItems] = useState([]);
  const [counts, setCounts] = useState({ pending: 0, approved: 0, rejected: 0, all: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [adding, setAdding] = useState(false);
  const [toast, setToast] = useState("");
  const first = useRef(true);

  const notify = (text) => {
    setToast(text);
    setTimeout(() => setToast(""), 2800);
  };

  const load = useCallback(async () => {
    setError("");
    try {
      const d = await api(`/faqs?status=${tab}&q=${encodeURIComponent(q.trim())}`);
      setItems(d.items);
      setCounts(d.counts);
      // pehli baar: pending khaali ho to seedha Published dikhao
      if (first.current) {
        first.current = false;
        if (tab === "pending" && d.counts.pending === 0) setTab("approved");
      }
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [tab, q]);

  useEffect(() => {
    const t = setTimeout(load, 200);
    return () => clearTimeout(t);
  }, [load]);

  const save = async (id, body, okMsg) => {
    await api(`/faqs/${id}`, { method: "PATCH", body });
    notify(okMsg);
    await load();
  };

  const remove = async (id) => {
    if (!window.confirm("Delete this FAQ permanently?")) return;
    try {
      await api(`/faqs/${id}`, { method: "DELETE" });
      notify("FAQ deleted");
      await load();
    } catch (e) {
      notify(e.message);
    }
  };

  const added = () => {
    setAdding(false);
    notify("FAQ published");
    setQ("");
    if (tab === "approved") load();
    else setTab("approved");
  };

  return (
    <div className="adm-page fq-page">
      <div className="fq-top">
        <div className="fq-tabs" role="tablist">
          {TABS.map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={tab === t.id}
              className={`fq-tab ${tab === t.id ? "fq-tab--on" : ""} ${
                t.id === "pending" && counts.pending > 0 ? "fq-tab--alert" : ""
              }`}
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

        <div className="fq-actions">
          <div className="fq-search">
            <Search size={16} />
            <input
              type="text"
              placeholder="Search FAQs…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
          <button
            className="fq-btn fq-btn--primary"
            onClick={() => setAdding(true)}
            disabled={adding}
          >
            <Plus size={16} />
            Add FAQ
          </button>
        </div>
      </div>

      {adding && <AddFaq onDone={added} onCancel={() => setAdding(false)} />}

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
      ) : items.length === 0 ? (
        <div className="fq-empty">
          <Inbox size={30} />
          <p>{q ? "No FAQs match your search." : EMPTY_TEXT[tab]}</p>
        </div>
      ) : (
        <div className="fq-list">
          {items.map((it) => (
            <FaqCard key={it._id} item={it} onSave={save} onDelete={remove} />
          ))}
        </div>
      )}

      {toast && <div className="fq-toast">{toast}</div>}
    </div>
  );
}