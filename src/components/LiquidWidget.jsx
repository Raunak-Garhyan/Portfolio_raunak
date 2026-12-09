import { useLayoutEffect, useRef } from "react";
import { mountLiquid } from "./liquid.js";

export default function LiquidWidget({ kind, placement, align, className, active, presenceKey, children }) {
  const root = useRef(null);

  useLayoutEffect(() => mountLiquid(root.current), []);

  useLayoutEffect(() => {
    if (kind !== "presence") return;
    const liquid = root.current.liquid;
    if (active) liquid.open({ replay: true });
    else liquid.close();
  }, [active, kind, presenceKey]);

  return (
    <div ref={root} className={className} data-liquid="" data-liquid-widget="" data-liquid-kind={kind} data-placement={placement} data-align={align}>
      <svg className="blob" data-liquid-blob="" aria-hidden="true" focusable="false"><path /></svg>
      {children}
    </div>
  );
}
