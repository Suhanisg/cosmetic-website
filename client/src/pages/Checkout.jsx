import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ChevronLeft,
  Lock,
  MapPin,
  Minus,
  Plus,
  ShieldCheck,
} from "lucide-react";
import { checkout, indianStates } from "../data/checkout";
import {
  loadCheckout,
  loadAddress,
  saveAddress,
  saveOrder,
} from "../utils/checkout";
import { describeLine } from "../utils/cartLines";
import { useCart } from "../context/CartContext";
import { payForOrder } from "../utils/payment";
import RefundPolicy from "../components/RefundPolicy";
import DeliveryCheck from "../components/DeliveryCheck";
import { linkPhone } from "../utils/wishlistSync";
import "./Checkout.css";
import useCoupon from "../data/useCoupon";
import CouponBox from "../components/CouponBox";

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
    <label className={`co-field ${wide ? "co-field--wide" : ""}`}>
      <span className="co-label">{label}</span>
      {children}
      {error && <span className="co-error">{error}</span>}
    </label>
  );
}

function Checkout() {
  const navigate = useNavigate();
  const { clear } = useCart();
  const addressRef = useRef(null);
  const data = useMemo(() => loadCheckout(), []);
  const savedAddress = useMemo(() => loadAddress(), []);
  const baseLines = useMemo(() => {
    if (!data) return [];
    const list = data.items ? data.items : [data];
    return list.map(describeLine).filter(Boolean);
  }, [data]);

  const [qtys, setQtys] = useState({});
  const [method, setMethod] = useState("online");
  const [address, setAddress] = useState(savedAddress);
  const [editing, setEditing] = useState(!savedAddress);
  const [form, setForm] = useState(savedAddress || emptyForm);
  const [errors, setErrors] = useState({});
  const [placing, setPlacing] = useState(false);
  const [payError, setPayError] = useState("");
  const [delivery, setDelivery] = useState(null);

  const pinNow = !editing && address ? address.pincode : "";
  const delivInfo = delivery && delivery.pincode === pinNow ? delivery : null;
  const codBlocked = delivInfo?.cod === false;
  const noService = delivInfo?.serviceable === false;

  useEffect(() => {
    if (codBlocked && method === "cod") setMethod("online");
  }, [codBlocked, method]);

  // hook early return se pehle hona zaroori hai
  const subtotal = baseLines.reduce((n, l) => n + l.unitPrice * (qtys[l.key] ?? l.qty), 0);
  const coupon = useCoupon(subtotal);

  if (baseLines.length === 0) {
    return (
      <div className="co-page">
        <div className="co-empty">
          <h1 className="co-title">Nothing to check out yet</h1>
          <p>Pick a product and tap Buy now to start.</p>
          <Link to="/" className="yo-btn yo-btn--primary co-empty-btn">
            Browse products
          </Link>
        </div>
      </div>
    );
  }

  const fromCart = data.source === "cart";
  const steps = fromCart ? ["Cart", "Payment", "Done"] : ["Payment", "Done"];
  const payIndex = steps.indexOf("Payment");

  const lines = baseLines.map((l) => ({ ...l, qty: qtys[l.key] ?? l.qty }));
  const itemCount = lines.reduce((n, l) => n + l.qty, 0);
  const itemTotal = lines.reduce((n, l) => n + l.unitMrp * l.qty, 0);
  const discount = itemTotal - subtotal;
  const off = Math.round((discount / itemTotal) * 100);
  const total = subtotal - coupon.discount;
  const advance = Math.min(checkout.advance, total);
  const single = lines.length === 1 ? lines[0] : null;
  const itemLabel = single
    ? `Item total (MRP ₹${single.unitMrp}${single.qty > 1 ? ` × ${single.qty}` : ""})`
    : `Item total (MRP, ${itemCount} items)`;

  const setLineQty = (key, q) =>
    setQtys((s) => ({ ...s, [key]: Math.max(1, Math.min(q, 20)) }));

  const setField = (key) => (e) => {
    const raw = e.target.value;
    const value = key === "phone" || key === "pincode" ? raw.replace(/\D/g, "") : raw;
    setForm((f) => ({ ...f, [key]: value }));
  };

  const saveAddr = () => {
    const er = validate(form);
    setErrors(er);
    if (Object.keys(er).length) return;
    saveAddress(form);
    setAddress(form);
    setEditing(false);
  };

  const placeOrder = async () => {
    if (placing) return;
    if (noService) {
      setPayError("Sorry, we do not deliver to this pincode yet. Please change your address.");
      return;
    }
    let addr = address;

    if (editing) {
      const er = validate(form);
      setErrors(er);
      if (Object.keys(er).length) {
        if (addressRef.current) {
          addressRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
        }
        return;
      }
      saveAddress(form);
      setAddress(form);
      setEditing(false);
      addr = form;
    }

    setPlacing(true);
    setPayError("");

    // number mila: is browser ki purani wishlist us number se jud jaye
    linkPhone(addr.phone).catch(() => {});

    try {
      const order = await payForOrder({
        method,
        address: addr,
        couponCode: coupon.discount > 0 ? coupon.code : undefined,
        items: lines.map((l) => ({
          productId: l.product.id,
          sizeIndex: l.sizeIndex,
          shadeId: l.shadeId,
          qty: l.qty,
        })),
      });

      // payment ho gaya: jo products order hue unpe "ordered" lag jaye
      linkPhone(addr.phone, lines.map((l) => String(l.product.id))).catch(() => {});

      saveOrder(order);
      coupon.remove();
      if (fromCart) clear();
      navigate("/thank-you", { state: { order } });
    } catch (e) {
      setPayError(e.message);
      setPlacing(false);
    }
  };

  const payLabel = placing
    ? "Placing your order..."
    : method === "online"
    ? `Pay ₹${total} securely`
    : `Pay ₹${advance} & place order`;

  const payButton = (
    <button
      className="yo-btn yo-btn--primary co-pay-btn"
      onClick={placeOrder}
      disabled={placing || coupon.pending}
    >
      <Lock size={17} />
      {payLabel}
    </button>
  );

  const secured = (
    <>
      {payError && <p className="co-pay-error">{payError}</p>}
      <p className="co-secured">
        <ShieldCheck size={14} />
        Secured by Razorpay
      </p>
    </>
  );

  return (
    <div className="co-page">
      <header className="co-top">
        <div className="co-top-inner">
          <button
            className="co-back"
            onClick={() => navigate(-1)}
            aria-label="Go back"
          >
            <ChevronLeft size={22} />
          </button>
          <h1 className="co-title">Checkout</h1>
          <span className="co-secure">
            <Lock size={13} />
            Secure
          </span>
        </div>
        <ol
          className="co-steps"
          style={{ gridTemplateColumns: `repeat(${steps.length}, 1fr)` }}
        >
          {steps.map((label, i) => (
            <li
              key={label}
              className={`co-step ${
                i < payIndex ? "co-step--done" : i === payIndex ? "co-step--on" : ""
              }`}
            >
              <i />
              {label}
            </li>
          ))}
        </ol>
      </header>

      <div className="co-body">
        <div className="co-main">
          <section className="co-card co-items">
            {lines.map((l) => (
              <div key={l.key} className="co-product">
                <span className="co-thumb">
                  <img
                    src={l.pic.src}
                    alt={l.name}
                    style={{ filter: l.pic.filter }}
                  />
                </span>
                <div className="co-product-info">
                  <strong>{l.name}</strong>
                  <span>{l.variant}</span>
                  <div className="co-qty">
                    <button
                      onClick={() => setLineQty(l.key, l.qty - 1)}
                      aria-label="Decrease quantity"
                    >
                      <Minus size={14} />
                    </button>
                    <span>{l.qty}</span>
                    <button
                      onClick={() => setLineQty(l.key, l.qty + 1)}
                      aria-label="Increase quantity"
                    >
                      <Plus size={14} />
                    </button>
                  </div>
                </div>
                <span className="co-product-price">₹{l.unitPrice * l.qty}</span>
              </div>
            ))}
          </section>

          <section className="co-card">
            <h2 className="co-card-title">Have a promo code?</h2>
            <CouponBox coupon={coupon} />
          </section>

          <section className="co-card co-address" ref={addressRef}>
            {!editing && address ? (
              <div className="co-address-row">
                <span className="co-pin">
                  <MapPin size={18} />
                </span>
                <div className="co-address-text">
                  <strong>Deliver to {address.name}</strong>
                  <span>
                    {address.line1}
                    {address.line2 ? `, ${address.line2}` : ""}, {address.city},{" "}
                    {address.state} – {address.pincode}
                  </span>
                  <span>+91 {address.phone}</span>
                </div>
                <button
                  className="co-link"
                  onClick={() => {
                    setForm(address);
                    setErrors({});
                    setEditing(true);
                  }}
                >
                  Change
                </button>
              </div>
            ) : (
              <div className="co-form">
                <h2 className="co-card-title">
                  {address ? "Change delivery address" : "Add delivery address"}
                </h2>
                <div className="co-grid">
                  <Field label="Full name" error={errors.name} wide>
                    <input
                      type="text"
                      value={form.name}
                      onChange={setField("name")}
                      placeholder="Your name"
                      autoComplete="name"
                    />
                  </Field>
                  <Field label="Mobile number" error={errors.phone}>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={10}
                      value={form.phone}
                      onChange={setField("phone")}
                      placeholder="10 digit number"
                      autoComplete="tel-national"
                    />
                  </Field>
                  <Field label="Pincode" error={errors.pincode}>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={form.pincode}
                      onChange={setField("pincode")}
                      placeholder="6 digit pincode"
                      autoComplete="postal-code"
                    />
                  </Field>
                  <Field label="House no., building, street" error={errors.line1} wide>
                    <input
                      type="text"
                      value={form.line1}
                      onChange={setField("line1")}
                      placeholder="House no., street"
                      autoComplete="address-line1"
                    />
                  </Field>
                  <Field label="Area, landmark (optional)" wide>
                    <input
                      type="text"
                      value={form.line2}
                      onChange={setField("line2")}
                      placeholder="Area, landmark"
                      autoComplete="address-line2"
                    />
                  </Field>
                  <Field label="City" error={errors.city}>
                    <input
                      type="text"
                      value={form.city}
                      onChange={setField("city")}
                      placeholder="City"
                      autoComplete="address-level2"
                    />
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
                <div className="co-form-actions">
                  <button className="co-save" onClick={saveAddr}>
                    Save address
                  </button>
                  {address && (
                    <button
                      className="co-cancel"
                      onClick={() => {
                        setEditing(false);
                        setErrors({});
                      }}
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </div>
            )}
          </section>

          {address && !editing && (
            <DeliveryCheck
              pincode={address.pincode}
              editable={false}
              onResult={setDelivery}
            />
          )}

          <RefundPolicy method={method} total={total} />

          <section className="co-methods">
            <h2 className="co-h2">How would you like to pay?</h2>

            <label className={`co-pay ${method === "online" ? "co-pay--on" : ""}`}>
              <input
                className="co-sr"
                type="radio"
                name="pay"
                checked={method === "online"}
                onChange={() => setMethod("online")}
              />
              <span className="co-radio" />
              <div className="co-pay-text">
                <div className="co-pay-head">
                  <strong>Pay online</strong>
                  <em className="co-badge">Fastest</em>
                </div>
                <span>UPI, cards, netbanking and wallets</span>
                <div className="co-chips">
                  <i>UPI</i>
                  <i>Card</i>
                  <i>Netbanking</i>
                  <i>Wallet</i>
                </div>
              </div>
            </label>

            <label
              className={`co-pay ${method === "cod" ? "co-pay--on" : ""} ${
                codBlocked ? "co-pay--off" : ""
              }`}
            >
              <input
                className="co-sr"
                type="radio"
                name="pay"
                disabled={codBlocked}
                checked={method === "cod"}
                onChange={() => setMethod("cod")}
              />
              <span className="co-radio" />
              <div className="co-pay-text">
                <strong>Cash on delivery</strong>
                <span>Pay in cash when your order arrives</span>
                {codBlocked ? (
                  <span className="co-pay-split">
                    Not available for your pincode. Please pay online.
                  </span>
                ) : (
                  <span className="co-pay-split">
                    ₹{advance} paid online now · ₹{total - advance} in cash on delivery
                  </span>
                )}
              </div>
            </label>
          </section>
        </div>

        <aside className="co-side">
          <section className="co-card co-price">
            <h2 className="co-card-title">Price details</h2>
            <div className="co-row">
              <span>{itemLabel}</span>
              <span>₹{itemTotal}</span>
            </div>
            <div className="co-row">
              <span>Discount ({off}% off)</span>
              <span className="co-minus">− ₹{discount}</span>
            </div>
            <div className="co-row">
              <span>Shipping</span>
              <span>Free</span>
            </div>
            {coupon.discount > 0 && (
              <div className="co-row">
                <span>Coupon ({coupon.code})</span>
                <span className="co-minus">- ₹{coupon.discount}</span>
              </div>
            )}
            <div className="co-row co-row--total">
              <span>Total payable</span>
              <span>₹{total}</span>
            </div>
            {method === "cod" && (
              <div className="co-split">
                <div className="co-row">
                  <span>Pay now (online)</span>
                  <span>₹{advance}</span>
                </div>
                <div className="co-row">
                  <span>Pay on delivery (cash)</span>
                  <span>₹{total - advance}</span>
                </div>
              </div>
            )}
          </section>

          <div className="co-side-pay">
            {payButton}
            {secured}
          </div>
        </aside>
      </div>

      <div className="co-bar">
        {payButton}
        {secured}
      </div>
    </div>
  );
}
export default Checkout;