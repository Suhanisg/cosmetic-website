import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import "./index.css";
import App from "./App.jsx";
import { ToastProvider } from "./context/ToastContext.jsx";
import { CartProvider } from "./context/CartContext.jsx";
import { WishlistProvider } from "./context/WishlistContext.jsx";
import ProductsGate from "./components/ProductsGate.jsx";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <ProductsGate>
        <ToastProvider>
          <CartProvider>
            <WishlistProvider>
              <App />
            </WishlistProvider>
          </CartProvider>
        </ToastProvider>
      </ProductsGate>
    </BrowserRouter>
  </StrictMode>
);

// index.html ki YOROMA loading screen: page load hone par halki fade hoke hat jaye
const splash = document.getElementById("yo-splash");
if (splash) {
  const hide = () => {
    splash.classList.add("yo-splash--hide");
    setTimeout(() => splash.remove(), 500);
  };
  if (document.readyState === "complete") setTimeout(hide, 300);
  else window.addEventListener("load", () => setTimeout(hide, 300));
}