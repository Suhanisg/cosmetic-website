import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  Play,
  Pause,
  X,
  ChevronLeft,
  ChevronRight,
  Volume2,
  VolumeX,
  ExternalLink,
  Minus,
  Plus,
} from "lucide-react";
import { useReelSection } from "../data/reelStore";
import { getProduct, cardImages, cardPrice } from "../data/products";
import "./Reels.css";

const rupee = (n) => `₹${Number(n).toLocaleString("en-IN")}`;
/* product nahi dikhana ho to reel me productId: "none" (ya noProduct: true) rakho */
const reelProduct = (item, reels) => {
  if (item.noProduct) return null;
  const id = item.productId || reels.productId;
  if (!id || id === "none") return null;
  return getProduct(id) || null;
};
const isMobile = () =>
  typeof window !== "undefined" && window.matchMedia("(max-width: 767px)").matches;

/* ---------- video ka pehla frame (thumbnail) ----------
   Ek time par sirf ek video load hota hai (queue), taaki page halka rahe. */
const frames = new Map(); // src -> Promise<dataURL>
let queue = Promise.resolve();

function extractFrame(src) {
  return new Promise((resolve) => {
    const v = document.createElement("video");
    let finished = false;
    let timer = 0;
    const done = (data) => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      v.removeAttribute("src");
      v.load();
      resolve(data);
    };
    timer = setTimeout(() => done(""), 8000); // atak jaye to aage badho

    v.muted = true;
    v.playsInline = true;
    v.preload = "auto";
    v.addEventListener(
      "loadeddata",
      () => {
        v.currentTime = Math.min(0.5, (v.duration || 1) / 2);
      },
      { once: true }
    );
    v.addEventListener(
      "seeked",
      () => {
        try {
          const c = document.createElement("canvas");
          c.width = 360;
          c.height = Math.round(360 * (v.videoHeight / v.videoWidth));
          c.getContext("2d").drawImage(v, 0, 0, c.width, c.height);
          done(c.toDataURL("image/jpeg", 0.8));
        } catch {
          done("");
        }
      },
      { once: true }
    );
    v.addEventListener("error", () => done(""), { once: true });
    v.src = src;
  });
}

function getFrame(src) {
  if (!frames.has(src)) {
    const p = queue.then(() => extractFrame(src));
    queue = p;
    frames.set(src, p);
  }
  return frames.get(src);
}

function useVideoFrame(src, skip) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    if (!src || skip) return;
    let dead = false;
    getFrame(src).then((u) => !dead && setUrl(u));
    return () => {
      dead = true;
    };
  }, [src, skip]);
  return url;
}

/* sale price bold + (agar mrp zyada ho to) strikethrough mrp */
function Price({ price, mrp, className = "" }) {
  const off = mrp && mrp > price;
  return (
    <span className={`reel-price ${className}`}>
      <b>{rupee(price)}</b>
      {off && <s>{rupee(mrp)}</s>}
    </span>
  );
}

/* "Label: text" ko bold label ke saath dikhao */
function Highlight({ text }) {
  const i = text.indexOf(":");
  if (i < 1) return <>{text}</>;
  return (
    <>
      <strong>{text.slice(0, i + 1)}</strong>
      {text.slice(i + 1)}
    </>
  );
}

/* ---------- row ka card ---------- */
function ReelThumb({ item, reels, armed, onOpen }) {
  // armed = section screen ke paas aa gaya; usse pehle kuch load nahi hota
  const frame = useVideoFrame(item.src, !armed || !!item.poster);
  const pic = armed ? item.poster || frame : "";
  const product = reelProduct(item, reels);
  const thumb = product ? cardImages(product)[0] : null;
  const pr = product ? cardPrice(product) : null;

  return (
    <article
      className={`reel-card reel-card--${item.tone} ${
        item.src ? "reel-card--vid" : ""
      }`}
      role="button"
      tabIndex={0}
      aria-label={`Play video: ${item.title}`}
      onClick={(e) => onOpen(e.currentTarget.getBoundingClientRect())}
      onKeyDown={(e) =>
        e.key === "Enter" && onOpen(e.currentTarget.getBoundingClientRect())
      }
    >
      {pic && <img className="reel-poster" src={pic} alt="" draggable={false} />}

      <span className="reel-play">
        <Play size={22} fill="currentColor" />
      </span>

      <div className="reel-caption">
        {thumb && (
          <img
            className="reel-pthumb"
            src={thumb.src}
            style={{ filter: thumb.filter || "none" }}
            alt=""
            loading="lazy"
            draggable={false}
          />
        )}
        <div className="reel-ctext">
          <span className="reel-name">{item.title}</span>
          {pr && <Price price={pr.price} mrp={pr.mrp} />}
        </div>
      </div>
    </article>
  );
}

