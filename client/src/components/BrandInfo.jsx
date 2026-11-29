import { useState } from "react";
import { ShieldCheck, Package, Leaf, Phone, Mail } from "lucide-react";
import { FaFacebookF } from "react-icons/fa";

import { FaAmazon } from "react-icons/fa";
import logo from "../assets/logo.PNG";
import { brand } from "../data/brand";
import "./BrandInfo.css";

const trustIcons = {
  shield: ShieldCheck,
  package: Package,
  leaf: Leaf,
};


function MarketMark({ market }) {
  if (market.icon === "flipkart") return <FaFacebookF  size={18} />;
  if (market.icon === "amazon") return <FaAmazon size={18} />;
  if (market.image) {
    return (
      <span
        className="bi-mark-img"
        style={{ "--mask": `url(${market.image})` }}
      />
    );
  }
  return <span className="bi-mark-letter">{market.name.charAt(0)}</span>;
}

function Reveal({ icon: Icon, label, value, href }) {
  const [shown, setShown] = useState(false);
  const canHover = () => window.matchMedia("(hover: hover)").matches;

  const onClick = (e) => {
    if (!shown) {
      e.preventDefault();
      setShown(true);
    }
  };

  return (
    <div
      className="bi-reveal"
      onMouseEnter={() => canHover() && setShown(true)}
      onMouseLeave={() => canHover() && setShown(false)}
    >
      <a
        className={`bi-reveal-btn ${shown ? "bi-reveal-btn--open" : ""}`}
        href={shown ? href : "#"}
        onClick={onClick}
      >
        <Icon size={15} />
        <span>{shown ? value : label}</span>
      </a>
    </div>
  );
}

function BrandInfo() {
  const phoneDigits = brand.phone.replace(/\D/g, "");

  return (
    <section id="contact" className="bi-section">
      <div className="bi-card">
        <ul className="bi-trust">
          {brand.trust.map((t) => {
            const Icon = trustIcons[t.icon];
            return (
              <li key={t.title} className="bi-trust-item">
                <span className="bi-trust-icon">
                  <Icon size={20} strokeWidth={1.6} />
                </span>
                <div className="bi-trust-text">
                  <strong>{t.title}</strong>
                  <span>{t.text}</span>
                </div>
              </li>
            );
          })}
        </ul>

             <div className="bi-grid">
          <div className="bi-col bi-brand">
            <img className="bi-logo" src={logo} alt="YOROMA" />
            <p className="bi-tagline">{brand.tagline}</p>
          </div>

          <div className="bi-col">
            <h3 className="bi-heading">Quick contact</h3>
            <div className="bi-contact">
              {brand.phone && (
                <Reveal
                  icon={Phone}
                  label="View phone number"
                  value={brand.phone}
                  href={`tel:+${phoneDigits}`}
                />
              )}
              {brand.email && (
                <Reveal
                  icon={Mail}
                  label="View email"
                  value={brand.email}
                  href={`mailto:${brand.email}`}
                />
              )}
            </div>
          </div>

          <div className="bi-col">
            <h3 className="bi-heading">{brand.marketsTitle}</h3>
            <div className="bi-markets">
              {brand.marketplaces.map((m) => (
                <span
                  key={m.name}
                  className="bi-market"
                  title={`Available on ${m.name}`}
                  aria-label={`Available on ${m.name}`}
                >
                  <span className="bi-circle">
                    <MarketMark market={m} />
                  </span>
                  <span className="bi-market-name">{m.name}</span>
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
export default BrandInfo;