import { AlertTriangle } from "lucide-react";
import { checkout } from "../data/checkout";
import "./RefundPolicy.css";

function RefundPolicy({ method, total }) {
  const advance = Math.min(checkout.advance, total);
  const rules = [
    {
      id: "online",
      title: "Paid online",
      text: `If you return your order, ₹${advance} will be deducted. Your refund will be ₹${total - advance} out of ₹${total}.`,
    },
    {
      id: "cod",
      title: "Cash on Delivery",
      text: `If you cancel or return your order, your ₹${advance} advance will NOT be refunded.`,
    },
  ];

  return (
    <section className="rfp-box">
      <h2 className="rfp-title">
        <AlertTriangle size={20} />
        Important: ₹{advance} is non-refundable
      </h2>
      <div className="rfp-list">
        {rules.map((r) => (
          <div key={r.id} className={`rfp-rule ${method === r.id ? "rfp-rule--on" : ""}`}>
            <div className="rfp-head">
              <strong>{r.title}</strong>
              {method === r.id && <em className="rfp-badge">Your choice</em>}
            </div>
            <p>{r.text}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

export default RefundPolicy;