import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  Package,
  Tag,
  ClipboardList,
  Heart,
  ShoppingBag,
  Star,
  Film,
  HelpCircle,
  LogOut,
  Menu,
  X,
  ExternalLink,
} from "lucide-react";
import { useAdminAuth } from "./AuthContext";
import logo from "../assets/logo.PNG";

// Naya section jodna ho to yahan ek line + AdminApp.jsx me ek entry
const NAV = [
  {
    group: "Overview",
    items: [{ to: "dashboard", label: "Dashboard", icon: LayoutDashboard }],
  },
  {
    group: "Catalogue",
    items: [
      { to: "products", label: "Products", icon: Package },
      { to: "offers", label: "Offers & Coupons", icon: Tag },
    ],
  },
  {
    group: "Sales",
    items: [
      { to: "orders", label: "Orders", icon: ClipboardList },
      { to: "wishlist", label: "Wishlist insights", icon: Heart },
      { to: "carts", label: "Carts", icon: ShoppingBag },
    ],
  },
  {
    group: "Content",
    items: [
      { to: "reviews", label: "Reviews", icon: Star },
      { to: "reels", label: "Reels", icon: Film },
      { to: "faq", label: "FAQ", icon: HelpCircle },
    ],
  },
];

const TITLES = {
  dashboard: "Dashboard",
  products: "Products",
offers: "Offers & Coupons",  
  orders: "Orders",
  wishlist: "Wishlist insights",
  carts: "Carts",
  reviews: "Reviews",
  reels: "Reels",
  faq: "FAQ",
};

const linkClass = ({ isActive }) =>
  `adm-link ${isActive ? "adm-link--active" : ""}`;

export default function AdminLayout() {
  const { admin, logout } = useAdminAuth();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);

  const section = pathname.split("/")[2] || "dashboard";
  const title = TITLES[section] || "Admin";
  const initial = (admin?.name || "A").trim().charAt(0).toUpperCase();

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    document.title = `${title} · YOROMA Admin`;
  }, [title]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div className="adm-shell">
      <aside
        className={`adm-sidebar ${open ? "adm-sidebar--open" : ""}`}
        aria-label="Admin navigation"
      >
        <div className="adm-brand">
          <div>
            <img className="adm-brand-logo" src={logo} alt="YOROMA" />
            <span className="adm-brand-sub">Admin Panel</span>
          </div>
          <button
            className="adm-close"
            onClick={() => setOpen(false)}
            aria-label="Close menu"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="adm-nav">
          {NAV.map((g) => (
            <div key={g.group} className="adm-nav-group">
              <p className="adm-nav-label">{g.group}</p>
              {g.items.map(({ to, label, icon: Icon }) => (
                <NavLink key={to} to={`/admin/${to}`} className={linkClass}>
                  <Icon size={18} />
                  <span>{label}</span>
                </NavLink>
              ))}
            </div>
          ))}
        </nav>

        <div className="adm-side-foot">
          <button className="adm-link adm-link--btn" onClick={logout}>
            <LogOut size={18} />
            <span>Log out</span>
          </button>
        </div>
      </aside>

      {open && <div className="adm-overlay" onClick={() => setOpen(false)} />}

      <div className="adm-main">
        <header className="adm-topbar">
          <button
            className="adm-burger"
            onClick={() => setOpen(true)}
            aria-label="Open menu"
          >
            <Menu size={22} />
          </button>
          <h1 className="adm-title">{title}</h1>

          <div className="adm-top-right">
            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="adm-viewstore"
            >
              <ExternalLink size={16} />
              <span>View store</span>
            </a>
            <div className="adm-user">
              <span className="adm-avatar">{initial}</span>
              <span className="adm-user-text">
                <strong>{admin?.name}</strong>
                <small>{admin?.email}</small>
              </span>
            </div>
          </div>
        </header>

        <main className="adm-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}