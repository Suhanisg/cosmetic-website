import { Tag } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { cardPrice } from "../data/products";
import { saveCheckout } from "../utils/checkout";
import "./StickyBuy.css";

function StickyBuy({ product, sizeIndex = 0, shadeId = null }) {
  const navigate = useNavigate();
  const size = product.sizes ? product.sizes[sizeIndex] : null;
  const { price, mrp } = size || cardPrice(product);
  const label = size
    ? size.label
    : product.pack
    ? `${product.pack.length} boxes`
    : product.cardNote;

  const buyNow = () => {
    saveCheckout({ productId: product.id, sizeIndex, shadeId, qty: 1 });
    navigate("/checkout");
  };

  return (
    <div className="stk-bar">
      <div className="stk-inner">
        <div className="stk-info">
          <span className="stk-label">{label}</span>
          <span className="stk-price-row">
            <span className="stk-price">₹{price}</span>
            <span className="stk-mrp">₹{mrp}</span>
          </span>
        </div>
        <button className="yo-btn yo-btn--primary stk-btn" onClick={buyNow}>
          <Tag size={18} />
          Buy now
        </button>
      </div>
    </div>
  );
}
export default StickyBuy;