/* ---------- popup: left side video ---------- */
function ReelPlayer({ item, muted, setMuted }) {
  const videoRef = useRef(null);
  const barRef = useRef(null);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    const p = v.play();
    if (p && p.catch) {
      p.catch(() => {
        // browser ne sound ke saath nahi chalne diya -> muted me chalao
        v.muted = true;
        setMuted(true);
        v.play().catch(() => {});
      });
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (videoRef.current) videoRef.current.muted = muted;
  }, [muted]);

  const toggle = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) v.play();
    else v.pause();
  };

  const onTime = () => {
    const v = videoRef.current;
    if (!v || !barRef.current || !v.duration) return;
    barRef.current.style.transform = `scaleX(${v.currentTime / v.duration})`;
  };

  return (
    <>
      <video
        ref={videoRef}
        className="reel-video"
        src={item.src}
        poster={item.poster || undefined}
        preload="metadata"
        playsInline
        loop
        muted={muted}
        onClick={toggle}
        onPlay={() => setPaused(false)}
        onPause={() => setPaused(true)}
        onTimeUpdate={onTime}
      />

      <div className="reel-progress" aria-hidden="true">
        <span ref={barRef} />
      </div>

      <div className="reel-box-tools">
        <button
          type="button"
          className="reel-tool"
          aria-label={paused ? "Play" : "Pause"}
          onClick={toggle}
        >
          {paused ? (
            <Play size={20} fill="currentColor" />
          ) : (
            <Pause size={20} fill="currentColor" />
          )}
        </button>
        <button
          type="button"
          className="reel-tool"
          aria-label={muted ? "Unmute" : "Mute"}
          onClick={() => setMuted((m) => !m)}
        >
          {muted ? <VolumeX size={20} /> : <Volume2 size={20} />}
        </button>
        {item.link && (
          <a
            className="reel-tool"
            href={item.link}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Open on Instagram"
          >
            <ExternalLink size={18} />
          </a>
        )}
      </div>
    </>
  );
}

/* ---------- mobile: video ke neeche product ka chhota card + Shop Now ---------- */
function ReelMini({ product, onOpen }) {
  const thumb = cardImages(product)[0];
  const pr = cardPrice(product);
  return (
    <div className="reel-mini">
      <button
        type="button"
        className="reel-mini-card"
        onClick={onOpen}
        aria-label={`View ${product.name}`}
      >
        {thumb && (
          <img
            className="reel-mini-thumb"
            src={thumb.src}
            style={{ filter: thumb.filter || "none" }}
            alt=""
          />
        )}
        <span className="reel-mini-text">
          <span className="reel-mini-name">{product.name}</span>
          <Price price={pr.price} mrp={pr.mrp} />
        </span>
      </button>
      <button type="button" className="reel-shop" onClick={onOpen}>
        Shop Now
      </button>
    </div>
  );
}

