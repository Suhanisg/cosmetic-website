import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { loadProducts } from "../data/store";
import "./ProductsGate.css";

function ProductsGate({ children }) {
  const isAdmin = useLocation().pathname.startsWith("/admin");
  const [status, setStatus] = useState("loading");

  useEffect(() => {
    if (isAdmin) {
      setStatus("loading");
      return;
    }
    loadProducts()
      .then(() => setStatus("ready"))
      .catch(() => setStatus("error"));
  }, [isAdmin]);

  if (isAdmin || status === "ready") return children;

  return (
    <div className="pgt-screen">
      {status === "error" ? (
        <>
          <p>Something went wrong while loading the store.</p>
          <button className="pgt-retry" onClick={() => window.location.reload()}>
            Try again
          </button>
        </>
      ) : (
        <p>Loading...</p>
      )}
    </div>
  );
}

export default ProductsGate;