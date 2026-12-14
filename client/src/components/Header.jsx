import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Heart,
  ShoppingBag,
  Menu,
  X,
  LayoutGrid,
  PackageSearch,
  CirclePlay,
  HeartHandshake,
  PackageQuestionMark,
  BookUser,
  Truck,
} from "lucide-react";
import logo from "../assets/logo.PNG";
import { site } from "../data/site";
import { useCart } from "../context/CartContext";
import { useWishlist } from "../context/WishlistContext";

const NAV_ICONS = {
  product: LayoutGrid,
  similar: PackageSearch,
  reels: CirclePlay,
  reviews: HeartHandshake,
  faq: PackageQuestionMark,
  contact: BookUser,
};

const NAV_ICONS_BY_LABEL = {
  overview: LayoutGrid,
  "explore more": PackageSearch,
  "see in action": CirclePlay,
  "happy buyers": HeartHandshake,
  "help desk": PackageQuestionMark,
  "reach us": BookUser,
};

function Header() {
  const { count: cartCount } = useCart();
  const { count: wishCount } = useWishlist();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [active, setActive] = useState("");
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const headerRef = useRef(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 110);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    const onDown = (e) => {
      if (headerRef.current && !headerRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    const onKey = (e) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    const mq = window.matchMedia("(min-width: 768px)");
    const onMq = (e) => e.matches && setMenuOpen(false);

    document.addEventListener("mousedown", onDown);
    document.addEventListener("touchstart", onDown);
    document.addEventListener("keydown", onKey);
    mq.addEventListener("change", onMq);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("touchstart", onDown);
      document.removeEventListener("keydown", onKey);
      mq.removeEventListener("change", onMq);
    };
  }, [menuOpen]);

  useEffect(() => {
    const ids = site.navLinks.map((l) => l.target);
    const els = ids.map((id) => document.getElementById(id)).filter(Boolean);

    if (!els.length) {
      setActive("");
      return;
    }

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) setActive(e.target.id);
        });
      },
      { rootMargin: "-30% 0px -60% 0px" }
    );
    els.forEach((el) => io.observe(el));

    const onScroll = () => {
      const atBottom =
        window.innerHeight + window.scrollY >= document.body.scrollHeight - 4;
      if (atBottom) setActive(els[els.length - 1].id);
    };
    window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      io.disconnect();
      window.removeEventListener("scroll", onScroll);
    };
  }, [pathname]);

  const goTo = (e, id) => {
    e.preventDefault();
    setMenuOpen(false);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    navigate("/", { state: { scrollTo: id } });
  };

  return (
    <header className="hdr-wrap">
      <div
        ref={headerRef}
        className={`hdr-main ${scrolled ? "hdr-main--stuck" : ""}`}
      >
        <button
          className="hdr-burger"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-expanded={menuOpen}
          aria-controls="site-nav"
          onClick={() => setMenuOpen((o) => !o)}
        >
          {menuOpen ? (
            <X size={24} strokeWidth={1.6} />
          ) : (
            <Menu size={24} strokeWidth={1.6} />
          )}
        </button>

        <Link to="/" className="hdr-logo" aria-label="YOROMA home">
          <img src={logo} alt="YOROMA" />
        </Link>

        <nav
          id="site-nav"
          className={`hdr-nav ${menuOpen ? "hdr-nav--open" : ""}`}
          aria-label="Main"
        >
          {site.navLinks.map((l) => {
            const Icon =
              NAV_ICONS[l.target] ||
              NAV_ICONS_BY_LABEL[String(l.label).toLowerCase()] ||
              null;
            return (
            <a
              key={l.label}
              href={`/#${l.target}`}
              className={`hdr-nav-link ${
                active === l.target ? "hdr-nav-link--active" : ""
              }`}
              onClick={(e) => goTo(e, l.target)}
            >
              {Icon && (
                <span className="hdr-nav-ico" aria-hidden="true">
                  <Icon size={17} strokeWidth={1.6} />
                </span>
              )}
              <span className="hdr-nav-text">{l.label}</span>
            </a>
            );
          })}
          <Link
            to="/track-order"
            className={`hdr-nav-link ${pathname === "/track-order" ? "hdr-nav-link--active" : ""}`}
            onClick={() => setMenuOpen(false)}
          >
            <span className="hdr-nav-ico" aria-hidden="true">
              <Truck size={17} strokeWidth={1.6} />
            </span>
            <span className="hdr-nav-text">Track Order</span>
          </Link>
        </nav>

        <div className="hdr-actions">
          <button
            className="hdr-icon-btn hdr-cart"
            aria-label="Wishlist"
            onClick={() => navigate("/wishlist")}
          >
            <Heart size={22} />
            {wishCount > 0 && <span className="hdr-badge">{wishCount}</span>}
          </button>
          <button
            className="hdr-icon-btn hdr-cart"
            aria-label="Cart"
            onClick={() => navigate("/cart")}
          >
            <ShoppingBag size={22} />
            {cartCount > 0 && <span className="hdr-badge">{cartCount}</span>}
          </button>
        </div>
      </div>
    </header>
  );
}
export default Header;