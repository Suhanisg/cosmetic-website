import { useState } from "react";
import { Plus, Minus } from "lucide-react";

function FaqList({ items, defaultOpen = true }) {
  const [openId, setOpenId] = useState(
    defaultOpen && items[0] ? items[0].id : null
  );

  return (
    <ul className="faq-list">
      {items.map((f) => {
        const open = openId === f.id;
        return (
          <li
            key={f.id}
            className={`faq-item ${open ? "faq-item--open" : ""}`}
          >
            <button
              className="faq-q"
              aria-expanded={open}
              onClick={() => setOpenId(open ? null : f.id)}
            >
              <span>{f.q}</span>
              {open ? <Minus size={20} /> : <Plus size={20} />}
            </button>
            <div className="faq-a-wrap">
              <div className="faq-a">
                <p>{f.a}</p>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
export default FaqList;