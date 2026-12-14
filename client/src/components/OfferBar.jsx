import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
// import { Tag, X } from "lucide-react";
import { fetchActiveBanner } from "../data/couponApi";
import "./OfferBar.css";
import { Gift, X } from "lucide-react";   
                     

const KEY = "yoroma_offer_hidden";
const HIDE_ON = ["/checkout", "/thank-you", "/admin", "/track-order"];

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
  const [offers, setOffers] = useState([]);
  const [index, setIndex] = useState(0);
  const [hidden, setHidden] = useState(readHidden);
  
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!blocked) fetchActiveBanner().then(setOffers);
  }, [blocked]);

  // 2-3 offers ho to har 5 second mein agla; "Copied!" ke time ruka rahe
  useEffect(() => {
    if (offers.length < 2 || copied) return;
    const t = setTimeout(() => setIndex((i) => i + 1), 5000);
    return () => clearTimeout(t);
  }, [offers, index, copied]);

  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(t);
  }, [copied]);

  const allCodes = offers.map((o) => o.code).join(",");
  if (blocked || !offers.length || hidden === allCodes) return null;

  const active = index % offers.length;
  const offer = offers[active];

  const copy = async () => {
    await copyText(offer.code);
    setCopied(true);
  };

  const dismiss = () => {
    try {
      sessionStorage.setItem(KEY, allCodes);
    } catch (e) {
      console.error(e);
    }
    setHidden(allCodes);
  };

  return (
    <aside className="ofb" aria-label="Current offers">
    <span className="ofb-icon">
  <Gift size={18} />
</span>
      <div className="ofb-text">
        <strong>{offer.title}</strong>
        <span>
          {offer.subtitle || `Apply ${offer.code}`}
          {offer.minOrderAmount > 0 && ` · on ₹${offer.minOrderAmount}+`}
        </span>
        {offers.length > 1 && (
          <div className="ofb-dots">
            {offers.map((o, i) => (
              <button
                key={o.code}
                type="button"
                className={i === active ? "ofb-dot ofb-dot--on" : "ofb-dot"}
                onClick={() => {
                  setCopied(false);
                  setIndex(i);
                }}
                aria-label={`Offer ${i + 1}`}
              />
            ))}
          </div>
        )}
      </div>
      <button type="button" className="ofb-copy" onClick={copy}>
        {copied ? "Copied!" : "Copy code"}
      </button>
      <button type="button" className="ofb-close" onClick={dismiss} aria-label="Hide offers">
        <X size={14} />
      </button>
    </aside>
  );
}