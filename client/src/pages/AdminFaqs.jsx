import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Check,
  Trash2,
  X,
  Pencil,
  RefreshCw,
  LogOut,
  Mail,
  MessageCircle,
  Inbox,
  RotateCcw,
} from "lucide-react";
import {
  usingMock,
  getAdminKey,
  setAdminKey,
  clearAdminKey,
  adminListFaqs,
  adminUpdateFaq,
  adminDeleteFaq,
} from "../api/faqApi";
import "./AdminFaqs.css";

const TABS = [
  { id: "pending", label: "Pending Questions" },
  { id: "approved", label: "Published FAQs" },
  { id: "rejected", label: "Rejected" },
];

const EMPTY = {
  pending: "No pending questions. You are all caught up.",
  approved: "Nothing published yet. Approve a question to see it here.",
  rejected: "No rejected questions.",
};

const when = (iso) =>
  new Date(iso).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });

function ContactLink({ value }) {
  if (!value) return null;
  const isMail = value.includes("@");
  const href = isMail
    ? `mailto:${value}`
    : `https://wa.me/91${value.replace(/\D/g, "").slice(-10)}`;
  return (
    <a
      className="adm-contact"
      href={href}
      target="_blank"
      rel="noopener noreferrer"
    >
      {isMail ? <Mail size={13} /> : <MessageCircle size={13} />}
      {value}
    </a>
  );
}

