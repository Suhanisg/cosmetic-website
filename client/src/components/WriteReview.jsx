import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, ImagePlus, PenLine, Star, X } from "lucide-react";
import { products } from "../data/store";
import "./WriteReview.css";

const MAX_PHOTOS = 2;
const MAX_MB = 5;

const makeOptions = () =>
  products.flatMap((p) =>
    p.shades?.length ? p.shades.map((s) => `${p.name} - ${s.name}`) : [p.name]
  );

const emptyForm = (product) => ({ name: "", city: "", product, rating: 0, text: "" });

function Stars({ value, onChange }) {
  const [hover, setHover] = useState(0);
  const shown = hover || value;

  return (
    <div className="wrv-stars" role="radiogroup" aria-label="Rating" onMouseLeave={() => setHover(0)}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={value === n}
          aria-label={`${n} star${n > 1 ? "s" : ""}`}
          className={`wrv-star ${n <= shown ? "wrv-star--on" : ""}`}
          onMouseEnter={() => setHover(n)}
          onFocus={() => setHover(n)}
          onBlur={() => setHover(0)}
          onClick={() => onChange(n)}
        >
          <Star size={30} fill={n <= shown ? "currentColor" : "none"} strokeWidth={1.6} />
        </button>
      ))}
    </div>
  );
}

