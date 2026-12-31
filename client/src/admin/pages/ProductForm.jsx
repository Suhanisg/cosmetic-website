import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Play, X } from "lucide-react";
import { DndContext, MouseSensor, TouchSensor, closestCenter, useSensor, useSensors } from "@dnd-kit/core";
import { SortableContext, arrayMove, rectSortingStrategy, useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { removeBackground } from "@imgly/background-removal";
import { api } from "../api";
import "./ProductForm.css";
import { swatch } from "../../utils/swatch";
import { isVideo, playUrl, posterOf } from "../../utils/media";

const EMPTY = {
  name: "", slug: "", category: "", tag: "", badge: "", subtitle: "",
  cardNote: "", deliveryNote: "", price: "", mrp: "", stockQty: 0,
  sizes: [], shades: [], images: [], imageAdjust: [], highlights: "",
  includes: [], offer: { text: "", code: "" }, isActive: true,
};

const COMMON_FIELDS = [
  ["name", "Name"],
  ["slug", "Slug (URL)"],
  ["category", "Category"],
];

const DETAIL_FIELDS = [
  ["subtitle", "Subtitle"],
  ["tag", "Tag"],
  ["badge", "Badge"],
  ["cardNote", "Card note"],
  ["deliveryNote", "Delivery note"],
];

const DETAIL_KEYS = [
  ...DETAIL_FIELDS.map(([key]) => key),
  "price", "mrp", "stockQty", "sizes", "highlights", "includes", "offer",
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

const cleanItems = (list) => (list || []).filter((item) => item.name?.trim());

const toLines = (text) =>
  (text || "").split("\n").map((h) => h.trim()).filter(Boolean);

function PackItems({ items, onChange }) {
  const update = (index, key, value) =>
    onChange((list) => list.map((item, i) => (i === index ? { ...item, [key]: value } : item)));

  return (
    <>
      {items.map((item, i) => (
        <div key={i} className="pfm-row">
          <input
            placeholder="Item name"
            value={item.name || ""}
            onChange={(e) => update(i, "name", e.target.value)}
          />
          <input
            placeholder="Details (e.g. Traditional Red · 10 g)"
            value={item.note || ""}
            onChange={(e) => update(i, "note", e.target.value)}
          />
          <input
            type="color"
            value={item.hex || "#c8102e"}
            onChange={(e) => update(i, "hex", e.target.value)}
          />
          <button type="button" onClick={() => onChange((list) => list.filter((_, n) => n !== i))}>
            Remove
          </button>
        </div>
      ))}
      <button
        type="button"
        onClick={() => onChange((list) => [...list, { name: "", note: "", hex: "#c8102e" }])}
      >
        + Add item
      </button>
    </>
  );
}

const stopDrag = (e) => e.stopPropagation();

function MediaTile({ url, cover, selected, onSelect, onRemove }) {
  const { listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: url });
  const video = isVideo(url);
  const classes = [
    "pfm-photo",
    selected ? "pfm-photo--on" : "",
    isDragging ? "pfm-photo--drag" : "",
  ].join(" ");

  return (
    <div
      ref={setNodeRef}
      className={classes}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      {...listeners}
    >
      <img
        src={video ? posterOf(url) : url}
        alt=""
        draggable={false}
        role="button"
        tabIndex={0}
        onClick={onSelect}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onSelect();
          }
        }}
      />
      {video && (
        <span className="pfm-play">
          <Play size={16} />
        </span>
      )}
      {cover && <span className="pfm-cover">Cover</span>}
      <button
        type="button"
        aria-label="Remove"
        onMouseDown={stopDrag}
        onTouchStart={stopDrag}
        onClick={onRemove}
      >
        <X size={12} />
      </button>
    </div>
  );
}

