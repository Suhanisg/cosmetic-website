import { useState } from "react";
import { Tag, X } from "lucide-react";
import "./CouponBox.css";

export default function CouponBox({ coupon }) {
  const [input, setInput] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    if (await coupon.apply(input)) setInput("");
  };

  if (coupon.code) {
    const ok = coupon.discount > 0;
    return (
      <div className={`cpn-applied ${ok ? "" : "cpn-applied--off"}`}>
        <Tag size={18} />
        <div className="cpn-applied-text">
          <strong>{coupon.code}</strong>
          <span>{coupon.pending ? "Checking…" : coupon.message}</span>
        </div>
        <button type="button" onClick={coupon.remove} aria-label="Remove coupon">
          <X size={16} />
        </button>
      </div>
    );
  }

  return (
    <form className="cpn" onSubmit={submit}>
      <div className="cpn-row">
        <input
          type="text"
          value={input}
          maxLength={20}
          placeholder="Promo code"
          aria-label="Promo code"
          autoCapitalize="characters"
          onChange={(e) => setInput(e.target.value.toUpperCase())}
        />
        <button type="submit" disabled={!input.trim() || coupon.busy}>
          {coupon.busy ? "…" : "Apply"}
        </button>
      </div>
      {coupon.error && <p className="cpn-error">{coupon.error}</p>}
    </form>
  );
}