/* ---------- popup: right side product panel (desktop) / bottom sheet (mobile) ---------- */
function ReelProduct({ product, onAddToCart, onNotify, onClose }) {
  const sizes = product.sizes || [];
  const shades = product.shades || [];

  const [sizeIdx, setSizeIdx] = useState(0);
  const [shadeIdx, setShadeIdx] = useState(() =>
    Math.max(0, shades.findIndex((s) => s.inStock !== false))
  );
  // mobile sheet me description pehle se khuli, desktop par band
  const [open, setOpen] = useState(isMobile);

  const size = sizes[sizeIdx];
  const shade = shades[shadeIdx];
  const price = size ? size.price : product.price;
  const mrp = size ? size.mrp : product.mrp;
  const img = (shade && shade.images && shade.images[0]) || (product.images && product.images[0]);
  const filter = (shade && shade.filter) || product.filter || "none";
  const meta =
    [shade && shade.note, size && size.label].filter(Boolean).join(" · ") ||
    product.subtitle;
  const intro = (shade && shade.subtitle) || product.subtitle;
  const soldOut = shades.length > 0 && shades.every((s) => s.inStock === false);

  const add = () => {
    if (soldOut) return;
    onAddToCart?.({ product, shade, size, price, mrp });
    onNotify?.("Added to bag");
  };

  const hasDesc =
    intro || (product.highlights && product.highlights.length) || product.includes;

  return (
    <aside className="reel-panel">
      <div className="reel-phead">
        {img && (
          <img className="reel-pimg" src={img} style={{ filter }} alt="" />
        )}
        <div className="reel-pinfo">
          <h3 className="reel-pname">{product.name}</h3>
          {meta && <span className="reel-psize">{meta}</span>}
          <Price price={price} mrp={mrp} className="reel-price--lg" />
        </div>
        <button
          type="button"
          className="reel-sheet-x"
          onClick={onClose}
          aria-label="Close details"
        >
          <X size={18} />
        </button>
      </div>

      {sizes.length > 0 && (
        <div className="reel-group">
          <p className="reel-label">Size</p>
          <div className="reel-pills" role="radiogroup" aria-label="Size">
            {sizes.map((s, i) => (
              <button
                key={s.label}
                type="button"
                role="radio"
                aria-checked={i === sizeIdx}
                className={`reel-pill${i === sizeIdx ? " is-on" : ""}`}
                onClick={() => setSizeIdx(i)}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {shades.length > 0 && (
        <div className="reel-group">
          <p className="reel-label">Shade</p>
          <div className="reel-pills" role="radiogroup" aria-label="Shade">
            {shades.map((s, i) => {
              const out = s.inStock === false;
              const on = i === shadeIdx;
              return (
                <button
                  key={s.id || s.name}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  disabled={out}
                  className={`reel-pill${on ? " is-on" : ""}${out ? " is-out" : ""}`}
                  onClick={() => setShadeIdx(i)}
                >
                  {s.hex && (
                    <i className="reel-swatch" style={{ background: s.hex }} />
                  )}
                  {s.name}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {(product.stock || product.deliveryNote) && (
        <p className="reel-note">
          {[product.stock, product.deliveryNote].filter(Boolean).join(" · ")}
        </p>
      )}

      {hasDesc && (
        <div className="reel-acc">
          <button
            type="button"
            className="reel-acc-head"
            aria-expanded={open}
            onClick={() => setOpen((o) => !o)}
          >
            <span>Description</span>
            {open ? <Minus size={20} /> : <Plus size={20} />}
          </button>
          {open && (
            <div className="reel-desc">
              {intro && <p>{intro}</p>}
              {product.includes && (
                <>
                  <p className="reel-sub">In this pack</p>
                  <ul>
                    {product.includes.map((x, i) => (
                      <li key={i}>
                        <strong>{x.name}:</strong> {x.note}
                      </li>
                    ))}
                  </ul>
                </>
              )}
              {product.highlights && product.highlights.length > 0 && (
                <ul>
                  {product.highlights.map((h) => (
                    <li key={h}>
                      <Highlight text={h} />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      )}

      {/* DOM me sabse neeche: mobile par sheet ka sticky footer, desktop par CSS order se upar */}
      <div className="reel-buy">
        <button
          type="button"
          className="reel-cart"
          onClick={add}
          disabled={soldOut}
        >
          {soldOut ? "Out of stock" : "Add to Cart"}
        </button>
      </div>
    </aside>
  );
}

function Reels({ onAddToCart, onViewBag }) {
  const reels = useReelSection();
  const items = reels.items;
  const sectionRef = useRef(null);
  const rowRef = useRef(null);
  const closeRef = useRef(null);
  const touchX = useRef(null);
  const [armed, setArmed] = useState(false);
  const [openIndex, setOpenIndex] = useState(null);
  const [origin, setOrigin] = useState({ x: 0, y: 0 });
  const [muted, setMuted] = useState(false);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(false);
  const [page, setPage] = useState(0);
  const [pages, setPages] = useState(1);
  const [sheet, setSheet] = useState(false); // mobile: product bottom sheet khula hai?
  const [toast, setToast] = useState("");
  const toastTimer = useRef(0);
  const current = openIndex === null ? null : items[openIndex] || null;
  const currentProduct = current ? reelProduct(current, reels) : null;

  const notify = (t) => {
    setToast(t);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 2600);
  };
  useEffect(() => () => clearTimeout(toastTimer.current), []);

  const close = () => setOpenIndex(null);
  const step = (d) =>
    setOpenIndex((i) => (i + d + items.length) % items.length);

  // reel badle ya popup band ho to sheet band
  useEffect(() => {
    setSheet(false);
  }, [openIndex]);

  /* section jab screen ke paas aaye (400px pehle) tabhi reels load karo */
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    if (!("IntersectionObserver" in window)) {
      setArmed(true);
      return;
    }
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setArmed(true);
          io.disconnect();
        }
      },
      { rootMargin: "400px 0px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [items.length > 0]);

  // rect = dabaye gaye card ki jagah, popup wahin se zoom hoga
  const openReel = (i, rect) => {
    const item = items[i];
    if (!item.src && item.link) {
      window.open(item.link, "_blank", "noopener");
      return;
    }
    if (rect) {
      setOrigin({
        x: rect.left + rect.width / 2 - window.innerWidth / 2,
        y: rect.top + rect.height / 2 - window.innerHeight / 2,
      });
    }
    setOpenIndex(i);
  };

  /* arrows + dots ki state scroll se nikalo */
  const update = useCallback(() => {
    const r = rowRef.current;
    if (!r) return;
    const max = r.scrollWidth - r.clientWidth;
    if (max <= 2) {
      setPages(1);
      setPage(0);
      setAtStart(true);
      setAtEnd(true);
      return;
    }
    const per = parseFloat(getComputedStyle(r).getPropertyValue("--per")) || 1;
    const n = Math.max(2, Math.ceil(items.length / per - 0.001));
    setPages(n);
    setPage(Math.round((r.scrollLeft / max) * (n - 1)));
    setAtStart(r.scrollLeft <= 2);
    setAtEnd(r.scrollLeft >= max - 2);
  }, [items.length]);

  useEffect(() => {
    const row = rowRef.current;
    if (!row) return;

    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(update);
    };
    row.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    update();

    // aadhe kate hue (edge) cards halke dikhte hain
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) =>
          e.target.classList.toggle("is-edge", e.intersectionRatio < 0.9)
        ),
      { root: row, threshold: [0, 0.25, 0.5, 0.75, 0.9, 1] }
    );
    row.querySelectorAll(".reel-card").forEach((c) => io.observe(c));

    return () => {
      cancelAnimationFrame(raf);
      row.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      io.disconnect();
    };
  }, [update, items]);

  /* arrow: ek baar me utne cards jitne screen par dikh rahe hain */
  const scrollByPage = (dir) => {
    const r = rowRef.current;
    if (!r) return;
    const cs = getComputedStyle(r);
    const per = parseFloat(cs.getPropertyValue("--per")) || 1;
    const gap = parseFloat(cs.columnGap) || 0;
    const card = r.querySelector(".reel-card");
    if (!card) return;
    const count = Math.max(1, Math.floor(per));
    r.scrollBy({ left: dir * count * (card.offsetWidth + gap), behavior: "smooth" });
  };

  const goToPage = (i) => {
    const r = rowRef.current;
    if (!r || pages < 2) return;
    const max = r.scrollWidth - r.clientWidth;
    r.scrollTo({ left: (i / (pages - 1)) * max, behavior: "smooth" });
  };

  // popup: Esc / arrow keys + page scroll band
  useEffect(() => {
    if (openIndex === null) return;
    const onKey = (e) => {
      if (e.key === "Escape") {
        // pehle sheet band, phir popup
        if (sheet) setSheet(false);
        else close();
      }
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      document.documentElement.style.overflow = "";
    };
  }, [openIndex, sheet]);

  useEffect(() => {
    if (openIndex !== null) closeRef.current?.focus({ preventScroll: true });
  }, [openIndex === null]); // eslint-disable-line react-hooks/exhaustive-deps

  // mobile: video par left/right swipe se next/previous
  const onTouchStart = (e) => {
    touchX.current = e.touches[0].clientX;
  };
  const onTouchEnd = (e) => {
    if (touchX.current === null) return;
    const dx = e.changedTouches[0].clientX - touchX.current;
    touchX.current = null;
    if (Math.abs(dx) > 60) step(dx < 0 ? 1 : -1);
  };

  if (!items.length) return null;

  return (
    <section id="reels" className="reel-section" ref={sectionRef}>
      <div className="reel-inner">
        <div className="reel-head">
          <p className="reel-eyebrow">{reels.eyebrow}</p>
          <h2 className="reel-title">{reels.title}</h2>
        </div>

        <div className="reel-wrap">
          {!atStart && (
            <button
              type="button"
              className="reel-arrow reel-arrow--prev"
              onClick={() => scrollByPage(-1)}
              aria-label="Scroll left"
            >
              <ChevronLeft size={22} />
            </button>
          )}
          {!atEnd && (
            <button
              type="button"
              className="reel-arrow reel-arrow--next"
              onClick={() => scrollByPage(1)}
              aria-label="Scroll right"
            >
              <ChevronRight size={22} />
            </button>
          )}

          <div className="reel-row" ref={rowRef}>
            {items.map((item, i) => (
              <ReelThumb
                key={item.id}
                item={item}
                reels={reels}
                armed={armed}
                onOpen={(rect) => openReel(i, rect)}
              />
            ))}
          </div>
        </div>

        {pages > 1 && (
          <div className="reel-dots" role="tablist" aria-label="Reel pages">
            {Array.from({ length: pages }).map((_, i) => (
              <button
                key={i}
                type="button"
                role="tab"
                aria-selected={i === page}
                aria-label={`Page ${i + 1}`}
                className={`reel-dot${i === page ? " is-on" : ""}`}
                onClick={() => goToPage(i)}
              />
            ))}
          </div>
        )}

        <p className="reel-foot">{reels.footnote}</p>
      </div>

      {current &&
        createPortal(
          <div
            className={`reel-modal${sheet ? " is-sheet" : ""}${
              currentProduct ? "" : " reel-modal--solo"
            }`}
            onClick={close}
            role="dialog"
            aria-modal="true"
            aria-label={current.title}
          >
            <span className="reel-counter">
              {openIndex + 1} / {items.length}
            </span>

            <button
              ref={closeRef}
              className="reel-close"
              onClick={close}
              aria-label="Close"
            >
              <X size={22} />
            </button>

            {items.length > 1 && (
              <>
                <button
                  className="reel-nav reel-nav--prev"
                  onClick={(e) => {
                    e.stopPropagation();
                    step(-1);
                  }}
                  aria-label="Previous"
                >
                  <ChevronLeft size={28} />
                </button>
                <button
                  className="reel-nav reel-nav--next"
                  onClick={(e) => {
                    e.stopPropagation();
                    step(1);
                  }}
                  aria-label="Next"
                >
                  <ChevronRight size={28} />
                </button>
              </>
            )}

            <div
              className="reel-box"
              style={{ "--ox": `${origin.x}px`, "--oy": `${origin.y}px` }}
              onClick={(e) => e.stopPropagation()}
            >
              <div
                className="reel-stage"
                onTouchStart={onTouchStart}
                onTouchEnd={onTouchEnd}
              >
                {current.src ? (
                  <ReelPlayer
                    key={current.id}
                    item={current}
                    muted={muted}
                    setMuted={setMuted}
                  />
                ) : (
                  <div className="reel-empty">
                    <Play size={36} />
                    <p>Video coming soon</p>
                  </div>
                )}

                {currentProduct && (
                  <ReelMini
                    product={currentProduct}
                    onOpen={() => setSheet(true)}
                  />
                )}
              </div>

              {currentProduct && (
                <div className="reel-sheet-bg" onClick={() => setSheet(false)} />
              )}

              {currentProduct && (
                <ReelProduct
                  key={current.id}
                  product={currentProduct}
                  onAddToCart={onAddToCart}
                  onNotify={notify}
                  onClose={() => setSheet(false)}
                />
              )}
            </div>
          </div>,
          document.body
        )}

      {toast &&
        createPortal(
          <div className="reel-toast" role="status">
            <span>{toast}</span>
            {onViewBag && (
              <button
                type="button"
                className="reel-toast-link"
                onClick={() => {
                  clearTimeout(toastTimer.current);
                  setToast("");
                  setOpenIndex(null);
                  onViewBag();
                }}
              >
                View bag
              </button>
            )}
          </div>,
          document.body
        )}
    </section>
  );
}
export default Reels;