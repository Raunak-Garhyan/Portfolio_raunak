import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { WORKS } from "../works.js";
import { rgb } from "../color.js";
import BentoModal from "../components/BentoModal.jsx";
import LiquidWidget from "../components/LiquidWidget.jsx";
import { cylindricalCarousel } from "../components/cylindricalCarousel.js";
import "../components/CylindricalCarousel.css";

const defaultColor = [20, 20, 20];
const carouselSizes = [100, 115, 130, 150];
const projectTitle = (work) => work.title || `Design project, slide ${work.slide}`;
const cards = JSON.stringify(WORKS.map((work) => ({
  src: work.src,
  title: projectTitle(work),
  description: work.kind || "",
  href: work.href,
  gallery: Boolean(work.set),
  color: work.color,
})));

function Chevron() {
  return (
    <svg className="icon" viewBox="0 0 9 15" aria-hidden="true">
      <path d="M1.41406 13.4141L7.41406 7.41406L1.41406 1.41406" />
    </svg>
  );
}

export default function DesignProjects() {
  const carousel = useRef(null);
  const explore = useRef(null);
  const exploreCursor = useRef(null);
  const galleryReturnFocus = useRef(null);
  const [initialIndex] = useState(() => Math.max(0, WORKS.findIndex(
    (work) => work.set && `#${work.id}` === window.location.hash
  )));
  const [active, setActive] = useState(initialIndex);
  const [reelReady, setReelReady] = useState(false);
  const [open, setOpen] = useState(() => {
    const work = WORKS[initialIndex];
    return work.set && `#${work.id}` === window.location.hash ? work : null;
  });
  const current = WORKS[active];
  const hasProjectAction = reelReady && Boolean(current.href || current.set);
  const closeProject = useCallback(() => {
    setOpen(null);
    (galleryReturnFocus.current ?? explore.current ?? carousel.current)?.focus({ preventScroll: true });
    galleryReturnFocus.current = null;
  }, []);

  useEffect(() => cylindricalCarousel(carousel.current, {
    initialIndex,
    exploreCursor: exploreCursor.current,
    onChange: setActive,
    onReady: setReelReady,
    onGalleryOpen(index) {
      galleryReturnFocus.current = carousel.current;
      setOpen(WORKS[index]);
    },
  }), [initialIndex]);

  useEffect(() => {
    const url = `${window.location.pathname}${window.location.search}${open ? `#${open.id}` : ""}`;
    window.history.replaceState(window.history.state, "", url);
  }, [open]);

  return (
    <>
      <section
        ref={carousel}
        data-cylindrical-carousel=""
        data-cards={cards}
        data-gallery-open={open ? "" : undefined}
        aria-labelledby="cylindrical-carousel-title"
        aria-roledescription="carousel"
        tabIndex={0}
      >
        <h1 className="accessible" id="cylindrical-carousel-title">Design Projects</h1>
        <div className="stage">
          <div className="ambient-glow" data-ambient-glow="" aria-hidden="true">
            <div className="ambient-source" data-ambient-source="" />
          </div>
          <canvas className="scene" data-canvas="" aria-hidden="true" />
          <div className="gesture" data-gesture="" aria-hidden="true" />
          <div className="reel-controls" data-reel-controls="">
            <div className="controls" data-has-action={hasProjectAction} role="group" aria-label="Carousel controls">
              <button type="button" className="trigger is-round" data-previous="" aria-label="Previous card">
                <Chevron />
              </button>
              <LiquidWidget className="project-action" kind="presence" active={hasProjectAction} presenceKey={hasProjectAction ? current.id : null}>
                <span className="presence-anchor" data-liquid-trigger="" aria-hidden="true" />
                <div className="panel presence-panel" data-liquid-panel="" hidden>
                  {current.href ? (
                    <a key={current.id} className="trigger is-round" href={current.href} target="_blank" rel="noopener noreferrer" aria-label={`Open ${current.title} website (new tab)`}>
                      <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M8 16 16 8M8 8h8v8" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </a>
                  ) : current.set && (
                    <button
                      key={current.id}
                      ref={explore}
                      type="button"
                      className="trigger is-round"
                      aria-label={`Open ${projectTitle(current)} gallery`}
                      onClick={() => setOpen(current)}
                    >
                      <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
                        <rect x="3.5" y="3.5" width="6" height="6" rx="0.75" />
                        <rect x="14.5" y="3.5" width="6" height="6" rx="0.75" />
                        <rect x="3.5" y="14.5" width="6" height="6" rx="0.75" />
                        <rect x="14.5" y="14.5" width="6" height="6" rx="0.75" />
                      </svg>
                    </button>
                  )}
                </div>
              </LiquidWidget>
              <button type="button" className="trigger is-round" data-next="" aria-label="Next card">
                <Chevron />
              </button>
            </div>
            <div className="size-options" data-size-options="">
              <LiquidWidget kind="listbox" placement="top">
                <button className="trigger is-field" type="button" data-liquid-trigger="" aria-haspopup="listbox"
                  aria-expanded="false" aria-controls="carousel-sizes" aria-labelledby="carousel-size-label carousel-size-value">
                  <span className="field-label" id="carousel-size-label">Size</span>
                  <span className="field-value" id="carousel-size-value" data-liquid-value="">150%</span>
                  <svg className="icon chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
                </button>
                <div className="panel" id="carousel-sizes" data-liquid-panel="" role="listbox" aria-label="Carousel size" hidden>
                  {carouselSizes.map((size) => (
                    <button key={size} className="item option" type="button" role="option" tabIndex={-1} aria-selected={size === 150}
                      data-size={size} data-label={`${size}%`} data-liquid-item="" data-liquid-close="">
                      <span>{size}%</span>
                      <svg className="icon check" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6 9 17l-5-5" /></svg>
                    </button>
                  ))}
                </div>
              </LiquidWidget>
            </div>
          </div>
          <p className="error" data-error="" role="status" hidden />
        </div>
        <p className="accessible" data-announcement="" aria-live="polite" aria-atomic="true" />
        <ul className="accessible" data-card-list="" />
      </section>
      {createPortal(
        <span ref={exploreCursor} className="explore-cursor" aria-hidden="true" hidden>
          <span className="explore-disc">Explore</span>
        </span>,
        document.body
      )}
      {open && (
        <BentoModal
          work={open}
          bg={rgb((open.color || defaultColor).map((channel) => Math.round(channel * 0.35)))}
          onClose={closeProject}
        />
      )}
    </>
  );
}
