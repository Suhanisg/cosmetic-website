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