import { Hammer } from "lucide-react";

export default function ComingSoon({ title, text, step }) {
  return (
    <div className="adm-page">
      <div className="adm-card adm-soon">
        <span className="adm-soon-icon">
          <Hammer size={28} />
        </span>
        <h2>{title}</h2>
        <p>{text}</p>
        <span className="adm-pill">Coming in step {step}</span>
      </div>
    </div>
  );
}