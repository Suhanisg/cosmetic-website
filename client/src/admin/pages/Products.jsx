import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Plus, Pencil, Trash2, Package } from "lucide-react";
import { api } from "../api";
import "./Products.css";

const priceOf = (p) => (p.sizes?.length ? p.sizes[0].price : p.price);
const imageOf = (p) => p.shades?.[0]?.images?.[0] || p.images?.[0];
const stockOf = (p) =>
  p.sizes?.length
    ? p.sizes.reduce((sum, s) => sum + (s.stockQty || 0), 0)
    : p.stockQty || 0;

export default function Products() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api("/products")
      .then((d) => setItems(d.products))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const remove = async (p) => {
    if (!window.confirm(`Delete "${p.name}"?`)) return;
    try {
      await api(`/products/${p.dbId}`, { method: "DELETE" });
      setItems((list) => list.filter((x) => x.dbId !== p.dbId));
    } catch (e) {
      setError(e.message);
    }
  };

  return (
    <div className="prd-page">
      <div className="prd-head">
        <p>{items.length} products</p>
        <Link to="new" className="prd-add">
          <Plus size={16} /> Add product
        </Link>
      </div>

      {error && <p className="prd-error">{error}</p>}

      {loading ? (
        <p>Loading...</p>
      ) : !items.length ? (
        <div className="prd-empty">
          <Package size={30} />
          <p>No products yet</p>
        </div>
      ) : (
        <ul className="prd-list">
          {items.map((p) => (
            <li key={p.dbId} className="prd-row">
              {imageOf(p) ? (
                <img src={imageOf(p)} alt={p.name} className="prd-thumb" />
              ) : (
                <span className="prd-thumb" />
              )}
              <div className="prd-info">
                <strong>{p.name}</strong>
                <small>
                  {p.category} · ₹{priceOf(p)} · Stock {stockOf(p)}
                  {p.isActive ? "" : " · Hidden"}
                </small>
              </div>
              <Link to={p.dbId} className="prd-btn" aria-label="Edit">
                <Pencil size={16} />
              </Link>
              <button className="prd-btn" onClick={() => remove(p)} aria-label="Delete">
                <Trash2 size={16} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}