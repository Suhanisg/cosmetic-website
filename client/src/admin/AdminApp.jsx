import { Navigate, Route, Routes } from "react-router-dom";
import "./admin.css";
import { AuthProvider } from "./AuthContext";
import ProtectedRoute from "./ProtectedRoute";
import AdminLayout from "./AdminLayout";
import AdminLogin from "./pages/AdminLogin";
import Dashboard from "./pages/Dashboard";
import ComingSoon from "./pages/ComingSoon";
import Products from "./pages/Products";
import ProductForm from "./pages/ProductForm";
import Orders from "./pages/Orders";
import Faqs from "./pages/Faqs";
import Wishlist from "./pages/Wishlist";
import AdminReviews from "./pages/AdminReviews"
import AdminReels from "./pages/AdminReels";
import AdminCarts from "./pages/AdminCarts";
// imports ke saath
import Offers from "./pages/Offers";




const SOON = [];

export default function AdminApp() {
  return (
    <div className="adm-root">
      <AuthProvider>
        <Routes>
          <Route path="login" element={<AdminLogin />} />

          <Route element={<ProtectedRoute />}>
            <Route element={<AdminLayout />}>
              <Route index element={<Navigate to="dashboard" replace />} />
              <Route path="dashboard" element={<Dashboard />} />
              <Route path="products" element={<Products />} />
              <Route path="products/new" element={<ProductForm />} />
              <Route path="products/:id" element={<ProductForm />} />
              <Route path="orders" element={<Orders />} />
              <Route path="faq" element={<Faqs />} />
              <Route path="wishlist" element={<Wishlist />} />
              <Route path="reviews" element={<AdminReviews />} />
              <Route path="reels" element={<AdminReels />} />
              <Route path="carts" element={<AdminCarts />} />
              <Route path="offers" element={<Offers />} />
              {SOON.map((s) => (
                <Route key={s.path} path={s.path} element={<ComingSoon {...s} />} />
              ))}
              <Route path="*" element={<Navigate to="dashboard" replace />} />
            </Route>
          </Route>
        </Routes>
      </AuthProvider>
    </div>
  );
}