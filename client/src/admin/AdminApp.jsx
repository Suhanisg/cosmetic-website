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

const SOON = [
  { path: "offers", title: "Offers", step: 6, text: "Create and manage coupon codes and special offers." },
  { path: "orders", title: "Orders", step: 4, text: "See every order, update its status and message the customer on WhatsApp." },
  { path: "wishlist", title: "Wishlist insights", step: 5, text: "See which products are wishlisted most and who left their number." },
  { path: "reviews", title: "Reviews", step: 6, text: "Add, edit and hide customer reviews shown on the store." },
  { path: "reels", title: "Reels", step: 6, text: "Manage the reels shown in the See in Action section." },
  { path: "faq", title: "FAQ", step: 6, text: "Edit the questions and answers shown in the Help Desk section." },
];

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