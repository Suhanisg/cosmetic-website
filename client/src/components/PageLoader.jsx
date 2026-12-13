import "./PageLoader.css";

export default function PageLoader() {
  return (
    <div className="yl" role="status" aria-live="polite">
      <span className="yl-name">YOROMA</span>
      <span className="yl-line" />
    </div>
  );
}