import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  Film,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { api } from "../api";
import "./AdminReels.css";

const TONES = [
  { key: "sand", label: "Sand" },
  { key: "blush", label: "Blush" },
  { key: "sage", label: "Sage" },
  { key: "gold", label: "Gold" },
];

const DEFAULT_REELS = [
  { title: "How to apply", tone: "sand", src: "/videos/reel1.mp4" },
  { title: "Everyday look", tone: "blush", src: "/videos/reel2.mp4" },
  { title: "Customer review", tone: "sage", src: "/videos/reel3.mp4" },
  { title: "Festive glow", tone: "gold", src: "/videos/reel4.mp4" },
  { title: "Customer love", tone: "blush", src: "/videos/reel5.mp4" },
  { title: "Behind the scenes", tone: "sand", src: "/videos/reel6.mp4" },
];

const EMPTY = { title: "", src: "", poster: "", link: "", productId: "", tone: "sand", active: true };

const listOf = (d) => (Array.isArray(d) ? d : d?.items || d?.products || []);

function Toggle({ on, onChange, label }) {
  return (
    <button
      type="button"
      className={`rls-switch${on ? " is-on" : ""}`}
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
    >
      <i />
    </button>
  );
}

function ReelModal({ initial, products, onClose, onSaved }) {
  const [form, setForm] = useState(initial);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const videoInput = useRef(null);
  const coverInput = useRef(null);
  const editing = !!initial.id;

  useEffect(() => {
    const els = [document.documentElement, document.body, ...document.querySelectorAll(".adm-main, .adm-content")];
    const prev = els.map((el) => el.style.overflow);
    els.forEach((el) => {
      el.style.overflow = "hidden";
    });
    return () => els.forEach((el, i) => {
      el.style.overflow = prev[i];
    });
  }, []);

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));

  const send = async (field, file) => {
    if (!file) return;
    const body = new FormData();
    body.append(field, file);
    setBusy(field);
    setError("");
    try {
      const out = await api("/reels/upload", { method: "POST", body });
      if (field === "video") set({ src: out.src, poster: out.poster || form.poster });
      else set({ poster: out.poster });
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy("");
    }
  };

  const save = async (e) => {
    e.preventDefault();
    setError("");
    if (!form.title.trim()) return setError("Please add a title.");
    if (!form.src) return setError("Please upload a video.");
    setBusy("save");
    try {
      const payload = {
        title: form.title,
        src: form.src,
        poster: form.poster,
        link: form.link,
        productId: form.productId,
        tone: form.tone,
        active: form.active,
      };
      await api(editing ? `/reels/${initial.id}` : "/reels", {
        method: editing ? "PUT" : "POST",
        body: payload,
      });
      onSaved();
    } catch (err) {
      setError(err.message);
      setBusy("");
    }
  };

  const inList = form.productId === "none" || products.some((p) => p.value === form.productId);

  return (
    <div className="rls-overlay" onClick={onClose}>
      <form className="rls-modal" onClick={(e) => e.stopPropagation()} onSubmit={save}>
        <div className="rls-mhead">
          <h3>{editing ? "Edit reel" : "Add a reel"}</h3>
          <button type="button" className="rls-x" onClick={onClose} aria-label="Close">
            <X size={20} />
          </button>
        </div>

        <div className="rls-mbody">
          <div className="rls-media">
            <div className="rls-preview">
              {form.src ? (
                <video src={form.src} poster={form.poster || undefined} controls playsInline preload="metadata" />
              ) : (
                <div className="rls-preview-empty">
                  <Film size={28} />
                  <span>No video yet</span>
                </div>
              )}
              {busy === "video" && (
                <div className="rls-preview-busy">
                  <Loader2 size={22} className="rls-spin" />
                  <span>Uploading video…</span>
                </div>
              )}
            </div>

            <input
              ref={videoInput}
              type="file"
              hidden
              accept="video/mp4,video/quicktime,video/webm"
              onChange={(e) => {
                send("video", e.target.files[0]);
                e.target.value = "";
              }}
            />
            <input
              ref={coverInput}
              type="file"
              hidden
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => {
                send("poster", e.target.files[0]);
                e.target.value = "";
              }}
            />

            <button
              type="button"
              className="rls-btn rls-btn--line"
              disabled={!!busy}
              onClick={() => videoInput.current.click()}
            >
              <Upload size={16} />
              {form.src ? "Change video" : "Choose video from phone / computer"}
            </button>
            <p className="rls-hint">MP4, MOV or WEBM, up to 60 MB. Vertical (9:16) videos look best.</p>
            {/* <details className="rls-adv">
              <summary>Advanced: use a video already on the website</summary>
              <input
                value={form.src}
                placeholder="/videos/reel7.mp4"
                onChange={(e) => set({ src: e.target.value.trim() })}
              />
            </details> */}

            <div className="rls-cover">
              {form.poster ? <img src={form.poster} alt="" /> : <span>Cover</span>}
              <div>
                <button
                  type="button"
                  className="rls-link"
                  disabled={!!busy}
                  onClick={() => coverInput.current.click()}
                >
                  {busy === "poster" ? "Uploading…" : "Change cover photo"}
                </button>
                <p className="rls-hint">Made automatically from the video. Upload your own if you like.</p>
              </div>
            </div>
          </div>

          <div className="rls-fields">
            <label className="rls-field">
              <span>Title</span>
              <input
                value={form.title}
                maxLength={80}
                placeholder="e.g. How to apply"
                onChange={(e) => set({ title: e.target.value })}
              />
            </label>

            <label className="rls-field">
              <span>Product shown with this reel</span>
              <select value={form.productId} onChange={(e) => set({ productId: e.target.value })}>
                <option value="">Same as section default</option>
                <option value="none">No product (show only the reel)</option>
                {!inList && form.productId && <option value={form.productId}>{form.productId}</option>}
                {products.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
              </select>
            </label>

            <div className="rls-field">
              <span>Card colour (while the cover loads)</span>
              <div className="rls-tones">
                {TONES.map((t) => (
                  <button
                    type="button"
                    key={t.key}
                    className={`rls-tone rls-tone--${t.key}${form.tone === t.key ? " is-on" : ""}`}
                    onClick={() => set({ tone: t.key })}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <label className="rls-field">
              <span>Instagram reel link (optional)</span>
              <input
                value={form.link}
                placeholder="https://www.instagram.com/reel/…"
                onChange={(e) => set({ link: e.target.value })}
              />
              <small className="rls-hint">
                If added, viewers get a small Instagram button on the video to open the original reel.
              </small>
            </label>

            <div className="rls-row">
              <div>
                <b>Show on website</b>
                <p className="rls-hint">Turn off to hide it without deleting.</p>
              </div>
              <Toggle on={form.active} onChange={(v) => set({ active: v })} label="Show on website" />
            </div>
          </div>
        </div>

        {error && <p className="rls-error">{error}</p>}

        <div className="rls-mfoot">
          <button type="button" className="rls-btn rls-btn--line" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="rls-btn rls-btn--solid" disabled={!!busy}>
            {busy === "save" ? "Saving…" : editing ? "Save changes" : "Add reel"}
          </button>
        </div>
      </form>
    </div>
  );
}

export default function AdminReels() {
  const [data, setData] = useState(null);
  const [products, setProducts] = useState([]);
  const [error, setError] = useState("");
  const [section, setSection] = useState(null);
  const [savedMsg, setSavedMsg] = useState("");
  const [busy, setBusy] = useState("");
  const [modal, setModal] = useState(null);

  const load = useCallback(
    () =>
      api("/reels")
        .then((d) => {
          setData(d);
          setSection((s) => s || d.section);
          setError("");
        })
        .catch((e) => setError(e.message)),
    []
  );

  useEffect(() => {
    load();
    api("/products")
      .then((d) =>
        setProducts(
          listOf(d)
            .map((p) => ({ value: p.id || p.slug || p._id, label: p.name }))
            .filter((p) => p.value && p.label)
        )
      )
      .catch(() => {});
  }, [load]);

  const items = data?.items || [];
  const productName = (id) =>
    id === "none"
      ? "No product (only reel)"
      : products.find((p) => p.value === (id || section?.productId))?.label || id || section?.productId || "—";

  const run = async (key, fn) => {
    setBusy(key);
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

  const saveSection = async (e) => {
    e.preventDefault();
    await run("section", async () => {
      const out = await api("/reels/section", { method: "PUT", body: section });
      setSection(out.section);
      setSavedMsg("Saved");
      setTimeout(() => setSavedMsg(""), 2200);
    });
  };

  const toggle = (r) =>
    run(`t${r.id}`, () => api(`/reels/${r.id}`, { method: "PUT", body: { active: !r.active } }));

  const remove = (r) => {
    if (!window.confirm(`Delete "${r.title}"? This cannot be undone.`)) return;
    run(`d${r.id}`, () => api(`/reels/${r.id}`, { method: "DELETE" }));
  };

  const move = (i, dir) => {
    const next = [...items];
    const j = i + dir;
    if (j < 0 || j >= next.length) return;
    [next[i], next[j]] = [next[j], next[i]];
    setData((d) => ({ ...d, items: next }));
    run("order", () =>
      api("/reels/order", { method: "PATCH", body: { ids: next.map((r) => r.id) } })
    );
  };

  const importDefaults = () =>
    run("import", () => api("/reels/import", { method: "POST", body: { items: DEFAULT_REELS } }));

  if (!data && !error) return <p className="rls-state">Loading…</p>;

  const visibleCount = items.filter((r) => r.active).length;

  return (
    <div className="rls-page">
      <div className="rls-top">
        <div>
          <p className="rls-sub">
            {items.length} reel{items.length === 1 ? "" : "s"} · {visibleCount} showing on the website
          </p>
        </div>
        <button type="button" className="rls-btn rls-btn--solid" onClick={() => setModal({ ...EMPTY })}>
          <Plus size={18} /> Add reel
        </button>
      </div>

      {error && <p className="rls-error">{error}</p>}

      {section && (
        <form className="rls-card" onSubmit={saveSection}>
          <div className="rls-card-head">
            <h3>Section text</h3>
            <Toggle
              on={section.visible}
              onChange={(v) => setSection({ ...section, visible: v })}
              label="Show section on website"
            />
          </div>
          <p className="rls-hint rls-hint--top">
            {section.visible ? "This section is visible on the website." : "This whole section is hidden on the website."}
          </p>
          <div className="rls-grid">
            <label className="rls-field">
              <span>Small heading</span>
              <input
                value={section.eyebrow}
                maxLength={60}
                onChange={(e) => setSection({ ...section, eyebrow: e.target.value })}
              />
            </label>
            <label className="rls-field">
              <span>Main heading</span>
              <input
                value={section.title}
                maxLength={100}
                onChange={(e) => setSection({ ...section, title: e.target.value })}
              />
            </label>
            <label className="rls-field">
              <span>Line below the reels</span>
              <input
                value={section.footnote}
                maxLength={140}
                onChange={(e) => setSection({ ...section, footnote: e.target.value })}
              />
            </label>
            <label className="rls-field">
              <span>Default product</span>
              <select
                value={section.productId}
                onChange={(e) => setSection({ ...section, productId: e.target.value })}
              >
                {!products.some((p) => p.value === section.productId) && (
                  <option value={section.productId}>{section.productId}</option>
                )}
                {products.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="rls-actions">
            {savedMsg && <span className="rls-ok">{savedMsg}</span>}
            <button type="submit" className="rls-btn rls-btn--solid" disabled={busy === "section"}>
              {busy === "section" ? "Saving…" : "Save text"}
            </button>
          </div>
        </form>
      )}

      {items.length === 0 ? (
        <div className="rls-card rls-empty">
          <Film size={30} />
          <h3>No reels added yet</h3>
          <p>
            Until you add reels here, the website keeps showing its built-in 6 videos. You can import
            those 6 to manage them from here, or add new ones.
          </p>
          <div className="rls-actions rls-actions--center">
            <button
              type="button"
              className="rls-btn rls-btn--line"
              disabled={busy === "import"}
              onClick={importDefaults}
            >
              {busy === "import" ? "Importing…" : "Import current 6 reels"}
            </button>
            <button type="button" className="rls-btn rls-btn--solid" onClick={() => setModal({ ...EMPTY })}>
              <Plus size={18} /> Add new reel
            </button>
          </div>
        </div>
      ) : (
        <ul className="rls-list">
          {items.map((r, i) => (
            <li key={r.id} className={`rls-item${r.active ? "" : " is-off"}`}>
              <div className={`rls-thumb rls-tone--${r.tone}`}>
                {r.poster ? <img src={r.poster} alt="" loading="lazy" /> : <Film size={22} />}
              </div>

              <div className="rls-info">
                <b>{r.title}</b>
                <span>Product: {productName(r.productId)}</span>
                <span className={`rls-badge${r.active ? " is-on" : ""}`}>
                  {r.active ? <Eye size={13} /> : <EyeOff size={13} />}
                  {r.active ? "Showing" : "Hidden"}
                </span>
              </div>

              <div className="rls-tools">
                <button
                  type="button"
                  className="rls-icon"
                  aria-label="Move up"
                  disabled={i === 0 || busy === "order"}
                  onClick={() => move(i, -1)}
                >
                  <ArrowUp size={17} />
                </button>
                <button
                  type="button"
                  className="rls-icon"
                  aria-label="Move down"
                  disabled={i === items.length - 1 || busy === "order"}
                  onClick={() => move(i, 1)}
                >
                  <ArrowDown size={17} />
                </button>
                <Toggle on={r.active} onChange={() => toggle(r)} label="Show on website" />
                <button type="button" className="rls-icon" aria-label="Edit" onClick={() => setModal(r)}>
                  <Pencil size={17} />
                </button>
                <button
                  type="button"
                  className="rls-icon rls-icon--danger"
                  aria-label="Delete"
                  onClick={() => remove(r)}
                >
                  <Trash2 size={17} />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {modal && (
        <ReelModal
          initial={modal}
          products={products}
          onClose={() => setModal(null)}
          onSaved={() => {
            setModal(null);
            load();
          }}
        />
      )}
    </div>
  );
}