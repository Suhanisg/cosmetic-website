import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { Tag, X } from "lucide-react";
import { fetchActiveBanner } from "../data/couponApi";
import "./OfferBar.css";

const KEY = "yoroma_offer_hidden";
const HIDE_ON = ["/checkout", "/thank-you", "/admin"];

const readHidden = () => {
  try {
    return sessionStorage.getItem(KEY) || "";
  } catch {
    return "";
  }
};

const copyText = async (text) => {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    // http (phone par local testing) ke liye fallback
    const ta = document.createElement("textarea");
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    document.body.removeChild(ta);
  }
};

export default function OfferBar() {
  const { pathname } = useLocation();
  const blocked = HIDE_ON.some((p) => pathname.startsWith(p));
  const [offer, setOffer] = useState(null);
  const [hidden, setHidden] = useState(readHidden);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!blocked) fetchActiveBanner().then(setOffer);
  }, [blocked]);

  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(t);
  }, [copied]);

  if (blocked || !offer?.code || hidden === offer.code) return null;

  const copy = async () => {
    await copyText(offer.code);
    setCopied(true);
  };

  const dismiss = () => {
    try {
      sessionStorage.setItem(KEY, offer.code);
    } catch (e) {
      console.error(e);
    }
    setHidden(offer.code);
  };

  return (
    <aside className="ofb" aria-label="Current offer">
      <span className="ofb-icon">
        <Tag size={18} />
      </span>
      <div className="ofb-text">
        <strong>{offer.title}</strong>
        <span>
          {offer.subtitle || `Apply ${offer.code}`}
          {offer.minOrderAmount > 0 && ` · on ₹${offer.minOrderAmount}+`}
        </span>
      </div>
      <button type="button" className="ofb-copy" onClick={copy}>
        {copied ? "Copied!" : "Copy code"}
      </button>
      <button type="button" className="ofb-close" onClick={dismiss} aria-label="Hide offer">
        <X size={14} />
      </button>
    </aside>
  );
}