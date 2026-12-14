import { useEffect } from "react";
import { Routes, Route, useLocation, matchPath } from "react-router-dom";
import Landing from "./pages/Landing";
import ProductPage from "./pages/ProductPage";
import CartPage from "./pages/CartPage";
import WishlistPage from "./pages/WishlistPage";
import FaqPage from "./pages/FaqPage";
import AdminFaqs from "./pages/AdminFaqs";
import Checkout from "./pages/Checkout";
import ThankYou from "./pages/ThankYou";
import WhatsAppButton from "./components/WhatsAppButton";
import { getProduct } from "./data/store";
import AdminApp from "./admin/AdminApp";
import WishlistNudge from "./components/WishlistNudge";
import RefundPolicy from "./pages/ShippingPolicy";
import OfferBar from "./components/OfferBar";
import TrackOrder from "./pages/TrackOrder";



function ScrollToTop() {
  const { pathname, state } = useLocation();

  useEffect(() => {
    if (state && state.scrollTo) {
      const id = state.scrollTo;
      const t = setTimeout(() => {
        const el = document.getElementById(id);
        if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 80);
      return () => clearTimeout(t);
    }
    window.scrollTo(0, 0);
  }, [pathname, state]);

  return null;
}

function ChatButton() {
  const { pathname } = useLocation();
   if (["/checkout", "/thank-you", "/admin", "/track-order"].some((p) => pathname.startsWith(p))) {
    return null;
  }

  const match = matchPath("/product/:productId", pathname);
  const id =
    pathname === "/" ? "premium-sindoor" : match ? match.params.productId : null;
  const product = id ? getProduct(id) : null;
  const lift = product ? "always" : pathname === "/cart" ? "mobile" : "none";

  return (
    <WhatsAppButton
      productName={product ? product.name : undefined}
      lift={lift}
    />
  );
}

function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/product/:productId" element={<ProductPage />} />
        <Route path="/cart" element={<CartPage />} />
        <Route path="/wishlist" element={<WishlistPage />} />
        <Route path="/faq" element={<FaqPage />} />
        <Route path="/admin/faqs" element={<AdminFaqs />} />
        <Route path="/checkout" element={<Checkout />} />
        <Route path="/thank-you" element={<ThankYou />} />
        <Route path="/track-order" element={<TrackOrder />} />
        <Route path="/admin/*" element={<AdminApp />} />
        <Route path="/refund-policy" element={<RefundPolicy />} />

      </Routes>
      <OfferBar />
      <ChatButton />
      <WishlistNudge />
    </>
  );
}

export default App;