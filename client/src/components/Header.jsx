import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Heart, ShoppingBag, Search } from "lucide-react";
import logo from "../assets/logo.PNG";
import { site } from "../data/site";
import { useCart } from "../context/CartContext";
import { useWishlist } from "../context/WishlistContext";

function Header() {
    const { count: cartCount } = useCart();
      const { count: wishCount } = useWishlist();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [active, setActive] = useState("");
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 110);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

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
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    navigate("/", { state: { scrollTo: id } });
  };

  return (
    <header className="hdr-wrap">
      <div className="hdr-main">
        <Link to="/" className="hdr-logo" aria-label="YOROMA home">
          <img src={logo} alt="YOROMA" />
        </Link>

        <div className="hdr-search">
          <Search size={18} />
          <input type="text" placeholder={site.searchPlaceholder} />
        </div>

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

      <nav className={`hdr-nav ${scrolled ? "hdr-nav--stuck" : ""}`}>
        {site.navLinks.map((l) => (
          <a
            key={l.label}
            href={`/#${l.target}`}
            className={`hdr-nav-link ${
              active === l.target ? "hdr-nav-link--active" : ""
            }`}
            onClick={(e) => goTo(e, l.target)}
          >
            {l.label}
          </a>
        ))}
      </nav>
    </header>
  );
}
export default Header;