import { useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { Mail, Lock, Eye, EyeOff, AlertCircle, ShieldCheck } from "lucide-react";
import logo from "../../assets/logo.PNG";
import { useAdminAuth } from "../AuthContext";

export default function AdminLogin() {
  const { admin, loading, login } = useAdminAuth();
  const location = useLocation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const from = location.state?.from?.pathname || "/admin/dashboard";

  // pehle se logged in hai to seedha andar
  if (!loading && admin) return <Navigate to={from} replace />;

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    setError("");
    setBusy(true);
    try {
      await login(email, password);
    } catch (err) {
      setError(err.message || "Could not log in");
      setBusy(false);
    }
  };

  return (
    <div className="adm-login">
      <section className="adm-login-brand" aria-hidden="true">
        <span className="adm-login-ring adm-login-ring--a" />
        <span className="adm-login-ring adm-login-ring--b" />
        <div className="adm-login-brand-inner">
          <span className="adm-login-wordmark">YOROMA</span>
          <h2>Run your store, beautifully.</h2>
          <p>
            Products, orders, reviews and offers — everything your customers see
            on the store, managed from one place.
          </p>
          <ul>
            <li>
              <ShieldCheck size={18} /> Secure, private access
            </li>
            <li>
              <ShieldCheck size={18} /> Changes go live instantly
            </li>
          </ul>
        </div>
      </section>

      <section className="adm-login-form-wrap">
        <form className="adm-login-card" onSubmit={submit} noValidate>
          <img className="adm-login-logo" src={logo} alt="YOROMA" />
          <h1>Admin login</h1>
          <p className="adm-muted">Sign in to manage your store.</p>

          {error && (
            <div className="adm-alert adm-alert--error" role="alert">
              <AlertCircle size={18} />
              <span>{error}</span>
            </div>
          )}

          <label className="adm-field">
            <span>Email</span>
            <div className="adm-input">
              <Mail size={18} />
              <input
                type="email"
                autoComplete="username"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoFocus
              />
            </div>
          </label>

          <label className="adm-field">
            <span>Password</span>
            <div className="adm-input">
              <Lock size={18} />
              <input
                type={show ? "text" : "password"}
                autoComplete="current-password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <button
                type="button"
                className="adm-eye"
                onClick={() => setShow((s) => !s)}
                aria-label={show ? "Hide password" : "Show password"}
              >
                {show ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </label>

          <button
            className="adm-btn adm-btn--primary adm-btn--block"
            type="submit"
            disabled={busy || !email || !password}
          >
            {busy ? <span className="adm-spinner adm-spinner--sm" /> : "Sign in"}
          </button>
        </form>
      </section>
    </div>
  );
}