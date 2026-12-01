import { useRef, useState } from "react";
import "./Gallery.css";

const ZOOM = 2.4;

function Pic({ slide, alt, imgRef }) {
  if (slide.length === 1) {
    return (
      <img
        ref={imgRef}
        className="gal-img"
        src={slide[0].src}
        alt={alt}
        style={{ filter: slide[0].filter }}
      />
    );
  }
  return (
    <div className="gal-pair">
      {slide.map((im, i) => (
        <img key={i} src={im.src} alt={alt} style={{ filter: im.filter }} />
      ))}
    </div>
  );
}

function Gallery({ slides, alt }) {
  const [active, setActive] = useState(0);
  const [zoom, setZoom] = useState(null);
  const wrapRef = useRef(null);
  const heroRef = useRef(null);
  const imgRef = useRef(null);

  const canZoom = () =>
    window.matchMedia("(hover: hover) and (min-width: 1024px)").matches;

  const onMove = (e) => {
    const slide = slides[active];
    const img = imgRef.current;
    if (slide.length !== 1 || !img || !img.naturalWidth || !canZoom()) return;

    const hero = heroRef.current.getBoundingClientRect();
    const wrap = wrapRef.current.getBoundingClientRect();
    const rw = hero.width;
    const rh = hero.height;
    const nw = img.naturalWidth;
    const nh = img.naturalHeight;
    const scale = Math.min(rw / nw, rh / nh);
    const dw = nw * scale;
    const dh = nh * scale;
    const ox = (rw - dw) / 2;
    const oy = (rh - dh) / 2;
    const pw = wrap.width;
    const ph = rh;
    const z = Math.max(ZOOM, (pw / dw) * 1.3, (ph / dh) * 1.3);
    const lw = pw / z;
    const lh = ph / z;
    const cx = e.clientX - hero.left;
    const cy = e.clientY - hero.top;
    const lx = Math.min(Math.max(cx - lw / 2, ox), ox + dw - lw);
    const ly = Math.min(Math.max(cy - lh / 2, oy), oy + dh - lh);

    setZoom({
      src: slide[0].src,
      filter: slide[0].filter,
      bw: dw * z,
      bh: dh * z,
      px: -(lx - ox) * z,
      py: -(ly - oy) * z,
      lx,
      ly,
      lw,
      lh,
      pw,
      ph,
    });
  };

  return (
    <section className="gal-wrap" ref={wrapRef}>
      <div
        className="gal-hero"
        ref={heroRef}
        onMouseMove={onMove}
        onMouseLeave={() => setZoom(null)}
      >
        <Pic slide={slides[active]} alt={alt} imgRef={imgRef} />
        <div className="gal-sticker">
          100%
          <br />
          NATURAL
        </div>
        {zoom && (
          <span
            className="gal-lens"
            style={{
              left: zoom.lx,
              top: zoom.ly,
              width: zoom.lw,
              height: zoom.lh,
            }}
          />
        )}
      </div>

      {zoom && (
        <div className="gal-zoom" style={{ width: zoom.pw, height: zoom.ph }}>
          <div
            className="gal-zoom-img"
            style={{
              backgroundImage: `url(${zoom.src})`,
              backgroundSize: `${zoom.bw}px ${zoom.bh}px`,
              backgroundPosition: `${zoom.px}px ${zoom.py}px`,
              filter: zoom.filter,
            }}
          />
        </div>
      )}

      <div className="gal-thumbs">
        {slides.map((slide, i) => (
          <button
            key={i}
            className={`gal-thumb ${active === i ? "gal-thumb--active" : ""}`}
            onClick={() => setActive(i)}
            aria-label={`Photo ${i + 1}`}
          >
            <Pic slide={slide} alt="" />
          </button>
        ))}
      </div>
    </section>
  );
}
export default Gallery;