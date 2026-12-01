import { useMemo, useState } from "react";
import { Search, MessageCircleQuestion } from "lucide-react";
import Announcement from "../components/Announcement";
import Header from "../components/Header";
import Breadcrumb from "../components/Breadcrumb";
import FaqList from "../components/FaqList";
import AskChat from "../components/AskChat";
import { faqs } from "../data/faqs";
import "./Landing.css";
import "../components/Faq.css";
import "./FaqPage.css";

function FaqPage() {
  const [group, setGroup] = useState("all");
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();

  const items = useMemo(
    () =>
      faqs.items.filter(
        (f) =>
          (group === "all" || f.group === group) &&
          (!q || `${f.q} ${f.a}`.toLowerCase().includes(q))
      ),
    [group, q]
  );

  const chips = [{ id: "all", label: "All" }, ...faqs.groups];

  return (
    <div className="lp-page">
      <Announcement />
      <Header />
      <Breadcrumb items={[{ label: "Home", to: "/" }, { label: "FAQ" }]} />

      <section className="fpg-hero">
        <p className="faq-eyebrow">HELP CENTRE</p>
        <h1 className="fpg-title">How can we help?</h1>
        <div className="fpg-search">
          <Search size={18} />
          <input
            type="text"
            placeholder="Search your question..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </section>

      <section className="fpg-body">
        <div className="fpg-chips">
          {chips.map((c) => (
            <button
              key={c.id}
              className={`fpg-chip ${group === c.id ? "fpg-chip--on" : ""}`}
              onClick={() => setGroup(c.id)}
            >
              {c.label}
            </button>
          ))}
        </div>

        {items.length > 0 ? (
          <FaqList key={`${group}-${q}`} items={items} defaultOpen={!q} />
        ) : (
          <div className="fpg-empty">
            <MessageCircleQuestion size={32} />
            <p>No answer found for this. Ask us below and we will help.</p>
          </div>
        )}
        <p className="faq-foot">{faqs.footnote}</p>
      </section>

      {/* <section id="ask" className="fpg-ask">
        <div className="fpg-ask-inner">
          <div className="fpg-ask-copy">
            <p className="faq-eyebrow">STILL HAVE A DOUBT?</p>
            <h2 className="fpg-ask-title">
              Write to us,
              <em>we will reply.</em>
            </h2>
            <p className="fpg-ask-text">
              Ask anything about our products, your order or delivery. Our team
              reads every message and replies personally on WhatsApp.
            </p>
          </div>
          <AskChat />
        </div>
      </section> */}
    </div>
  );
}
export default FaqPage;