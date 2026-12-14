import { useEffect } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  Clock3,
  ShieldCheck,
  Wallet,
  PackageOpen,
  PackageX,
  CircleX,
  IndianRupee,
  MessageCircle,
  Mail,
  Video,
} from "lucide-react";
import Announcement from "../components/Announcement";
import Header from "../components/Header";
import Footer from "../components/Footer";
import { checkout } from "../data/checkout";
import "./Landing.css";
import "./ShippingPolicy.css";

const WHATSAPP_NUMBER = "919528633710";
const SUPPORT_EMAIL = "theyoroma@gmail.com";
const BACK_TO = "/";
const LAST_UPDATED = "December 2026";

const waLink = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
  "Hi YOROMA team, I need help with my order.\nOrder ID: [YOUR ORDER ID]\nI have an unboxing video to share."
)}`;

const mailLink = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(
  "Order help - Order ID: [YOUR ORDER ID]"
)}`;

const HIGHLIGHTS = [
  { icon: Clock3, title: "48-Hour Reporting", note: "Damaged or wrong items" },
  { icon: ShieldCheck, title: "Hygiene-Safe Policy", note: "Sealed cosmetic standards" },
  { icon: Wallet, title: "5–7 Days Refund", note: "Back to original mode" },
];

function ShippingPolicy() {
  useEffect(() => {
    window.scrollTo(0, 0);
    document.title = "Refund & Return Policy · YOROMA";
  }, []);

  return (
    <div className="lp-page shp-page">
      <Announcement />
      <Header />

      <div className="shp-main">
        <Link to={BACK_TO} className="shp-back">
          <ArrowLeft size={16} strokeWidth={1.5} />
          Back to Home
        </Link>

        <div className="shp-head">
          <span className="shp-pill">Last Updated: {LAST_UPDATED}</span>
          <h1 className="shp-title">Refund &amp; Return Policy</h1>
          <p className="shp-intro">
            We handcraft every YOROMA product with care, and we want you to feel
            confident with every order. Here is a simple, honest guide to how
            returns, cancellations and refunds work.
          </p>
        </div>

        <ul className="shp-strip">
          {HIGHLIGHTS.map(({ icon: Icon, title, note }) => (
            <li key={title} className="shp-chip">
              <span className="shp-chip-ico">
                <Icon size={18} strokeWidth={1.5} />
              </span>
              <b>{title}</b>
              <small>{note}</small>
            </li>
          ))}
        </ul>

        <div className="shp-card">
          <div className="shp-card-head">
            <span className="shp-ico">
              <PackageOpen size={20} strokeWidth={1.5} />
            </span>
            <h2>Hygiene &amp; non-returnable items</h2>
          </div>
          <p className="shp-text">
            Our products are made for personal use on skin, so hygiene and safety
            come first. For this reason, we are unable to accept returns or
            exchanges in these cases:
          </p>
          <ul className="shp-list">
            <li>Products that have been opened or used</li>
            <li>Products whose seal or packaging has been broken</li>
            <li>Change of mind after the order has been delivered</li>
          </ul>
          <p className="shp-note">
            Thank you for understanding. It keeps every jar safe for the next
            customer too.
          </p>
        </div>

        <div className="shp-card">
          <div className="shp-card-head">
            <span className="shp-ico">
              <PackageX size={20} strokeWidth={1.5} />
            </span>
            <h2>Damaged, leaked or wrong product</h2>
          </div>
          <p className="shp-text">
            If your order arrives damaged, leaked, defective or different from
            what you ordered, you can choose a <strong>free replacement</strong>{" "}
            or a <strong>full refund</strong>.
          </p>
          <ul className="shp-list">
            <li>
              Report it within <strong>48 hours of delivery</strong>
            </li>
            <li>
              Share a <strong>clear unboxing video</strong> and photos of the
              outer package and the product
            </li>
            <li>Keep the product and packaging until we confirm your request</li>
          </ul>
          <p className="shp-tip">
            <Video size={16} strokeWidth={1.5} />
            Start recording before you open the parcel, so the seal and label are
            visible.
          </p>
        </div>

        <div className="shp-card">
          <div className="shp-card-head">
            <span className="shp-ico">
              <CircleX size={20} strokeWidth={1.5} />
            </span>
            <h2>Order cancellations</h2>
          </div>
          <ul className="shp-list">
            <li>
              You can cancel within <strong>6 hours</strong> of placing the order,
              or before dispatch, whichever is earlier
            </li>
            <li>Once the order is dispatched, it cannot be cancelled</li>
          </ul>
        </div>

        <div className="shp-card">
          <div className="shp-card-head">
            <span className="shp-ico">
              <IndianRupee size={20} strokeWidth={1.5} />
            </span>
            <h2>Refund process &amp; partial COD</h2>
          </div>

          <h3 className="shp-sub">Prepaid orders</h3>
          <p className="shp-text">
            Approved refunds are processed within <strong>5–7 business days</strong>{" "}
            to your original payment method (UPI, Card or Net Banking).
          </p>

          <h3 className="shp-sub">Partial COD orders</h3>
          <ul className="shp-list">
            <li>
              If you refuse delivery at the doorstep or cancel after dispatch,
              the advance token amount (₹{checkout.advance}) is non-refundable, as
              it covers two-way shipping and handling costs
            </li>
            <li>
              If the product arrives damaged or wrong, the{" "}
              <strong>full paid amount</strong> is refunded, or a free
              replacement is sent
            </li>
          </ul>
        </div>

        <div className="shp-help">
          <h2>Need help?</h2>
          <p>
            Share your order ID and unboxing video with us. Our team replies as
            soon as possible.
          </p>
          <div className="shp-actions">
            <a
              className="shp-btn shp-btn--solid"
              href={waLink}
              target="_blank"
              rel="noopener noreferrer"
            >
              <MessageCircle size={18} strokeWidth={1.5} />
              Chat on WhatsApp
            </a>
            <a className="shp-btn shp-btn--line" href={mailLink}>
              <Mail size={18} strokeWidth={1.5} />
              {SUPPORT_EMAIL}
            </a>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
}
export default ShippingPolicy;