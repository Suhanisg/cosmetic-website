import { Link } from "react-router-dom";
import { footer } from "../data/footer";
import "./Footer.css";

function Footer() {
  return (
    <footer id="footer" className="ftr-wrap">
      <span>
        © {new Date().getFullYear()} {footer.brand}
      </span>
      {footer.links.map((l) => (
        <span key={l.label} className="ftr-item">
          <i className="ftr-dot">·</i>
          {l.to ? (
            <Link to={l.to} className="ftr-link">
              {l.label}
            </Link>
          ) : (
            <span className="ftr-text">{l.label}</span>
          )}
        </span>
      ))}
    </footer>
  );
}
export default Footer;