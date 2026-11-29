import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import Announcement from "../components/Announcement";
import Header from "../components/Header";
import Breadcrumb from "../components/Breadcrumb";
import Gallery from "../components/Gallery";
import ProductInfo from "../components/ProductInfo";
import SimilarProducts from "../components/SimilarProducts";
import WhyYoroma from "../components/WhyYoroma";
import Reels from "../components/Reels";
import Reviews from "../components/Reviews";
import Faq from "../components/Faq";
import Footer from "../components/Footer";
import StickyBuy from "../components/StickyBuy";
import BrandInfo from "../components/BrandInfo";
import { getProduct } from "../data/products";
import "./Landing.css";

function makeSlides(product, shade) {
  const imgs = shade ? shade.images : product.images;
  const filter = (shade ? shade.filter : product.filter) || "none";
  const slides = imgs.slice(0, 4).map((src) => [{ src, filter }]);
  if (product.pack) {
    slides[0] = product.pack.map((p) => ({ src: p.src, filter: p.filter }));
  }
  return slides;
}

function ProductView({ product }) {
  const [shadeId, setShadeId] = useState(product.shades?.[0]?.id);
  const [sizeIndex, setSizeIndex] = useState(0);
  const shade = product.shades?.find((s) => s.id === shadeId);

  return (
    <div className="lp-page lp-has-bar">
      <Announcement />
      <Header />
      <Breadcrumb
        items={[
          { label: "Home", to: "/" },
          { label: product.category },
          { label: product.name },
        ]}
      />
      <main id="product" className="lp-product-layout">
        <Gallery
          key={shade?.id ?? product.id}
          slides={makeSlides(product, shade)}
          alt={product.name}
        />
        <ProductInfo
          product={product}
          shade={shade}
          onShadeChange={setShadeId}
          sizeIndex={sizeIndex}
          onSizeChange={setSizeIndex}
        />
      </main>

      <SimilarProducts excludeId={product.id} />
      <WhyYoroma />
      <Reels />
      <Reviews productName={product.name} />
      <Faq product={product} />
            <BrandInfo />
      <Footer />
            <StickyBuy product={product} sizeIndex={sizeIndex} shadeId={shadeId} />
    </div>
  );
}

function ProductPage({ productId }) {
  const params = useParams();
  const product = getProduct(productId ?? params.productId);

  if (!product) {
    return (
      <div className="lp-page">
        <Announcement />
        <Header />
        <div className="lp-notfound">
          <h2>Product not found</h2>
          <Link to="/" className="bc-link">
            ← Back to home
          </Link>
        </div>
      </div>
    );
  }

  return <ProductView key={product.id} product={product} />;
}
export default ProductPage;