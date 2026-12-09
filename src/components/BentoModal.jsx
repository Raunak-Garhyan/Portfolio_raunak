import { useCallback, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import HiResImg from "./HiResImg.jsx";

// Full screen grid of every image in a multi-page project, with a Go Back button.
// Images keep their original shape and full resolution: nothing is cropped.
export default function BentoModal({ work, bg, onClose }) {
  const modalRef = useRef(null);
  const backRef = useRef(null);

  const requestClose = useCallback(() => {
    const modal = modalRef.current;
    if (!modal || modal.hasAttribute("data-closing")) return;
    modal.dataset.closing = "";

    const entrance = modal.getAnimations?.().find(({ animationName }) => animationName === "modalIn");
    if (!entrance || !entrance.currentTime) {
      onClose();
      return;
    }

    // Reversing the entrance also works if the gallery is closed mid-animation.
    entrance.reverse();
    const finish = () => { if (modal.isConnected) onClose(); };
    entrance.finished.then(finish, finish);
  }, [onClose]);

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && requestClose();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    backRef.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [requestClose]);

  // Rendered into <body> so no animated parent can trap it under the navbar.
  return createPortal(
    <div ref={modalRef} className="bento-modal" data-liquid role="dialog" aria-modal="true" aria-label={work.title} style={{ "--modal-bg": bg }}>
      <div className="bento-head">
        <button ref={backRef} type="button" className="go-back trigger is-pill" onClick={requestClose}>
          <span aria-hidden="true">←</span> <span>Go Back</span>
        </button>
        <div className="bento-title">
          {work.kind && <span className="eyebrow light">{work.kind}</span>}
          <h2>{work.title}</h2>
        </div>
      </div>
      {work.blurb && <p className="bento-blurb">{work.blurb}</p>}
      <div className="bento-grid">
        {work.set.map((it, i) => (
          <figure key={i} className={`bento-item ${i === 0 ? "lead-item" : ""}`} style={{ animationDelay: `${i * 70}ms` }}>
            {it.video ? (
              <video src={it.video} poster={it.poster} autoPlay muted loop playsInline controls />
            ) : (
              <a href={it.full} target="_blank" rel="noopener noreferrer" aria-label="Open full size image">
                <HiResImg src={it.src} full={it.full} alt={`${work.title} ${i + 1}`} />
              </a>
            )}
          </figure>
        ))}
      </div>
    </div>,
    document.body
  );
}
