import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { X } from "lucide-react";
import { removeBackground } from "@imgly/background-removal";
import { api } from "../api";
import "./ProductForm.css";
import { swatch } from "../../utils/swatch";

const EMPTY = {
  name: "", slug: "", category: "", tag: "", badge: "", subtitle: "",
  cardNote: "", deliveryNote: "", price: "", mrp: "", stockQty: 0,
  sizes: [], shades: [], images: [], imageAdjust: [], highlights: "",
  includes: [],
  offer: { text: "", code: "" }, isActive: true,
};

const TEXT_FIELDS = [
  ["name", "Name"],
  ["slug", "Slug (URL)"],
  ["category", "Category"],
  ["tag", "Tag"],
  ["badge", "Badge"],
  ["subtitle", "Subtitle"],
  ["cardNote", "Card note"],
  ["deliveryNote", "Delivery note"],
];

const slugify = (text) =>
  text.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const toNumber = (v) => (v === "" || v == null ? null : Number(v));

const DEFAULT_ADJ = { fit: "contain", x: 50, y: 50 };
const clamp100 = (n) => Math.min(100, Math.max(0, Number(n) || 0));

const cleanAdjust = (list, urls) =>
  (list || [])
    .filter((a) => urls.includes(a.src))
    .map((a) => ({
      src: a.src,
      fit: "contain",
      x: clamp100(a.x ?? 50),
      y: clamp100(a.y ?? 50),
    }));

function Photos({ images, adjust, onChange, onAdjust, onError }) {
  const [busy, setBusy] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [picked, setPicked] = useState("");
  const [undo, setUndo] = useState(null);

  const upload = async (e) => {
    const files = [...e.target.files];
    e.target.value = "";
    if (!files.length) return;
    const body = new FormData();
    files.forEach((f) => body.append("images", f));
    setBusy(true);
    onError("");
    try {
      const { urls } = await api("/uploads", { method: "POST", body });
      onChange((current) => [...current, ...urls]);
    } catch (err) {
      onError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const get = (url) => ({ src: url, ...DEFAULT_ADJ, ...(adjust.find((a) => a.src === url) || {}) });

  const patch = (url, change) =>
    onAdjust((list) => [
      ...list.filter((a) => a.src !== url),
      { ...get(url), ...change },
    ]);

  const reset = (url) => onAdjust((list) => list.filter((a) => a.src !== url));

  const remove = (url) => {
    onChange((current) => current.filter((u) => u !== url));
    onAdjust((list) => list.filter((a) => a.src !== url));
    if (picked === url) setPicked("");
  };

  const swap = (from, to) => {
    onChange((current) => current.map((u) => (u === from ? to : u)));
    onAdjust((list) => list.map((a) => (a.src === from ? { ...a, src: to } : a)));
    setPicked(to);
  };

  const removeBg = async (url) => {
    setRemoving(true);
    onError("");
    try {
      const source = await (await fetch(url)).blob();
      const cut = await removeBackground(source, { output: { format: "image/png" } });
      const body = new FormData();
      body.append("images", new File([cut], "no-bg.png", { type: "image/png" }));
      const { urls } = await api("/uploads", { method: "POST", body });
      swap(url, urls[0]);
      setUndo({ from: url, to: urls[0] });
    } catch (err) {
      onError(err.message || "Could not remove the background");
    } finally {
      setRemoving(false);
    }
  };

  const undoRemove = () => {
    swap(undo.to, undo.from);
    setUndo(null);
  };

  const cur = picked && images.includes(picked) ? get(picked) : null;

  return (
    <>
      <div className="pfm-photos">
        {images.map((url) => (
          <div key={url} className={`pfm-photo ${picked === url ? "pfm-photo--on" : ""}`}>
            <img
              src={url}
              alt=""
              role="button"
              tabIndex={0}
              onClick={() => setPicked((p) => (p === url ? "" : url))}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setPicked((p) => (p === url ? "" : url));
                }
              }}
            />
            <button type="button" aria-label="Remove photo" onClick={() => remove(url)}>
              <X size={12} />
            </button>
          </div>
        ))}
        <label className="pfm-upload">
          {busy ? "Uploading..." : "+ Photos"}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            hidden
            disabled={busy}
            onChange={upload}
          />
        </label>
      </div>

      {images.length > 0 && !cur && <p className="pfm-hint">Tap a photo to adjust it.</p>}

      {cur && (
        <div className="pfm-adj">
          <div className="pfm-adj-preview">
            <img
              src={cur.src}
              alt=""
              style={{ objectFit: "contain", objectPosition: `${cur.x}% ${cur.y}%` }}
            />
          </div>
          <div className="pfm-adj-ctrl">
            <p className="pfm-adj-title">Adjust photo</p>

            <div className="pfm-seg">
              <button type="button" disabled={removing} onClick={() => removeBg(cur.src)}>
                {removing ? "Removing background..." : "Remove background"}
              </button>
              {undo && undo.to === cur.src && !removing && (
                <button type="button" onClick={undoRemove}>Undo</button>
              )}
            </div>
            {removing && (
              <p className="pfm-hint">First time can take a minute. Please keep this page open.</p>
            )}

            <label>
              Left - Right
              <input
                type="range"
                min="0"
                max="100"
                value={cur.x}
                onChange={(e) => patch(cur.src, { x: Number(e.target.value) })}
              />
            </label>
            <label>
              Up - Down
              <input
                type="range"
                min="0"
                max="100"
                value={cur.y}
                onChange={(e) => patch(cur.src, { y: Number(e.target.value) })}
              />
            </label>
            <button type="button" onClick={() => reset(cur.src)}>Reset</button>
          </div>
        </div>
      )}
    </>
  );
}

