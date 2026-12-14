import { useEffect, useState } from "react";
import { MapPin, Plus } from "lucide-react";
import { indianStates } from "../data/checkout";
import { loadBook, saveBook, newId, MAX_ADDRESSES } from "../utils/addressBook";
import "./AddressBook.css";

const emptyForm = {
  name: "",
  phone: "",
  pincode: "",
  line1: "",
  line2: "",
  city: "",
  state: "",
};

const validate = (f) => {
  const er = {};
  if (f.name.trim().length < 2) er.name = "Enter your full name";
  if (!/^[6-9]\d{9}$/.test(f.phone)) er.phone = "Enter a valid 10 digit mobile number";
  if (!/^\d{6}$/.test(f.pincode)) er.pincode = "Enter a valid 6 digit pincode";
  if (f.line1.trim().length < 5) er.line1 = "Enter house no. and street";
  if (!f.city.trim()) er.city = "Enter your city";
  if (!f.state) er.state = "Select your state";
  return er;
};

function Field({ label, error, wide, children }) {
  return (
    <label className={`yab-field ${wide ? "yab-field--wide" : ""}`}>
      <span className="yab-label">{label}</span>
      {children}
      {error && <span className="yab-error">{error}</span>}
    </label>
  );
}

function AddressBook({ onChange }) {
  const [book, setBook] = useState(loadBook);
  const [selectedId, setSelectedId] = useState(book.defaultId);
  const [editId, setEditId] = useState(book.list.length ? null : "new");
  const [form, setForm] = useState(emptyForm);
  const [makeDefault, setMakeDefault] = useState(false);
  const [errors, setErrors] = useState({});

  const selected = book.list.find((a) => a.id === selectedId) || null;
  const open = editId !== null;

  useEffect(() => {
    saveBook(book);
  }, [book]);

  useEffect(() => {
    onChange(open ? null : selected);
  }, [open, selected, onChange]);

  const openForm = (address) => {
    setEditId(address ? address.id : "new");
    setForm(address ? { ...emptyForm, ...address } : emptyForm);
    setMakeDefault(address ? address.id === book.defaultId : false);
    setErrors({});
  };

  const closeForm = () => {
    setEditId(null);
    setErrors({});
  };

  const setField = (key) => (e) => {
    const raw = e.target.value;
    const value = key === "phone" || key === "pincode" ? raw.replace(/\D/g, "") : raw;
    setForm((f) => ({ ...f, [key]: value }));
  };

  const submit = () => {
    const er = validate(form);
    setErrors(er);
    if (Object.keys(er).length) return;

    const id = editId === "new" ? newId() : editId;
    const entry = { ...form, id };
    setBook((b) => {
      const list =
        editId === "new" ? [...b.list, entry] : b.list.map((a) => (a.id === id ? entry : a));
      const defaultId = makeDefault || !b.defaultId ? id : b.defaultId;
      return { list, defaultId };
    });
    setSelectedId(id);
    setEditId(null);
  };

  const remove = (id) => {
    if (!window.confirm("Delete this address?")) return;
    const list = book.list.filter((a) => a.id !== id);
    const defaultId = book.defaultId === id ? list[0]?.id || "" : book.defaultId;
    setBook({ list, defaultId });
    if (selectedId === id) setSelectedId(defaultId);
    if (!list.length) openForm(null);
  };

  const sorted = [...book.list].sort(
    (a, b) => Number(b.id === book.defaultId) - Number(a.id === book.defaultId)
  );

  return (
    <div className="yab-wrap">
      {book.list.length > 0 && <h2 className="yab-title">Delivery address</h2>}

      {sorted.map((a) => (
        <div key={a.id} className={`yab-card ${a.id === selectedId ? "yab-card--on" : ""}`}>
          <label className="yab-pick">
            <input
              type="radio"
              name="yab-address"
              checked={a.id === selectedId}
              onChange={() => setSelectedId(a.id)}
            />
            <span className="yab-text">
              <span className="yab-head">
                <strong>{a.name}</strong>
                {a.id === book.defaultId && <em className="yab-badge">Default</em>}
              </span>
              <span>
                {a.line1}
                {a.line2 ? `, ${a.line2}` : ""}, {a.city}, {a.state} – {a.pincode}
              </span>
              <span>+91 {a.phone}</span>
            </span>
          </label>
          <div className="yab-actions">
            <button type="button" onClick={() => openForm(a)}>
              Edit
            </button>
            <button type="button" onClick={() => remove(a.id)}>
              Delete
            </button>
            {a.id !== book.defaultId && (
              <button type="button" onClick={() => setBook((b) => ({ ...b, defaultId: a.id }))}>
                Set as default
              </button>
            )}
          </div>
        </div>
      ))}

      {!open && book.list.length < MAX_ADDRESSES && (
        <button type="button" className="yab-add" onClick={() => openForm(null)}>
          {book.list.length ? <Plus size={16} /> : <MapPin size={16} />}
          {book.list.length ? "Add another address" : "Add address"}
        </button>
      )}

      {open && (
        <div className="yab-form">
          <h3 className="yab-title">
            {editId === "new"
              ? book.list.length
                ? "Add another address"
                : "Add delivery address"
              : "Edit address"}
          </h3>
          <div className="yab-grid">
            <Field label="Full name" error={errors.name} wide>
              <input value={form.name} onChange={setField("name")} placeholder="Your name" autoComplete="name" />
            </Field>
            <Field label="Mobile number" error={errors.phone}>
              <input inputMode="numeric" maxLength={10} value={form.phone} onChange={setField("phone")} placeholder="10 digit number" autoComplete="tel-national" />
            </Field>
            <Field label="Pincode" error={errors.pincode}>
              <input inputMode="numeric" maxLength={6} value={form.pincode} onChange={setField("pincode")} placeholder="6 digit pincode" autoComplete="postal-code" />
            </Field>
            <Field label="House no., building, street" error={errors.line1} wide>
              <input value={form.line1} onChange={setField("line1")} placeholder="House no., street" autoComplete="address-line1" />
            </Field>
            <Field label="Area, landmark (optional)" wide>
              <input value={form.line2} onChange={setField("line2")} placeholder="Area, landmark" autoComplete="address-line2" />
            </Field>
            <Field label="City" error={errors.city}>
              <input value={form.city} onChange={setField("city")} placeholder="City" autoComplete="address-level2" />
            </Field>
            <Field label="State" error={errors.state}>
              <select value={form.state} onChange={setField("state")}>
                <option value="">Select state</option>
                {indianStates.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <label className="yab-check">
            <input type="checkbox" checked={makeDefault} onChange={(e) => setMakeDefault(e.target.checked)} />
            Make this my default address
          </label>
          <div className="yab-form-actions">
            <button type="button" className="yab-save" onClick={submit}>
              Save address
            </button>
            {book.list.length > 0 && (
              <button type="button" className="yab-cancel" onClick={closeForm}>
                Cancel
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default AddressBook;