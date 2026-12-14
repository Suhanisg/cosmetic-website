import { useEffect, useState } from "react";
import { Check, ChevronDown, Lock, Tag, X } from "lucide-react";
import { fetchAvailable } from "../data/couponApi";
import "./CouponBox.css";

const headline = (o) =>
  o.discountType === "PERCENTAGE" ? `${o.discountValue}%` : `₹${o.discountValue}`;

function Ticket({ o, coupon }) {
  const applied = coupon.code === o.code;
  const progress = Math.min(92, Math.round((coupon.subtotal / o.minOrderAmount) * 100));

  return (
    <li className={`cpn-ticket ${o.valid ? "" : "cpn-ticket--locked"} ${applied && o.valid ? "cpn-ticket--on" : ""}`}>
      <div className="cpn-stub">
        <strong>{headline(o)}</strong>
        <span>OFF</span>
      </div>

      <div className="cpn-info">
        <strong className="cpn-code">{o.code}</strong>
        {o.valid ? (
          <span className="cpn-save">
            {applied ? "Applied! " : ""}You save ₹{o.discountAmount}
          </span>
        ) : (
          <>
            <span className="cpn-need">Add ₹{o.need} more to unlock</span>
            <span className="cpn-meter">
              <i style={{ width: `${progress}%` }} />
            </span>
          </>
        )}
        <small>
          {o.minOrderAmount > 0 ? `On orders of ₹${o.minOrderAmount}+` : "On all orders"}
          {o.discountType === "PERCENTAGE" && o.maxDiscountAmount ? ` · up to ₹${o.maxDiscountAmount}` : ""}
        </small>
      </div>

      {applied ? (
        <button type="button" className="cpn-action cpn-action--remove" onClick={coupon.remove}>
          {o.valid && <Check size={14} />}
          Remove
        </button>
      ) : o.valid ? (
        <button type="button" className="cpn-action" disabled={coupon.busy} onClick={() => coupon.apply(o.code)}>
          Apply
        </button>
      ) : (
        <Lock className="cpn-lock" size={18} aria-label="Locked" />
      )}
    </li>
  );
}

export default function CouponBox({ coupon }) {
  const [input, setInput] = useState("");
  const [offers, setOffers] = useState([]);
  const [open, setOpen] = useState(true);
  const { subtotal } = coupon;

  useEffect(() => {
    if (!subtotal) return;
    let live = true;
    fetchAvailable(subtotal).then((list) => live && setOffers(list));
    return () => {
      live = false;
    };
  }, [subtotal]);

  const submit = async (e) => {
    e.preventDefault();
    if (await coupon.apply(input)) setInput("");
  };

  const unlocked = offers.filter((o) => o.valid).length;
  const listed = offers.some((o) => o.code === coupon.code);

  return (
    <div className="cpn">
      {coupon.code && !listed ? (
        <div className="cpn-applied">
          <Tag size={18} />
          <div className="cpn-applied-text">
            <strong>{coupon.code}</strong>
            <span>{coupon.pending ? "Checking…" : coupon.message}</span>
          </div>
          <button type="button" onClick={coupon.remove} aria-label="Remove coupon">
            <X size={16} />
          </button>
        </div>
      ) : (
        !coupon.code && (
          <form className="cpn-row" onSubmit={submit}>
            <input
              type="text"
              value={input}
              maxLength={20}
              placeholder="Enter promo code"
              aria-label="Promo code"
              autoCapitalize="characters"
              onChange={(e) => setInput(e.target.value.toUpperCase())}
            />
            <button type="submit" disabled={!input.trim() || coupon.busy}>
              {coupon.busy ? "…" : "Apply"}
            </button>
          </form>
        )
      )}
      {coupon.error && <p className="cpn-error">{coupon.error}</p>}

      {offers.length > 0 && (
        <>
          <button type="button" className="cpn-toggle" aria-expanded={open} onClick={() => setOpen((x) => !x)}>
            <Tag size={16} />
            <span>Available offers</span>
            <em>{unlocked} of {offers.length} unlocked</em>
            <ChevronDown size={18} className={open ? "cpn-chev cpn-chev--up" : "cpn-chev"} />
          </button>
          {open && (
            <ul className="cpn-list">
              {offers.map((o) => (
                <Ticket key={o.code} o={o} coupon={coupon} />
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}