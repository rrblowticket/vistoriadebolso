import { useEffect, useRef, useState } from "react";
import { Pause, Play, X, ZoomIn } from "lucide-react";
import salesPage from "@/config/sales-page.json";
import { trackCroEvent } from "@/lib/analytics";

type CarouselItem = {
  image: string;
  alt: string;
};

const CarouselSection = () => {
  const { carousel } = salesPage;
  const items: CarouselItem[] = carousel.items;
  const rowA = items.slice(0, Math.ceil(items.length / 2));
  const rowB = items.slice(Math.ceil(items.length / 2));

  const [zoomed, setZoomed] = useState<CarouselItem | null>(null);
  const [userPaused, setUserPaused] = useState(false);
  const [touchPaused, setTouchPaused] = useState(false);
  const [inViewport, setInViewport] = useState(true);

  const sectionRef = useRef<HTMLElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(
      (entries) => {
        setInViewport(entries[0]?.isIntersecting ?? true);
      },
      { threshold: 0.05 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!zoomed) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeBtnRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setZoomed(null);
      } else if (e.key === "Tab") {
        e.preventDefault();
        closeBtnRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
      triggerRef.current?.focus();
    };
  }, [zoomed]);

  const isPaused = userPaused || touchPaused || !inViewport || Boolean(zoomed);

  const openZoom = (item: CarouselItem, btn: HTMLButtonElement | null) => {
    triggerRef.current = btn;
    trackCroEvent("carousel_zoom", { image: item.image });
    setZoomed(item);
  };

  const renderCardButton = (item: CarouselItem, idx: number, rowKey: string, isClone: boolean) => (
    <div
      key={`${rowKey}-${isClone ? "clone" : "orig"}-${idx}-${item.image}`}
      className={`flex shrink-0 items-center px-2.5 sm:px-3 ${isClone ? "pv-marquee-clone" : ""}`}
      aria-hidden={isClone ? "true" : undefined}
    >
      <button
        type="button"
        tabIndex={isClone ? -1 : undefined}
        onClick={(e) => openZoom(item, e.currentTarget)}
        className="group relative overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_6px_18px_rgba(21,33,38,0.1)] transition-transform duration-300 hover:scale-[1.02] focus:outline-none focus:ring-2 focus:ring-[#146348]"
        aria-label={isClone ? undefined : `Ampliar ${item.alt}`}
      >
        <img
          src={item.image}
          alt={isClone ? "" : item.alt}
          width={900}
          height={1200}
          loading={isClone ? "lazy" : "eager"}
          decoding="async"
          draggable={false}
          className="block h-[280px] w-[210px] object-contain sm:h-[400px] sm:w-[300px]"
        />
        <span className="pointer-events-none absolute bottom-2 right-2 flex items-center gap-1 rounded-full bg-slate-900/80 px-2.5 py-1 text-[11px] font-bold text-white opacity-0 transition-opacity group-hover:opacity-100">
          <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
          Ampliar
        </span>
      </button>
    </div>
  );

  const renderTrack = (rowItems: CarouselItem[], trackClass: string, rowKey: string) => (
    <div
      className="pv-marquee-wrap py-2"
      onTouchStart={() => setTouchPaused(true)}
      onTouchEnd={() => window.setTimeout(() => setTouchPaused(false), 1800)}
      onTouchCancel={() => setTouchPaused(false)}
    >
      <div className={`${trackClass} ${isPaused ? "pv-marquee-paused" : ""}`}>
        {rowItems.map((item, idx) => renderCardButton(item, idx, rowKey, false))}
        {rowItems.map((item, idx) => renderCardButton(item, idx, rowKey, true))}
      </div>
    </div>
  );

  return (
    <section
      ref={sectionRef}
      id="demo-carousel"
      className="w-full overflow-hidden py-14 sm:py-20"
      style={{
        backgroundColor: "var(--pv-surface, #FFFFFF)",
        color: "var(--pv-text, #152126)",
        scrollMarginTop: "80px",
      }}
    >
      <div className="mx-auto mb-6 px-4 text-center" style={{ maxWidth: "var(--pv-container)" }}>
        <h2
          className="text-[28px] leading-[1.1] tracking-[-0.02em] sm:text-[42px] lg:text-[48px]"
          style={{ fontFamily: "var(--pv-font-heading)", fontWeight: 900 }}
        >
          {carousel.title}
        </h2>
        {carousel.subtitle && (
          <p className="mx-auto mt-3 max-w-2xl text-base leading-relaxed opacity-85 sm:text-lg">
            {carousel.subtitle}
          </p>
        )}

        <div className="mt-4 flex justify-center">
          <button
            type="button"
            onClick={() => setUserPaused((p) => !p)}
            aria-pressed={userPaused}
            data-testid="carousel-pause-toggle"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-[#152126] transition-colors hover:bg-slate-50"
          >
            {userPaused ? (
              <>
                <Play className="h-4 w-4" aria-hidden="true" />
                <span>Retomar movimento dos exemplos</span>
              </>
            ) : (
              <>
                <Pause className="h-4 w-4" aria-hidden="true" />
                <span>Pausar movimento para ler com calma</span>
              </>
            )}
          </button>
        </div>
      </div>

      <div className="space-y-4">
        {renderTrack(rowA, "pv-marquee-track-right", "rowA")}
        {rowB.length > 0 && renderTrack(rowB, "pv-marquee-track-left", "rowB")}
      </div>

      {zoomed && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={zoomed.alt}
          onClick={() => setZoomed(null)}
        >
          <div
            className="lp-modal-enter relative max-h-[92dvh] max-w-lg overflow-hidden rounded-2xl bg-white p-2 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              ref={closeBtnRef}
              type="button"
              onClick={() => setZoomed(null)}
              aria-label="Fechar prévia"
              className="absolute right-3 top-3 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-slate-900/90 text-white hover:bg-slate-900"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
            <img
              src={zoomed.image}
              alt={zoomed.alt}
              width={900}
              height={1200}
              className="max-h-[85dvh] w-auto rounded-xl object-contain"
            />
          </div>
        </div>
      )}
    </section>
  );
};

export default CarouselSection;
