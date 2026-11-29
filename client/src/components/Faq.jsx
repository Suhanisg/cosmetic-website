import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { faqs, faqsForProduct } from "../data/faqs";
import FaqList from "./FaqList";
import "./Faq.css";

function Faq({ product }) {
  const preview = faqsForProduct(product).slice(0, 4);

  return (
    <section id="faq" className="faq-section">
      <div className="faq-inner">
        <div className="faq-head">
          <p className="faq-eyebrow">{faqs.eyebrow}</p>
          <h2 className="faq-title">{faqs.title}</h2>
          <p className="faq-intro">{faqs.intro}</p>
        </div>

        <div className="faq-list-wrap">
          <FaqList key={product.id} items={preview} />
          <p className="faq-foot">{faqs.footnote}</p>
        </div>

        <Link to="/faq" className="faq-more">
          More questions
          <ArrowRight size={16} />
        </Link>
      </div>
    </section>
  );
}
export default Faq;