function AdminFaqs() {
  const [authed, setAuthed] = useState(usingMock || Boolean(getAdminKey()));
  const [keyInput, setKeyInput] = useState("");
  const [tab, setTab] = useState("pending");
  const [items, setItems] = useState([]);
  const [counts, setCounts] = useState({ pending: 0, approved: 0, rejected: 0 });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [drafts, setDrafts] = useState({});
  const [rowErr, setRowErr] = useState({});
  const [busy, setBusy] = useState("");
  const [editing, setEditing] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await adminListFaqs(tab);
      setItems(data.items);
      setCounts(data.counts);
    } catch (e) {
      if (e.status === 401) {
        clearAdminKey();
        setAuthed(false);
      }
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [tab]);

  useEffect(() => {
    if (authed) load();
  }, [authed, load]);

  const draftOf = (it) =>
    drafts[it.id] || { question: it.question, answer: it.answer };

  const setDraft = (it, patch) =>
    setDrafts((d) => ({ ...d, [it.id]: { ...draftOf(it), ...patch } }));

  const fail = (id, message) => setRowErr((r) => ({ ...r, [id]: message }));

  const run = async (it, patch) => {
    setBusy(it.id);
    fail(it.id, "");
    try {
      await adminUpdateFaq(it.id, patch);
      setDrafts((d) => {
        const { [it.id]: _gone, ...rest } = d;
        return rest;
      });
      setEditing("");
      await load();
    } catch (e) {
      fail(it.id, e.message);
    } finally {
      setBusy("");
    }
  };

  const approve = (it) => {
    const d = draftOf(it);
    if (!d.answer.trim()) {
      fail(it.id, "Write an answer before publishing.");
      return;
    }
    run(it, { question: d.question, answer: d.answer, status: "approved" });
  };

  const saveEdit = (it) => {
    const d = draftOf(it);
    if (!d.answer.trim()) {
      fail(it.id, "The answer cannot be empty.");
      return;
    }
    run(it, { question: d.question, answer: d.answer });
  };

  const reject = (it) =>
    run(it, { status: "rejected", answer: draftOf(it).answer });

  const reopen = (it) => run(it, { status: "pending" });

  const remove = async (it) => {
    if (!window.confirm("Delete this question permanently?")) return;
    setBusy(it.id);
    try {
      await adminDeleteFaq(it.id);
      await load();
    } catch (e) {
      fail(it.id, e.message);
    } finally {
      setBusy("");
    }
  };

  const unlock = (e) => {
    e.preventDefault();
    if (!keyInput.trim()) return;
    setAdminKey(keyInput.trim());
    setKeyInput("");
    setError("");
    setAuthed(true);
  };

  const logout = () => {
    clearAdminKey();
    setAuthed(false);
  };

  if (!authed) {
    return (
      <div className="adm-page adm-gate">
        <form className="adm-gate-card" onSubmit={unlock}>
          <h1 className="adm-title">Admin access</h1>
          <p className="adm-sub">Enter the admin key to manage FAQ questions.</p>
          <input
            type="password"
            value={keyInput}
            onChange={(e) => setKeyInput(e.target.value)}
            placeholder="Admin key"
            autoFocus
          />
          {error && <p className="adm-error">{error}</p>}
          <button className="adm-primary" type="submit">
            Open panel
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="adm-page">
      <div className="adm-wrap">
        <header className="adm-top">
          <div>
            <p className="adm-eyebrow">YOROMA ADMIN</p>
            <h1 className="adm-title">FAQ moderation</h1>
          </div>
          <div className="adm-top-actions">
            <button className="adm-ghost" onClick={load} aria-label="Refresh">
              <RefreshCw size={16} />
            </button>
            <Link className="adm-ghost" to="/faq">
              View FAQ page
            </Link>
            {!usingMock && (
              <button className="adm-ghost" onClick={logout} aria-label="Log out">
                <LogOut size={16} />
              </button>
            )}
          </div>
        </header>

        {usingMock && (
          <p className="adm-demo">
            Demo mode: questions are stored in this browser only. Set
            VITE_API_URL to use the real backend.
          </p>
        )}

        <nav className="adm-tabs" role="tablist">
          {TABS.map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={tab === t.id}
              className={`adm-tab ${tab === t.id ? "adm-tab--on" : ""}`}
              onClick={() => setTab(t.id)}
            >
              {t.label}
              {counts[t.id] > 0 && (
                <span
                  className={`adm-badge ${
                    t.id === "pending" ? "adm-badge--alert" : ""
                  }`}
                >
                  {counts[t.id]}
                </span>
              )}
            </button>
          ))}
        </nav>

        {error && (
          <div className="adm-error-box" role="alert">
            {error}
            <button onClick={load}>Retry</button>
          </div>
        )}

        {loading && items.length === 0 ? (
          <p className="adm-loading">Loading...</p>
        ) : items.length === 0 && !error ? (
          <div className="adm-empty">
            <Inbox size={30} strokeWidth={1.5} />
            <p>{EMPTY[tab]}</p>
          </div>
        ) : (
          <ul className="adm-list">
            {items.map((it) => {
              const d = draftOf(it);
              const isBusy = busy === it.id;
              const isEditing = editing === it.id;

              return (
                <li key={it.id} className="adm-card">
                  <div className="adm-meta">
                    <span>{when(it.createdAt)}</span>
                    <span>{it.userName || "Anonymous"}</span>
                    <ContactLink value={it.contact} />
                  </div>

                  {tab === "pending" && (
                    <>
                      <p className="adm-q">{it.question}</p>
                      <textarea
                        className="adm-text"
                        rows={3}
                        value={d.answer}
                        onChange={(e) => setDraft(it, { answer: e.target.value })}
                        placeholder="Write the answer to publish..."
                      />
                      <div className="adm-actions">
                        <button
                          className="adm-primary"
                          onClick={() => approve(it)}
                          disabled={isBusy}
                        >
                          <Check size={16} />
                          Approve & Publish
                        </button>
                        <button
                          className="adm-outline"
                          onClick={() => reject(it)}
                          disabled={isBusy}
                        >
                          <X size={16} />
                          Reject
                        </button>
                        <button
                          className="adm-icon"
                          onClick={() => remove(it)}
                          disabled={isBusy}
                          aria-label="Delete question"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </>
                  )}

                  {tab === "approved" && (
                    <>
                      {isEditing ? (
                        <>
                          <input
                            className="adm-input"
                            value={d.question}
                            onChange={(e) =>
                              setDraft(it, { question: e.target.value })
                            }
                          />
                          <textarea
                            className="adm-text"
                            rows={3}
                            value={d.answer}
                            onChange={(e) =>
                              setDraft(it, { answer: e.target.value })
                            }
                          />
                          <div className="adm-actions">
                            <button
                              className="adm-primary"
                              onClick={() => saveEdit(it)}
                              disabled={isBusy}
                            >
                              <Check size={16} />
                              Save changes
                            </button>
                            <button
                              className="adm-outline"
                              onClick={() => {
                                setEditing("");
                                setDrafts((x) => {
                                  const { [it.id]: _gone, ...rest } = x;
                                  return rest;
                                });
                                fail(it.id, "");
                              }}
                            >
                              Cancel
                            </button>
                          </div>
                        </>
                      ) : (
                        <>
                          <p className="adm-q">{it.question}</p>
                          <p className="adm-a">{it.answer}</p>
                          <div className="adm-actions">
                            <button
                              className="adm-outline"
                              onClick={() => setEditing(it.id)}
                            >
                              <Pencil size={15} />
                              Edit
                            </button>
                            <button
                              className="adm-outline"
                              onClick={() => reopen(it)}
                              disabled={isBusy}
                            >
                              <RotateCcw size={15} />
                              Unpublish
                            </button>
                            <button
                              className="adm-icon"
                              onClick={() => remove(it)}
                              disabled={isBusy}
                              aria-label="Delete FAQ"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </>
                      )}
                    </>
                  )}

                  {tab === "rejected" && (
                    <>
                      <p className="adm-q">{it.question}</p>
                      <div className="adm-actions">
                        <button
                          className="adm-outline"
                          onClick={() => reopen(it)}
                          disabled={isBusy}
                        >
                          <RotateCcw size={15} />
                          Move back to pending
                        </button>
                        <button
                          className="adm-icon"
                          onClick={() => remove(it)}
                          disabled={isBusy}
                          aria-label="Delete question"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </>
                  )}

                  {rowErr[it.id] && <p className="adm-error">{rowErr[it.id]}</p>}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
export default AdminFaqs;