function Modal({ defaultProduct, onClose: finishClose, onSubmit }) {
  const [closing, setClosing] = useState(false);
  const onClose = useCallback(() => setClosing(true), []);
  useEffect(() => {
    if (!closing) return undefined;
    const t = setTimeout(finishClose, 280);
    return () => clearTimeout(t);
  }, [closing, finishClose]);
  const uid = useId();
  const options = useMemo(makeOptions, []);
  const first = useRef(null);
  const [form, setForm] = useState(() =>
    emptyForm(options.find((o) => o.startsWith(defaultProduct || "\u0000")) || options[0] || "")
  );
  const [photos, setPhotos] = useState([]);
  const [errors, setErrors] = useState({});
  const [sent, setSent] = useState(false);
  const photosRef = useRef(photos);
  const keep = useRef(false);

  photosRef.current = photos;

  useEffect(() => {
    first.current?.focus();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
      if (!keep.current) photosRef.current.forEach((p) => URL.revokeObjectURL(p.url));
    };
  }, []);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const addPhotos = (e) => {
    const files = [...e.target.files];
    e.target.value = "";
    const room = MAX_PHOTOS - photos.length;
    const picked = files
      .filter((f) => f.type.startsWith("image/") && f.size <= MAX_MB * 1024 * 1024)
      .slice(0, room)
      .map((f) => ({ id: `${f.name}-${f.size}-${Math.random()}`, url: URL.createObjectURL(f) }));
    setErrors((er) => ({
      ...er,
      photos:
        picked.length < Math.min(files.length, room)
          ? `Only images up to ${MAX_MB} MB are allowed`
          : "",
    }));
    setPhotos((list) => [...list, ...picked]);
  };

  const removePhoto = (id) => {
    const target = photos.find((p) => p.id === id);
    if (target) URL.revokeObjectURL(target.url);
    setPhotos((list) => list.filter((p) => p.id !== id));
  };

  const submit = (e) => {
    e.preventDefault();
    const er = {};
    if (form.name.trim().length < 2) er.name = "Please enter your name";
    if (!form.rating) er.rating = "Please select a star rating";
    if (form.text.trim().length < 10) er.text = "Please write at least 10 characters";
    setErrors(er);
    if (Object.keys(er).length) return;

    keep.current = true;
    onSubmit({
      id: `${Date.now()}`,
      name: form.name.trim(),
      city: form.city.trim(),
      product: form.product,
      rating: form.rating,
      text: form.text.trim(),
      photos: photos.map((p) => p.url),
    });
    setSent(true);
  };

  const again = () => {
    keep.current = false;
    setForm(emptyForm(form.product));
    setPhotos([]);
    setErrors({});
    setSent(false);
  };

  return (
    <div className={closing ? "wrv-backdrop wrv-backdrop--out" : "wrv-backdrop"}>
      <div className={closing ? "wrv-dialog wrv-dialog--out" : "wrv-dialog"} role="dialog" aria-modal="true" aria-labelledby={`${uid}-title`}>
        <button className="wrv-close" onClick={onClose} aria-label="Close">
          <X size={20} />
        </button>

        {sent ? (
          <div className="wrv-thanks">
            <span className="wrv-thanks-icon">
              <Check size={30} strokeWidth={2.4} />
            </span>
            <h3 id={`${uid}-title`}>Thank you!</h3>
            <p>Your review has been captured for preview.</p>
            <div className="wrv-thanks-actions">
              <button className="wrv-primary" onClick={onClose}>
                Done
              </button>
              <button className="wrv-ghost" onClick={again}>
                Write another
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={submit} noValidate>
            <h3 id={`${uid}-title`} className="wrv-title">
              Write a review
            </h3>
            <p className="wrv-lead">Tell other women how it worked for you.</p>

            <div className="wrv-field">
              <label htmlFor={`${uid}-product`}>Product</label>
              <select id={`${uid}-product`} value={form.product} onChange={set("product")}>
                {options.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            </div>

            <div className="wrv-field">
              <span className="wrv-label">Your rating</span>
              <Stars value={form.rating} onChange={(rating) => setForm((f) => ({ ...f, rating }))} />
              {errors.rating && <span className="wrv-error">{errors.rating}</span>}
            </div>

            <div className="wrv-two">
              <div className="wrv-field">
                <label htmlFor={`${uid}-name`}>Name</label>
                <input
                  id={`${uid}-name`}
                  ref={first}
                  value={form.name}
                  onChange={set("name")}
                  placeholder="Riya Sharma"
                  autoComplete="name"
                />
                {errors.name && <span className="wrv-error">{errors.name}</span>}
              </div>
              <div className="wrv-field">
                <label htmlFor={`${uid}-city`}>City</label>
                <input
                  id={`${uid}-city`}
                  value={form.city}
                  onChange={set("city")}
                  placeholder="Jaipur"
                  autoComplete="address-level2"
                />
              </div>
            </div>

            <div className="wrv-field">
              <label htmlFor={`${uid}-text`}>Your review</label>
              <textarea
                id={`${uid}-text`}
                rows={4}
                value={form.text}
                onChange={set("text")}
                placeholder="Colour, texture, how long it lasts..."
              />
              {errors.text && <span className="wrv-error">{errors.text}</span>}
            </div>

            <div className="wrv-field">
              <span className="wrv-label">
                Photos <em>(optional, up to {MAX_PHOTOS})</em>
              </span>
              <div className="wrv-photos">
                {photos.map((p) => (
                  <div key={p.id} className="wrv-photo">
                    <img src={p.url} alt="Review preview" />
                    <button type="button" onClick={() => removePhoto(p.id)} aria-label="Remove photo">
                      <X size={12} />
                    </button>
                  </div>
                ))}
                {photos.length < MAX_PHOTOS && (
                  <label className="wrv-add">
                    <ImagePlus size={20} />
                    <span>Add</span>
                    <input type="file" accept="image/*" multiple hidden onChange={addPhotos} />
                  </label>
                )}
              </div>
              {errors.photos && <span className="wrv-error">{errors.photos}</span>}
            </div>

            <button type="submit" className="wrv-primary wrv-submit">
              Submit review
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export default function WriteReview({ productName, onSubmit }) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);

  return (
    <div className="wrv-wrap">
      <button className="wrv-open" onClick={() => setOpen(true)}>
        <PenLine size={16} />
        Write a review
      </button>

      {open &&
        createPortal(
          <Modal defaultProduct={productName} onClose={close} onSubmit={onSubmit} />,
          document.body
        )}
    </div>
  );
}