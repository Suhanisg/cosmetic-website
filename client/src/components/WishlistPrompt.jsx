import { useEffect, useState } from "react";
import { Heart, X, MessageCircle, CheckCircle2 } from "lucide-react";
import "./WishlistPrompt.css";

export default function WishlistPrompt({ prompt, onSave, onSkip, onClose }) {
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [done, setDone] = useState(false);

  // har nayi baar sheet khule to form saaf
  useEffect(() => {
    if (prompt) {
      setPhone("");
      setErr("");
      setBusy(false);
      setDone(false);
    }
  }, [prompt]);

  // number save hone ke baad 1.8s me band
  useEffect(() => {
    if (!done) return;
    const t = setTimeout(onClose, 1800);
    return () => clearTimeout(t);
  }, [done, onClose]);

  useEffect(() => {
    if (!prompt) return;
    const onKey = (e) => e.key === "Escape" && onSkip();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [prompt, onSkip]);

  if (!prompt) return null;

  const submit = async (e) => {
    e.preventDefault();
    if (!/^[6-9]\d{9}$/.test(phone)) {
      setErr("Enter a valid 10-digit mobile number.");
      return;
    }
    setBusy(true);
    setErr("");
    try {
      await onSave(phone);
      setDone(true);
    } catch (e2) {
      setErr(e2.message);
      setBusy(false);
    }
  };

  return (
    <div className="wlp-wrap" role="dialog" aria-label="Wishlist offer">
      <div className="wlp-sheet">
        <button className="wlp-x" aria-label="Close" onClick={onSkip}>
          <X size={18} />
        </button>

        {done ? (
          <div className="wlp-done">
            <CheckCircle2 size={30} />
            <p>You're on the list! We'll message you on WhatsApp.</p>
          </div>
        ) : (
          <>
            <p className="wlp-title">
              <Heart size={18} fill="currentColor" /> Saved!
            </p>
            <p className="wlp-text">
              Get an exclusive WhatsApp offer or price-drop alert on this item
            </p>
            {prompt.name && <p className="wlp-name">{prompt.name}</p>}

            <form className="wlp-form" onSubmit={submit} noValidate>
              <div className="wlp-input">
                <span>+91</span>
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  placeholder="10-digit mobile number"
                  autoComplete="tel-national"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
                />
              </div>
              <button className="wlp-btn" type="submit" disabled={busy}>
                <MessageCircle size={16} />
                {busy ? "Saving…" : "Notify me on WhatsApp"}
              </button>
            </form>

            {err && <p className="wlp-err">{err}</p>}

            <button className="wlp-skip" type="button" onClick={onSkip}>
              Skip for now
            </button>
          </>
        )}
      </div>
    </div>
  );
}