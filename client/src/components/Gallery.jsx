import { useRef, useState } from "react";
import "./Gallery.css";

const ZOOM = 2.4;

const place = (im) => {
  const p = im.pos || {};
  const x = Number.isFinite(Number(p.x)) ? Number(p.x) : 50;
  const y = Number.isFinite(Number(p.y)) ? Number(p.y) : 50;
  return { x, y };
};

function Pic({ slide, alt, imgRef }) {
  if (slide.length === 1) {
    const im = slide[0];
    const { x, y } = place(im);
    return (
      <img
        ref={imgRef}
        className="gal-img"
        src={im.src}
        alt={alt}
        style={{
          filter: im.filter,
          objectFit: "contain",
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

function Gallery({ slides, alt, stickerAt = 0 }) {
  const [active, setActive] = useState(0);
  const [zoom, setZoom] = useState(null);
  const wrapRef = useRef(null);
  const heroRef = useRef(null);
  const imgRef = useRef(null);

  const current = slides[active] || slides[0];

  const canZoom = () =>
    window.matchMedia("(hover: hover) and (min-width: 1024px)").matches;

  const zoomPair = (e) => {
    const img = e.target;
    if (img.tagName !== "IMG" || !img.naturalWidth) return setZoom(null);

    const hero = heroRef.current.getBoundingClientRect();
    const wrap = wrapRef.current.getBoundingClientRect();
    const box = img.getBoundingClientRect();
    const matrix = new DOMMatrix(getComputedStyle(img).transform);
    const angle = Math.atan2(matrix.b, matrix.a);
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);

    const w = img.clientWidth;
    const h = img.clientHeight;
    const midX = box.left + box.width / 2;
    const midY = box.top + box.height / 2;
    const dx = e.clientX - midX;
    const dy = e.clientY - midY;
    const cx = dx * cos + dy * sin + w / 2;
    const cy = dy * cos - dx * sin + h / 2;

    const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
    const dw = img.naturalWidth * scale;
    const dh = img.naturalHeight * scale;
    const pw = wrap.width;
    const ph = hero.height;
    const z = Math.max(ZOOM, (pw / w) * 1.05, (ph / h) * 1.05);
    const lw = pw / z;
    const lh = ph / z;
    const lx = Math.min(Math.max(cx - lw / 2, 0), w - lw);
    const ly = Math.min(Math.max(cy - lh / 2, 0), h - lh);

    const offX = lx + lw / 2 - w / 2;
    const offY = ly + lh / 2 - h / 2;

    setZoom({
      src: img.getAttribute("src"),
      filter: img.style.filter,
      bw: dw * z,
      bh: dh * z,
      px: -(lx - (w - dw) / 2) * z,
      py: -(ly - (h - dh) / 2) * z,
      lx: midX - hero.left + offX * cos - offY * sin - lw / 2,
      ly: midY - hero.top + offX * sin + offY * cos - lh / 2,
      lw,
      lh,
      pw,
      ph,
      angle,
    });
  };

  const onMove = (e) => {
    const slide = slides[active];
    const img = imgRef.current;
    if (!canZoom()) return;
    if (slide.length !== 1) return zoomPair(e);
    if (!img || !img.naturalWidth) return;

    const im = slide[0];
    const hero = heroRef.current.getBoundingClientRect();
    const wrap = wrapRef.current.getBoundingClientRect();
    const rw = hero.width;
    const rh = hero.height;
    const nw = img.naturalWidth;
    const nh = img.naturalHeight;
    const scale = Math.min(rw / nw, rh / nh);
    const dw = nw * scale;
    const dh = nh * scale;
    const p = place(im);
    const ox = (rw - dw) * (p.x / 100);
    const oy = (rh - dh) * (p.y / 100);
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
        onMouseMove={onMove}
        onMouseLeave={() => setZoom(null)}
      >
        <Pic slide={current} alt={alt} imgRef={imgRef} />
        {stickerAt !== null && active === stickerAt && (
          <div className="gal-sticker">
            100%
            <br />
            NATURAL
          </div>
        )}
        {zoom && (
          <span
            className="gal-lens"
            style={{
              left: zoom.lx,
              top: zoom.ly,
              width: zoom.lw,
              height: zoom.lh,
              transform: `rotate(${zoom.angle || 0}rad)`,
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
            onClick={() => {
              setActive(i);
              setZoom(null);
            }}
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