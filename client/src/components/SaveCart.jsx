import { useState } from "react";
import { MessageCircle, X } from "lucide-react";
import { useToast } from "../context/ToastContext";
import { saveCartLead, toLines } from "../data/cartLeadApi";
import "./SaveCart.css";

const PHONE = /^[6-9]\d{9}$/;

const cleanPhone = (value) => {
  let digits = value.replace(/\D/g, "");
  if (digits.length > 10 && digits.startsWith("91")) digits = digits.slice(2);
  return digits.slice(0, 10);
};

export default function SaveCart({ items }) {
  const { showToast } = useToast();
  const lines = toLines(items);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (!lines.length) return null;

  const close = () => {
    setOpen(false);
    setError("");
  };

  const submit = async (e) => {
    e.preventDefault();
    if (name.trim().length < 2) return setError("Please enter your name.");
    if (!PHONE.test(phone)) return setError("Enter a valid 10-digit WhatsApp number.");
    setBusy(true);
    setError("");
    try {
      await saveCartLead({ customerName: name.trim(), whatsappNumber: phone, items: lines });
      setOpen(false);
      showToast("Cart saved. We will WhatsApp you soon");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  if (!open) {
    return (
      <button type="button" className="svc-trigger" onClick={() => setOpen(true)}>
        <MessageCircle size={16} />
        Save Cart / Get on WhatsApp
      </button>
    );
  }

  return (
    <form className="svc-form" onSubmit={submit} noValidate>
      <div className="svc-head">
        <div>
          <b>Save your cart</b>
          <span>We will send it to your WhatsApp so you can order anytime.</span>
        </div>
        <button type="button" className="svc-x" onClick={close} aria-label="Close">
          <X size={16} />
        </button>
      </div>

      <label className="svc-field">
        <span>Your name</span>
        <input
          value={name}
          maxLength={60}
          autoComplete="name"
          placeholder="e.g. Priya Sharma"
          onChange={(e) => setName(e.target.value)}
        />
      </label>

      <label className="svc-field">
        <span>WhatsApp number</span>
        <div className="svc-phone">
          <i>+91</i>
          <input
            value={phone}
            inputMode="numeric"
            autoComplete="tel-national"
            placeholder="10-digit mobile number"
            onChange={(e) => setPhone(cleanPhone(e.target.value))}
          />
        </div>
      </label>

      {error && <p className="svc-error">{error}</p>}

      <button type="submit" className="svc-submit" disabled={busy}>
        {busy ? "Saving…" : "Save my cart"}
      </button>
    </form>
  );
}