import { useEffect, useMemo, useState } from "react";
import { Search, MessageCircleQuestion } from "lucide-react";
import Announcement from "../components/Announcement";
import Header from "../components/Header";
import Breadcrumb from "../components/Breadcrumb";
import FaqList from "../components/FaqList";
import AskQuestion from "../components/AskQuestion";
import { faqs } from "../data/faqs";
import { fetchApprovedFaqs } from "../api/faqApi";
import "./Landing.css";
import "../components/Faq.css";
import "./FaqPage.css";

function FaqPage() {
  const [group, setGroup] = useState("all");
  const [query, setQuery] = useState("");
  const [community, setCommunity] = useState([]);
  const q = query.trim().toLowerCase();

  useEffect(() => {
    let alive = true;
    fetchApprovedFaqs()
      .then((rows) => {
        if (!alive) return;
        setCommunity(
          rows.map((r) => ({
            id: `c-${r.id}`,
            q: r.question,
            a: r.answer,
            group: "community",
          }))
        );
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  const all = useMemo(() => [...faqs.items, ...community], [community]);

  const items = useMemo(
    () =>
      all.filter(
        (f) =>
          (group === "all" || f.group === group) &&
          (!q || `${f.q} ${f.a}`.toLowerCase().includes(q))
      ),
    [all, group, q]
  );

  const chips = [
    { id: "all", label: "All" },
    ...faqs.groups,
    ...(community.length ? [{ id: "community", label: "Customer questions" }] : []),
  ];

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

      <AskQuestion />
    </div>
  );
}
export default FaqPage;