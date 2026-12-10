import { useEffect, useRef, useState } from "react";
import "./Gallery.css";

const ZOOM = 2.4;
const RATIO_MIN = 0.8;
const RATIO_MAX = 1.4;

const clampRatio = (r) => Math.min(RATIO_MAX, Math.max(RATIO_MIN, r));

const place = (im) => {
  const p = im.pos || {};
  const x = Number.isFinite(Number(p.x)) ? Number(p.x) : 50;
  const y = Number.isFinite(Number(p.y)) ? Number(p.y) : 50;
  return { x, y };
};

function Pic({ slide, alt, imgRef, onSize }) {
  if (slide.length === 1) {
    const im = slide[0];
    const { x, y } = place(im);
    return (
      <img
        ref={imgRef}
        className="gal-img"
        src={im.src}
        alt={alt}
        onLoad={(e) => onSize && onSize(im.src, e.currentTarget)}
        style={{
          filter: im.filter,
          objectFit: im.fit === "contain" ? "contain" : "cover",
          objectPosition: `${x}% ${y}%`,
        }}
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
  const [ratios, setRatios] = useState({});
  const wrapRef = useRef(null);
  const heroRef = useRef(null);
  const imgRef = useRef(null);

  const current = slides[active] || slides[0];

  const onSize = (src, img) => {
    if (!img.naturalWidth || !img.naturalHeight) return;
    const r = img.naturalWidth / img.naturalHeight;
    setRatios((m) => (m[src] === r ? m : { ...m, [src]: r }));
  };

  useEffect(() => {
    const img = imgRef.current;
    if (img && img.complete && current.length === 1) onSize(current[0].src, img);
  }, [active, current]);

  const heroRatio =
    current.length === 1 && ratios[current[0].src]
      ? clampRatio(ratios[current[0].src])
      : 1;

  const canZoom = () =>
    window.matchMedia("(hover: hover) and (min-width: 1024px)").matches;

  const onMove = (e) => {
    const slide = slides[active];
    const img = imgRef.current;
    if (slide.length !== 1 || !img || !img.naturalWidth || !canZoom()) return;

    const im = slide[0];
    const contain = im.fit === "contain";
    const hero = heroRef.current.getBoundingClientRect();
    const wrap = wrapRef.current.getBoundingClientRect();
    const rw = hero.width;
    const rh = hero.height;
    const nw = img.naturalWidth;
    const nh = img.naturalHeight;
    const scale = contain ? Math.min(rw / nw, rh / nh) : Math.max(rw / nw, rh / nh);
    const dw = nw * scale;
    const dh = nh * scale;
    const p = place(im);
    const ox = (rw - dw) * (contain ? 0.5 : p.x / 100);
    const oy = (rh - dh) * (contain ? 0.5 : p.y / 100);
    const minX = Math.max(0, ox);
    const maxX = Math.min(rw, ox + dw);
    const minY = Math.max(0, oy);
    const maxY = Math.min(rh, oy + dh);
    const pw = wrap.width;
    const ph = rh;
    const z = Math.max(
      ZOOM,
      (pw / dw) * 1.3,
      (ph / dh) * 1.3,
      (pw / (maxX - minX)) * 1.05,
      (ph / (maxY - minY)) * 1.05
    );
    const lw = pw / z;
    const lh = ph / z;
    const cx = e.clientX - hero.left;
    const cy = e.clientY - hero.top;
    const lx = Math.min(Math.max(cx - lw / 2, minX), Math.max(minX, maxX - lw));
    const ly = Math.min(Math.max(cy - lh / 2, minY), Math.max(minY, maxY - lh));

    setZoom({
      src: im.src,
      filter: im.filter,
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
    <section className={`gal-wrap ${zoom ? "gal-wrap--zoom" : ""}`} ref={wrapRef}>
      <div
        className="gal-hero"
        ref={heroRef}
        style={{ "--gal-ratio": heroRatio }}
        onMouseMove={onMove}
        onMouseLeave={() => setZoom(null)}
      >
        <Pic slide={current} alt={alt} imgRef={imgRef} onSize={onSize} />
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