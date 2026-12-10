import { useEffect, useRef, useState } from "react";
import { X, ArrowUpRight } from "lucide-react";
import { brand } from "../data/brand";
import "./WhatsAppButton.css";

function ConciergeIcon() {
  return (
    <svg
      className="wab-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M5 7.5A3.5 3.5 0 0 1 8.5 4h5A3.5 3.5 0 0 1 17 7.5v4a3.5 3.5 0 0 1-3.5 3.5H11l-3.2 2.8a.6.6 0 0 1-1-.45V15A3.5 3.5 0 0 1 5 11.5z" />
      <circle cx="9.2" cy="9.6" r="0.9" fill="currentColor" stroke="none" />
      <circle cx="12.8" cy="9.6" r="0.9" fill="currentColor" stroke="none" />
      <path d="M9.4 12.2c.9.8 2.3.8 3.2 0" />
      <path
        className="wab-spark"
        d="M19.3 1.6l.75 1.95 1.95.75-1.95.75-.75 1.95-.75-1.95-1.95-.75 1.95-.75z"
        stroke="none"
      />
    </svg>
  );
}

function WhatsAppButton({
  productName,
  phone = brand.whatsapp || brand.phone,
  lift = "none",
  label = "Ask Beauty AI",
}) {
  const [open, setOpen] = useState(false);
  const [peek, setPeek] = useState(false);
  const rootRef = useRef(null);
  const digits = String(phone).replace(/\D/g, "").slice(-10);

  const link = (message) =>
    `https://wa.me/91${digits}?text=${encodeURIComponent(message)}`;

  const topics = [
    {
      label: "Shade Consultation",
      message: productName
        ? `Hi! I need help choosing the right shade of ${productName}.`
        : "Hi! I'd like help finding the right shade.",
    },
    {
      label: "Order & Delivery",
      message: "Hi! I have a question about my order and delivery.",
    },
    {
      label: "Product Details",
      message: productName
        ? `Hi! I'd like to know more about ${productName}.`
        : "Hi! I'd like to know more about your products.",
    },
  ];

  const defaultMessage = productName
    ? `Hi! I need help choosing or knowing more about ${productName}.`
    : "Hi! I'd like some help with your cosmetic products.";

  // page khulne ke thodi der baad label ek baar bahar aata hai, phir andar chala jata hai
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const on = setTimeout(() => setPeek(true), 1800);
    const off = setTimeout(() => setPeek(false), 6500);
    return () => {
      clearTimeout(on);
      clearTimeout(off);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const onDown = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("touchstart", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("touchstart", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className={`wab-root wab-root--${lift}`} ref={rootRef}>
      <div
        className={`wab-card ${open ? "wab-card--open" : ""}`}
        role="dialog"
        aria-label="Beauty concierge"
        aria-hidden={!open}
      >
        <div className="wab-head">
          <span className="wab-avatar">
            <ConciergeIcon />
          </span>
          <div className="wab-head-text">
            <strong>Beauty Concierge</strong>
            <span>
              <i />
              Replies on WhatsApp by our team
            </span>
          </div>
          <button
            className="wab-close"
            onClick={() => setOpen(false)}
            aria-label="Close"
            tabIndex={open ? 0 : -1}
          >
            <X size={18} />
          </button>
        </div>

        <div className="wab-body">
          <p className="wab-bubble">
            Hi! Need help finding your shade or checking an order?
          </p>

          <div className="wab-chips">
            {topics.map((t) => (
              <a
                key={t.label}
                className="wab-chip-link"
                href={link(t.message)}
                target="_blank"
                rel="noopener noreferrer"
                tabIndex={open ? 0 : -1}
                onClick={() => setOpen(false)}
              >
                {t.label}
              </a>
            ))}
          </div>

          <a
            className="wab-cta"
            href={link(defaultMessage)}
            target="_blank"
            rel="noopener noreferrer"
            tabIndex={open ? 0 : -1}
            onClick={() => setOpen(false)}
          >
            Continue on WhatsApp
            <ArrowUpRight size={16} />
          </a>
        </div>
      </div>

      {/* side me chipka hua button: bahar cream pill, andar maroon pill */}
      <button
        className={`wab ${open ? "wab--open" : ""} ${
          peek && !open ? "wab--peek" : ""
        }`}
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label={open ? "Close chat help" : "Open chat help"}
      >
        <span className="wab-inner">
          <span className="wab-chip">
            <ConciergeIcon />
          </span>
          <span className="wab-text">{label}</span>
        </span>
      </button>
    </div>
  );
}
export default WhatsAppButton;