function Photos({ images, adjust, onChange, onAdjust }) {
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [picked, setPicked] = useState("");
  const [undo, setUndo] = useState(null);

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 8 } })
  );

  const reorder = ({ active, over }) => {
    if (!over || active.id === over.id) return;
    onChange((current) =>
      arrayMove(current, current.indexOf(active.id), current.indexOf(over.id))
    );
  };

  const move = (url, step) =>
    onChange((current) => {
      const from = current.indexOf(url);
      const to = from + step;
      if (to < 0 || to >= current.length) return current;
      return arrayMove(current, from, to);
    });

  const upload = async (e) => {
    const files = [...e.target.files];
    e.target.value = "";
    if (!files.length) return;
    const body = new FormData();
    files.forEach((f) => body.append("images", f));
    setBusy(true);
    setProblem("");
    try {
      const { urls } = await api("/uploads", { method: "POST", body });
      onChange((current) => [...current, ...urls]);
    } catch (err) {
      setProblem(err.message);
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
    setProblem("");
    try {
      const source = await (await fetch(url)).blob();
      const cut = await removeBackground(source, { output: { format: "image/png" } });
      const body = new FormData();
      body.append("images", new File([cut], "no-bg.png", { type: "image/png" }));
      const { urls } = await api("/uploads", { method: "POST", body });
      swap(url, urls[0]);
      setUndo({ from: url, to: urls[0] });
    } catch (err) {
      setProblem(err.message || "Could not remove the background");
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
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={reorder}>
          <SortableContext items={images} strategy={rectSortingStrategy}>
            {images.map((url, i) => (
              <MediaTile
                key={url}
                url={url}
                cover={i === 0}
                selected={picked === url}
                onSelect={() => setPicked((p) => (p === url ? "" : url))}
                onRemove={() => remove(url)}
              />
            ))}
          </SortableContext>
        </DndContext>
        <label className="pfm-upload">
          {busy ? "Uploading..." : "+ Photo / Video"}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,video/mp4,video/webm,video/quicktime"
            multiple
            hidden
            disabled={busy}
            onChange={upload}
          />
        </label>
      </div>

      {problem && (
        <p className="pfm-alert" role="alert">
          {problem}
        </p>
      )}

      {images.length > 0 && !cur && (
        <p className="pfm-hint">
          Drag to change the order (on phone, press and hold first). Tap to adjust. The first one
          is the cover and must be a photo.
        </p>
      )}

      {cur && (
        <div className="pfm-adj">
          {isVideo(cur.src) ? (
            <video
              className="pfm-adj-video"
              src={playUrl(cur.src)}
              poster={posterOf(cur.src)}
              controls
              playsInline
            />
          ) : (
            <div className="pfm-adj-preview">
              <img
                src={cur.src}
                alt=""
                style={{ objectFit: "contain", objectPosition: `${cur.x}% ${cur.y}%` }}
              />
            </div>
          )}
          <div className="pfm-adj-ctrl">
            <p className="pfm-adj-title">{isVideo(cur.src) ? "Video" : "Adjust photo"}</p>

            <div className="pfm-seg">
              <button
                type="button"
                disabled={images.indexOf(cur.src) === 0}
                onClick={() => move(cur.src, -1)}
              >
                Move earlier
              </button>
              <button
                type="button"
                disabled={images.indexOf(cur.src) === images.length - 1}
                onClick={() => move(cur.src, 1)}
              >
                Move later
              </button>
            </div>

            {!isVideo(cur.src) && (
              <>
                <div className="pfm-seg">
                  <button type="button" disabled={removing} onClick={() => removeBg(cur.src)}>
                    {removing ? "Removing background..." : "Remove background"}
                  </button>
                  {undo && undo.to === cur.src && !removing && (
                    <button type="button" onClick={undoRemove}>Undo</button>
                  )}
                </div>
                {removing && (
                  <p className="pfm-hint">
                    First time can take a minute. Please keep this page open.
                  </p>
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
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}

const isEmpty = (v) =>
  v === undefined ||
  v === null ||
  v === "" ||
  (Array.isArray(v) && !v.length) ||
  (typeof v === "object" && !Array.isArray(v) && !v.text && !v.code);

const pickDetails = (source) => {
  const picked = {};
  DETAIL_KEYS.forEach((key) => {
    if (source[key] !== undefined) picked[key] = structuredClone(source[key]);
  });
  return picked;
};

const fillShade = (shade, source, name) => {
  const filled = { ...shade, title: shade.title || name };
  const details = pickDetails(source);
  Object.keys(details).forEach((key) => {
    if (isEmpty(filled[key])) filled[key] = details[key];
  });
  return filled;
};

const hasOwnDetails = (s) => s.price != null || Boolean(s.sizes?.length);

const cleanSizes = (list) =>
  (list || [])
    .filter((s) => s.label?.trim())
    .map((s) => ({
      ...s,
      price: toNumber(s.price),
      mrp: toNumber(s.mrp),
      stockQty: Number(s.stockQty) || 0,
    }));

const cleanDetails = (d) => ({
  ...d,
  price: toNumber(d.price),
  mrp: toNumber(d.mrp),
  stockQty: Number(d.stockQty) || 0,
  sizes: cleanSizes(d.sizes),
  highlights: toLines(d.highlights),
  includes: cleanItems(d.includes),
});

function Details({ data, onChange }) {
  const sizes = data.sizes || [];
  const offer = data.offer || {};
  const editList = (key, fn) => onChange(key, (list) => fn(list || []));
  const editSize = (index, key, value) =>
    editList("sizes", (list) => list.map((s, i) => (i === index ? { ...s, [key]: value } : s)));

  return (
    <>
      <div className="pfm-grid">
        {DETAIL_FIELDS.map(([key, label]) => (
          <label key={key}>
            {label}
            <input value={data[key] || ""} onChange={(e) => onChange(key, e.target.value)} />
          </label>
        ))}
      </div>

      <p className="pfm-sub">Sizes and price</p>
      {sizes.map((s, i) => (
        <div key={i} className="pfm-row">
          {["label", "price", "mrp", "stockQty"].map((key) => (
            <input
              key={key}
              placeholder={key === "stockQty" ? "stock" : key}
              type={key === "label" ? "text" : "number"}
              min="0"
              required={key !== "stockQty"}
              value={s[key] ?? ""}
              onChange={(e) => editSize(i, key, e.target.value)}
            />
          ))}
          <button
            type="button"
            onClick={() => editList("sizes", (list) => list.filter((_, n) => n !== i))}
          >
            Remove
          </button>
        </div>
      ))}
      <button
        type="button"
        onClick={() =>
          editList("sizes", (list) => [...list, { label: "", price: "", mrp: "", stockQty: 0 }])
        }
      >
        + Add size
      </button>
      {!sizes.length && (
        <div className="pfm-grid">
          {[["price", "Price"], ["mrp", "MRP"], ["stockQty", "Stock"]].map(([key, label]) => (
            <label key={key}>
              {label}
              <input
                type="number"
                min="0"
                value={data[key] ?? ""}
                onChange={(e) => onChange(key, e.target.value)}
              />
            </label>
          ))}
        </div>
      )}

      <label>
        Highlights (one per line)
        <textarea
          rows="4"
          value={data.highlights || ""}
          onChange={(e) => onChange("highlights", e.target.value)}
        />
      </label>

      <p className="pfm-sub">What's in this pack (empty = hidden on the store)</p>
      <PackItems items={data.includes || []} onChange={(fn) => editList("includes", fn)} />

      <div className="pfm-grid">
        {[["text", "Offer text"], ["code", "Offer code"]].map(([key, label]) => (
          <label key={key}>
            {label}
            <input
              value={offer[key] || ""}
              onChange={(e) => onChange("offer", { ...offer, [key]: e.target.value })}
            />
          </label>
        ))}
      </div>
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
  const [tab, setTab] = useState(0);
  const multi = form.shades.length > 1;
  const active = Math.max(0, Math.min(tab, form.shades.length - 1));
  const shade = form.shades[active];

  useEffect(() => {
    if (!id) return;
    api(`/products/${id}`)
      .then(({ product }) => {
        const toText = (list) => (list || []).join("\n");
        const loaded = {
          ...EMPTY,
          ...product,
          highlights: toText(product.highlights),
          includes: product.includes || [],
          sizes: product.sizes || [],
          offer: { ...EMPTY.offer, ...product.offer },
        };
        let shades = (product.shades || []).map((s) => ({
          ...s,
          highlights: toText(s.highlights),
        }));
        if (shades.length > 1) {
          shades = shades.map((s) =>
            hasOwnDetails(s) ? s : fillShade(s, loaded, loaded.name)
          );
        } else if (shades.length === 1) {
          loaded.subtitle = shades[0].subtitle || loaded.subtitle;
        }
        setForm({ ...loaded, shades });
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [id]);

  const apply = (object, key, value) => ({
    ...object,
    [key]: typeof value === "function" ? value(object[key]) : value,
  });

  const set = (key, value) => setForm((f) => apply(f, key, value));

  const setShade = (index, key, value) =>
    setForm((f) => ({
      ...f,
      shades: f.shades.map((s, i) => (i === index ? apply(s, key, value) : s)),
    }));

  const addShade = () => {
    setForm((f) => {
      const added = { name: "", note: "", hex: "#c8102e", images: [] };
      let shades = [...f.shades, added];
      if (shades.length > 1) {
        const source = f.shades.length > 1 ? f.shades[0] : f;
        shades = shades.map((s) => fillShade(s, source, f.name));
      }
      return { ...f, shades };
    });
    setTab(form.shades.length);
  };

  const removeShade = (index) => {
    if (!window.confirm("Remove this shade and its details?")) return;
    setForm((f) => {
      const shades = f.shades.filter((_, i) => i !== index);
      const details = shades.length === 1 ? pickDetails(shades[0]) : {};
      return { ...f, ...details, shades };
    });
    setTab(0);
  };

  const fail = (index, message) => {
    setTab(index);
    setError(message);
  };

  const submit = async (e) => {
    e.preventDefault();
    for (const [i, s] of form.shades.entries()) {
      if (!s.name?.trim()) return fail(i, `Please enter a name for shade ${i + 1}.`);
      const badSize = multi && (s.sizes || []).some((z) => !z.label || z.price === "" || z.mrp === "");
      if (badSize) return fail(i, `Please complete the sizes for ${s.name}.`);
    }
    const videoCover = form.shades.findIndex((s) => isVideo(s.images?.[0]));
    if (videoCover >= 0) {
      return fail(videoCover, "The first item must be a photo. Please drag a photo to the start.");
    }
    if (isVideo(form.images[0])) {
      return setError("The first item must be a photo. Please drag a photo to the start.");
    }
    setSaving(true);
    setError("");

    const shades = form.shades.map((s) => {
      const base = {
        ...s,
        id: s.id || slugify(s.name),
        imageAdjust: cleanAdjust(s.imageAdjust, s.images || []),
      };
      if (multi) return cleanDetails(base);
      [...DETAIL_KEYS, "title"].forEach((key) => delete base[key]);
      return { ...base, subtitle: form.subtitle };
    });

    const main = multi ? { ...form, ...pickDetails(shades[0]) } : cleanDetails(form);
    const includes = multi ? [] : main.includes;

    const body = {
      ...main,
      slug: slugify(form.slug || form.name),
      shades,
      imageAdjust: cleanAdjust(form.imageAdjust, form.images),
      includes: includes.length ? includes : null,
      pack:
        includes.length > 1 && form.pack?.length
          ? includes.map((item, i) => ({ ...(form.pack[i] || form.pack[0]), hex: item.hex }))
          : null,
    };
    if (shades.length) body.swatches = shades.map(swatch);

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

  const photos = shade && (
    <>
      <p className="pfm-sub">Photos for {shade.name || "this shade"}</p>
      {!(shade.images || []).length && (
        <p className="pfm-warn">No photos yet. Add at least one photo for this shade.</p>
      )}
      <Photos
        key={active}
        images={shade.images || []}
        adjust={shade.imageAdjust || []}
        onChange={(fn) => setShade(active, "images", (list) => fn(list || []))}
        onAdjust={(fn) => setShade(active, "imageAdjust", (list) => fn(list || []))}
      />
    </>
  );

  return (
    <form className="pfm-page" onSubmit={submit}>
      <h2>{id ? "Edit product" : "Add product"}</h2>

      <section className="pfm-card pfm-grid">
        {COMMON_FIELDS.map(([key, label]) => (
          <label key={key}>
            {label}
            <input
              value={form[key] || ""}
              required={key !== "slug"}
              onChange={(e) => set(key, e.target.value)}
            />
          </label>
        ))}
      </section>

      <section className="pfm-card">
        <h3>Shades</h3>
        {multi && (
          <>
            <p className="pfm-hint">
              Each shade has its own details. For now the store uses the first shade's price and
              stock for all shades.
            </p>
            <div className="pfm-seg">
              {form.shades.map((s, i) => (
                <button
                  key={i}
                  type="button"
                  className={i === active ? "pfm-seg-on" : ""}
                  onClick={() => setTab(i)}
                >
                  {s.name || `Shade ${i + 1}`}
                </button>
              ))}
            </div>
          </>
        )}

        {shade && (
          <div className="pfm-shade">
            <div className="pfm-row">
              <input
                placeholder="Shade name"
                value={shade.name || ""}
                onChange={(e) => setShade(active, "name", e.target.value)}
              />
              <input
                placeholder="Note"
                value={shade.note || ""}
                onChange={(e) => setShade(active, "note", e.target.value)}
              />
              <input
                type="color"
                value={shade.hex || "#c8102e"}
                onChange={(e) => setShade(active, "hex", e.target.value)}
              />
              {shade.hex2 ? (
                <>
                  <input
                    type="color"
                    value={shade.hex2}
                    onChange={(e) => setShade(active, "hex2", e.target.value)}
                  />
                  <button type="button" onClick={() => setShade(active, "hex2", "")}>
                    Remove 2nd colour
                  </button>
                </>
              ) : (
                <button type="button" onClick={() => setShade(active, "hex2", "#6e2331")}>
                  + 2nd colour
                </button>
              )}
              <span className="pfm-swatch" style={{ background: swatch(shade) }} />
              <button type="button" onClick={() => removeShade(active)}>Remove shade</button>
            </div>

            {multi && (
              <>
                <label>
                  Product title
                  <input
                    value={shade.title || ""}
                    onChange={(e) => setShade(active, "title", e.target.value)}
                  />
                </label>
                {photos}
                <Details
                  key={active}
                  data={shade}
                  onChange={(key, value) => setShade(active, key, value)}
                />
              </>
            )}
          </div>
        )}

        <button type="button" onClick={addShade}>+ Add shade</button>
      </section>

      {!multi && (
        <>
          <section className="pfm-card">
            <h3>Product details</h3>
            <Details data={form} onChange={set} />
          </section>

          <section className="pfm-card">
            {photos || (
              <>
                <h3>Product photos</h3>
                <Photos
                  images={form.images}
                  adjust={form.imageAdjust || []}
                  onChange={(fn) => set("images", fn)}
                  onAdjust={(fn) => set("imageAdjust", (list) => fn(list || []))}
                />
              </>
            )}
          </section>
        </>
      )}

      {form.shades.length > 0 && form.images.length > 0 && (
        <section className="pfm-card">
          <p className="pfm-hint">
            {form.images.length} old common photo(s) are saved. They show only for a shade that
            has no photos of its own.
          </p>
          <button
            type="button"
            onClick={() => setForm((f) => ({ ...f, images: [], imageAdjust: [] }))}
          >
            Remove old common photos
          </button>
        </section>
      )}

      <section className="pfm-card">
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