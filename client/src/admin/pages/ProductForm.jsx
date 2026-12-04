import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { X } from "lucide-react";
import { api } from "../api";
import "./ProductForm.css";

const EMPTY = {
  name: "", slug: "", category: "", tag: "", badge: "", subtitle: "",
  cardNote: "", deliveryNote: "", price: "", mrp: "", stockQty: 0,
  sizes: [], shades: [], images: [], highlights: "",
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

function Photos({ images, onChange, onError }) {
  const [busy, setBusy] = useState(false);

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

  return (
    <div className="pfm-photos">
      {images.map((url) => (
        <div key={url} className="pfm-photo">
          <img src={url} alt="" />
          <button
            type="button"
            aria-label="Remove photo"
            onClick={() => onChange((current) => current.filter((u) => u !== url))}
          >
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
      shades: form.shades.map((s) => ({ ...s, id: s.id || slugify(s.name) })),
      highlights: form.highlights.split("\n").map((h) => h.trim()).filter(Boolean),
    };
    if (form.shades.length) body.swatches = form.shades.map((s) => s.hex);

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
              <button type="button" onClick={() => removeRow("shades", i)}>Remove</button>
            </div>
            <input
              placeholder="Subtitle"
              value={s.subtitle || ""}
              onChange={(e) => setRow("shades", i, "subtitle", e.target.value)}
            />
            <Photos
              images={s.images || []}
              onChange={(fn) => setRow("shades", i, "images", fn)}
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

      <section className="pfm-card">
        <h3>Product photos</h3>
        <Photos
          images={form.images}
          onChange={(fn) => setForm((f) => ({ ...f, images: fn(f.images) }))}
          onError={setError}
        />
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