export default function ProductForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [form, setForm] = useState(EMPTY);
  const [loading, setLoading] = useState(Boolean(id));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!id) return;
    api(`/products/${id}`)
      .then(({ product }) =>
        setForm({
          ...EMPTY,
          ...product,
          slug: product.slug,
          includes: product.includes || [],
          highlights: (product.highlights || []).join("\n"),
          offer: { ...EMPTY.offer, ...product.offer },
        })
      )
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [id]);

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const setRow = (list, index, key, value) =>
    setForm((f) => ({
      ...f,
      [list]: f[list].map((row, i) =>
        i === index
          ? { ...row, [key]: typeof value === "function" ? value(row[key] || []) : value }
          : row
      ),
    }));

  const addRow = (list, row) => setForm((f) => ({ ...f, [list]: [...f[list], row] }));

  const removeRow = (list, index) =>
    setForm((f) => ({ ...f, [list]: f[list].filter((_, i) => i !== index) }));

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");

    const body = {
      ...form,
      slug: slugify(form.slug || form.name),
      price: toNumber(form.price),
      mrp: toNumber(form.mrp),
      stockQty: Number(form.stockQty) || 0,
      sizes: form.sizes.map((s) => ({
        ...s,
        price: toNumber(s.price),
        mrp: toNumber(s.mrp),
        stockQty: Number(s.stockQty) || 0,
      })),
      imageAdjust: cleanAdjust(form.imageAdjust, form.images),
      shades: form.shades.map((s) => ({
        ...s,
        id: s.id || slugify(s.name),
        imageAdjust: cleanAdjust(s.imageAdjust, s.images || []),
      })),
      highlights: form.highlights.split("\n").map((h) => h.trim()).filter(Boolean),
    };
    body.includes = form.includes.length ? form.includes : null;
    body.pack =
      form.includes.length > 1 && form.pack?.length
        ? form.includes.map((item, i) => ({ ...(form.pack[i] || form.pack[0]), hex: item.hex }))
        : null;
    if (form.shades.length) body.swatches = form.shades.map(swatch);

    try {
      await api(id ? `/products/${id}` : "/products", {
        method: id ? "PATCH" : "POST",
        body,
      });
      navigate("/admin/products");
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  };

  if (loading) return <p className="pfm-page">Loading...</p>;

  return (
    <form className="pfm-page" onSubmit={submit}>
      <h2>{id ? "Edit product" : "Add product"}</h2>

      <section className="pfm-card pfm-grid">
        {TEXT_FIELDS.map(([key, label]) => (
          <label key={key}>
            {label}
            <input
              value={form[key] || ""}
              required={key === "name" || key === "category"}
              onChange={(e) => set(key, e.target.value)}
            />
          </label>
        ))}
      </section>

      <section className="pfm-card">
        <h3>Sizes</h3>
        {form.sizes.map((s, i) => (
          <div key={i} className="pfm-row">
            {["label", "price", "mrp", "stockQty"].map((key) => (
              <input
                key={key}
                placeholder={key === "stockQty" ? "stock" : key}
                type={key === "label" ? "text" : "number"}
                min="0"
                required={key !== "stockQty"}
                value={s[key] ?? ""}
                onChange={(e) => setRow("sizes", i, key, e.target.value)}
              />
            ))}
            <button type="button" onClick={() => removeRow("sizes", i)}>Remove</button>
          </div>
        ))}
        <button
          type="button"
          onClick={() => addRow("sizes", { label: "", price: "", mrp: "", stockQty: 0 })}
        >
          + Add size
        </button>

        {!form.sizes.length && (
          <div className="pfm-grid">
            {[["price", "Price"], ["mrp", "MRP"], ["stockQty", "Stock"]].map(([key, label]) => (
              <label key={key}>
                {label}
                <input
                  type="number"
                  min="0"
                  value={form[key] ?? ""}
                  onChange={(e) => set(key, e.target.value)}
                />
              </label>
            ))}
          </div>
        )}
      </section>

      <section className="pfm-card">
        <h3>Shades</h3>
        {form.shades.map((s, i) => (
          <div key={i} className="pfm-shade">
            <div className="pfm-row">
              <input
                placeholder="Name"
                required
                value={s.name}
                onChange={(e) => setRow("shades", i, "name", e.target.value)}
              />
              <input
                placeholder="Note"
                value={s.note || ""}
                onChange={(e) => setRow("shades", i, "note", e.target.value)}
              />
              <input
                type="color"
                value={s.hex || "#c8102e"}
                onChange={(e) => setRow("shades", i, "hex", e.target.value)}
              />
              {s.hex2 ? (
                <>
                  <input
                    type="color"
                    value={s.hex2}
                    onChange={(e) => setRow("shades", i, "hex2", e.target.value)}
                  />
                  <button type="button" onClick={() => setRow("shades", i, "hex2", "")}>
                    Remove 2nd colour
                  </button>
                </>
              ) : (
                <button type="button" onClick={() => setRow("shades", i, "hex2", "#6e2331")}>
                  + 2nd colour
                </button>
              )}
              <span className="pfm-swatch" style={{ background: swatch(s) }} />
              <button type="button" onClick={() => removeRow("shades", i)}>Remove</button>
            </div>
            <input
              placeholder="Product title for this shade (empty = main name)"
              value={s.title || ""}
              onChange={(e) => setRow("shades", i, "title", e.target.value)}
            />
            <input
              placeholder="Subtitle"
              value={s.subtitle || ""}
              onChange={(e) => setRow("shades", i, "subtitle", e.target.value)}
            />
            <p className="pfm-sub">Photos for {s.name || "this shade"}</p>
            {!(s.images || []).length && (
              <p className="pfm-warn">
                No photos yet. Add at least one photo for this shade.
              </p>
            )}
            <Photos
              images={s.images || []}
              adjust={s.imageAdjust || []}
              onChange={(fn) => setRow("shades", i, "images", fn)}
              onAdjust={(fn) => setRow("shades", i, "imageAdjust", fn)}
              onError={setError}
            />
          </div>
        ))}
        <button
          type="button"
          onClick={() => addRow("shades", { name: "", note: "", hex: "#c8102e", images: [] })}
        >
          + Add shade
        </button>
      </section>

      {form.shades.length === 0 ? (
        <section className="pfm-card">
          <h3>Product photos</h3>
          <Photos
            images={form.images}
            adjust={form.imageAdjust || []}
            onChange={(fn) => setForm((f) => ({ ...f, images: fn(f.images) }))}
            onAdjust={(fn) => setForm((f) => ({ ...f, imageAdjust: fn(f.imageAdjust || []) }))}
            onError={setError}
          />
        </section>
      ) : (
        form.images.length > 0 && (
          <section className="pfm-card">
            <p className="pfm-hint">
              {form.images.length} old common photo(s) are saved. They show only
              for a shade that has no photos of its own.
            </p>
            <button
              type="button"
              onClick={() => setForm((f) => ({ ...f, images: [], imageAdjust: [] }))}
            >
              Remove old common photos
            </button>
          </section>
        )
      )}

      <section className="pfm-card">
        <h3>What's in this pack</h3>
        <p className="pfm-hint">
          Optional. Add items only for combo packs. If empty, this box is hidden on the store.
        </p>
        {form.includes.map((item, i) => (
          <div key={i} className="pfm-row">
            <input
              placeholder="Item name"
              required
              value={item.name || ""}
              onChange={(e) => setRow("includes", i, "name", e.target.value)}
            />
            <input
              placeholder="Details (e.g. Traditional Red · 10 g)"
              value={item.note || ""}
              onChange={(e) => setRow("includes", i, "note", e.target.value)}
            />
            <input
              type="color"
              value={item.hex || "#c8102e"}
              onChange={(e) => setRow("includes", i, "hex", e.target.value)}
            />
            <button type="button" onClick={() => removeRow("includes", i)}>Remove</button>
          </div>
        ))}
        <button
          type="button"
          onClick={() => addRow("includes", { name: "", note: "", hex: "#c8102e" })}
        >
          + Add item
        </button>
      </section>

      <section className="pfm-card">
        <label>
          Highlights (one per line)
          <textarea
            rows="4"
            value={form.highlights}
            onChange={(e) => set("highlights", e.target.value)}
          />
        </label>
        <div className="pfm-grid">
          {[["text", "Offer text"], ["code", "Offer code"]].map(([key, label]) => (
            <label key={key}>
              {label}
              <input
                value={form.offer[key] || ""}
                onChange={(e) => set("offer", { ...form.offer, [key]: e.target.value })}
              />
            </label>
          ))}
        </div>
        <label className="pfm-check">
          <input
            type="checkbox"
            checked={form.isActive}
            onChange={(e) => set("isActive", e.target.checked)}
          />
          Show on store
        </label>
      </section>

      {error && <p className="pfm-error">{error}</p>}

      <div className="pfm-actions">
        <button type="button" onClick={() => navigate("/admin/products")}>Cancel</button>
        <button type="submit" className="pfm-save" disabled={saving}>
          {saving ? "Saving..." : "Save product"}
        </button>
      </div>
    </form>
  );
}