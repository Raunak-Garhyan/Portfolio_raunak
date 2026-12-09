// Details Liquid UI 2.0 spring, contour and interaction implementation.
export function mountLiquid(scope = document) {
  const SUB_DT = 1 / 120;
  const MAX_FRAME_DT = 1 / 30;
  const WALK_STEP = 4;
  const MAX_WALK_STEPS = 900;
  const PATH_POINTS = 96;
  const BLOB_PADDING = 44;
  const VIEWPORT_PADDING = 20;

  const clamp = (value, min = 0, max = 1) =>
    Math.min(max, Math.max(min, value));
  const clampRange = (value, min, max) =>
    Math.min(Math.max(value, min), Math.max(min, max));
  const format = (value) => Number(value.toFixed(2));

  function sdRoundRect(px, py, cx, cy, hw, hh, r) {
    const w = Math.max(0.01, hw);
    const h = Math.max(0.01, hh);
    const safeR = clamp(r, 0, Math.min(w, h));
    const qx = Math.abs(px - cx) - w + safeR;
    const qy = Math.abs(py - cy) - h + safeR;
    return (
      Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) +
      Math.min(Math.max(qx, qy), 0) -
      safeR
    );
  }

  function smin(a, b, k) {
    if (k <= 0) return Math.min(a, b);
    const h = Math.max(k - Math.abs(a - b), 0) / k;
    return Math.min(a, b) - (h * h * h * k) / 6;
  }

  // Walks the zero contour of `field` starting from the boundary found to the
  // right of the seed, then smooths and decimates the points.
  function traceOutline(field, seedX, seedY, maxRay) {
    let inside = 0;
    let outside = -1;
    for (let i = 1; i <= 48; i += 1) {
      const distance = (i / 48) * maxRay;
      if (field(seedX + distance, seedY) >= 0) {
        outside = distance;
        break;
      }
      inside = distance;
    }
    if (outside < 0) outside = maxRay;
    for (let i = 0; i < 12; i += 1) {
      const mid = (inside + outside) / 2;
      if (field(seedX + mid, seedY) < 0) inside = mid;
      else outside = mid;
    }

    const startX = seedX + (inside + outside) / 2;
    const startY = seedY;
    const closeDistance = WALK_STEP * WALK_STEP * 1.44;
    const points = [];
    let x = startX;
    let y = startY;

    for (let i = 0; i < MAX_WALK_STEPS; i += 1) {
      let gx = field(x + 0.5, y) - field(x - 0.5, y);
      let gy = field(x, y + 0.5) - field(x, y - 0.5);
      const length = Math.hypot(gx, gy) || 1;
      x += (-gy / length) * WALK_STEP;
      y += (gx / length) * WALK_STEP;

      for (let j = 0; j < 2; j += 1) {
        const distance = field(x, y);
        if (Math.abs(distance) < 0.05) break;
        gx = field(x + 0.5, y) - field(x - 0.5, y);
        gy = field(x, y + 0.5) - field(x, y - 0.5);
        const squared = gx * gx + gy * gy;
        if (squared < 1e-9) break;
        x -= (distance * gx) / squared;
        y -= (distance * gy) / squared;
      }

      points.push({ x, y });

      if (i > 4) {
        const dx = x - startX;
        const dy = y - startY;
        if (dx * dx + dy * dy < closeDistance) break;
      }
    }

    const count = points.length;
    if (count < 5) return points;

    const smoothed = points.map((point, index) => {
      const previous = points[(index - 1 + count) % count];
      const next = points[(index + 1) % count];
      return {
        x: point.x * 0.5 + (previous.x + next.x) * 0.25,
        y: point.y * 0.5 + (previous.y + next.y) * 0.25,
      };
    });
    const stride = Math.max(1, Math.round(count / PATH_POINTS));
    if (stride === 1) return smoothed;

    const decimated = [];
    for (let i = 0; i < count; i += stride) decimated.push(smoothed[i]);
    return decimated;
  }

  function buildPath(points, dx, dy) {
    const length = points.length;
    if (!length) return "";
    let path = `M ${format(points[0].x + dx)} ${format(points[0].y + dy)}`;

    for (let index = 0; index < length; index += 1) {
      const previous = points[(index - 1 + length) % length];
      const current = points[index];
      const next = points[(index + 1) % length];
      const afterNext = points[(index + 2) % length];
      const cp1x = current.x + (next.x - previous.x) / 6;
      const cp1y = current.y + (next.y - previous.y) / 6;
      const cp2x = next.x - (afterNext.x - current.x) / 6;
      const cp2y = next.y - (afterNext.y - current.y) / 6;

      path += ` C ${format(cp1x + dx)} ${format(cp1y + dy)} ${format(cp2x + dx)} ${format(cp2y + dy)} ${format(next.x + dx)} ${format(next.y + dy)}`;
    }

    return `${path} Z`;
  }

  // Semi-implicit spring set. Each key has stiffness k, damping c and the
  // distance/speed under which it counts as settled.
  function createSprings(spec) {
    const keys = Object.keys(spec);
    const value = {};
    const velocity = {};
    const target = {};
    keys.forEach((key) => {
      value[key] = spec[key].value ?? 0;
      target[key] = value[key];
      velocity[key] = 0;
    });

    return {
      value,
      set(next) {
        for (const key in next) {
          if (key in target) target[key] = next[key];
        }
      },
      snap() {
        keys.forEach((key) => {
          value[key] = target[key];
          velocity[key] = 0;
        });
      },
      step(h) {
        keys.forEach((key) => {
          const { k, c } = spec[key];
          velocity[key] += (k * (target[key] - value[key]) - c * velocity[key]) * h;
          value[key] += velocity[key] * h;
        });
      },
      atRest() {
        return keys.every((key) => {
          const { dist = 0.1, speed = 1 } = spec[key];
          return (
            Math.abs(target[key] - value[key]) < dist &&
            Math.abs(velocity[key]) < speed
          );
        });
      },
    };
  }

  // Liquid Popover's original tuning.
  const rectSpring = (k, c) => ({ k, c, dist: 0.1, speed: 1 });
  const unitSpring = (k, c) => ({ k, c, dist: 0.002, speed: 0.02 });

  const SPRINGS = {
    cx: rectSpring(400, 28),
    cy: rectSpring(400, 28),
    hw: rectSpring(240, 22),
    hh: rectSpring(400, 28),
    r: rectSpring(400, 28),
    shape: unitSpring(160, 25),
  };

  // The original's mid-morph roundness: the travelling rect swells toward a
  // pill, then resolves to the panel radius over the second half.
  function morphRadius(progress, radius, hw, hh) {
    const maxR = Math.max(0, Math.min(hw, hh));
    const baseR = clamp(radius, 0, maxR);
    const resolve = clamp((progress - 0.3) / 0.55);
    const ease = resolve * resolve * (3 - 2 * resolve);
    const extra = Math.sin(Math.PI * clamp(progress)) * (1 - ease);
    return baseR + (maxR - baseR) * extra;
  }

  function offsetWithin(element, ancestor) {
    let x = 0;
    let y = 0;
    let node = element;
    while (node && node !== ancestor) {
      x += node.offsetLeft;
      y += node.offsetTop;
      node = node.offsetParent;
    }
    return { x, y };
  }

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  function mount(root) {
    if (root.liquid) return;
    const trigger = root.querySelector("[data-liquid-trigger]");
    const panel = root.querySelector("[data-liquid-panel]");
    const blob = root.querySelector("[data-liquid-blob]");
    const blobPath = blob?.querySelector("path");
    if (!trigger || !panel || !blobPath) return;

    const kind = root.dataset.liquidKind || "menu";
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    const listeners = new AbortController();
    const on = (target, type, handler, options = {}) =>
      target.addEventListener(type, handler, {
        ...options,
        signal: listeners.signal,
      });

    const managesLabel =
      trigger.hasAttribute("data-open-label") ||
      trigger.hasAttribute("data-close-label");
    const openLabel =
      trigger.dataset.openLabel || trigger.getAttribute("aria-label") || "";
    const closeLabel = trigger.dataset.closeLabel || openLabel;

    const springs = createSprings(SPRINGS);
    let geometry = null;
    let frame = 0;
    let resizeFrame = 0;
    let lastTime = 0;
    let hovered = null;
    let hoverCanSlide = false;
    let hoverTimer = 0;
    let labelTimer = 0;

    const isOpen = () => root.classList.contains("is-open");
    const isClosing = () => root.classList.contains("is-closing");
    const isVisible = () => root.getClientRects().length > 0;

    function measurePanel() {
      if (!panel.hidden) {
        return { width: panel.offsetWidth, height: panel.offsetHeight };
      }
      panel.classList.add("is-measuring");
      panel.hidden = false;
      const size = { width: panel.offsetWidth, height: panel.offsetHeight };
      panel.hidden = true;
      panel.classList.remove("is-measuring");
      return size;
    }

    function readRadius(element, width, height) {
      const raw = getComputedStyle(element).borderTopLeftRadius.split(" ")[0];
      const parsed = Number.parseFloat(raw);
      let radius = 0;
      if (Number.isFinite(parsed)) {
        radius = raw.trim().endsWith("%")
          ? (parsed / 100) * Math.min(width, height)
          : parsed;
      }
      return clamp(radius, 0, Math.min(width, height) / 2);
    }

    function measure() {
      const placement = root.dataset.placement === "bottom" ? "bottom" : "top";
      const align = ["start", "end"].includes(root.dataset.align)
        ? root.dataset.align
        : "center";

      const gap = 12;

      const rootBounds = root.getBoundingClientRect();
      const triggerBounds = trigger.getBoundingClientRect();
      // Layout size, so a pressed or swelling trigger does not skew it.
      const width = trigger.offsetWidth || triggerBounds.width;
      const height = trigger.offsetHeight || triggerBounds.height;
      const left =
        triggerBounds.left + triggerBounds.width / 2 - rootBounds.left - width / 2;
      const top =
        triggerBounds.top + triggerBounds.height / 2 - rootBounds.top - height / 2;
      const t = { left, top, width, height, right: left + width, bottom: top + height };

      panel.style.setProperty("--trigger-match", `${width}px`);
      const size = measurePanel();
      let panelLeft = t.left + (width - size.width) / 2;
      if (align === "start") panelLeft = t.left;
      if (align === "end") panelLeft = t.right - size.width;
      let panelTop = placement === "bottom" ? t.bottom + gap : t.top - gap - size.height;
      if (kind === "presence") panelTop = t.top + (height - size.height) / 2;

      panelLeft = clampRange(
        panelLeft,
        VIEWPORT_PADDING - rootBounds.left,
        window.innerWidth - VIEWPORT_PADDING - rootBounds.left - size.width,
      );
      if (kind !== "presence") {
        panelTop = clampRange(
          panelTop,
          VIEWPORT_PADDING - rootBounds.top,
          window.innerHeight - VIEWPORT_PADDING - rootBounds.top - size.height,
        );
      }

      const p = {
        left: panelLeft,
        top: panelTop,
        width: size.width,
        height: size.height,
        right: panelLeft + size.width,
        bottom: panelTop + size.height,
      };

      const boxLeft = Math.min(t.left, p.left) - BLOB_PADDING;
      const boxTop = Math.min(t.top, p.top) - BLOB_PADDING;
      const boxRight = Math.max(t.right, p.right) + BLOB_PADDING;
      const boxBottom = Math.max(t.bottom, p.bottom) + BLOB_PADDING;

      geometry = {
        placement,
        neckK: Math.max(8, Math.min(width, height) * 0.8),
        trigger: {
          ...t,
          cx: t.left + width / 2,
          cy: t.top + height / 2,
          hw: width / 2,
          hh: height / 2,
          r: readRadius(trigger, width, height),
        },
        panel: {
          ...p,
          cx: p.left + p.width / 2,
          cy: p.top + p.height / 2,
          hw: p.width / 2,
          hh: p.height / 2,
          r: readRadius(panel, p.width, p.height),
        },
        box: {
          left: boxLeft,
          top: boxTop,
          width: Math.ceil(boxRight - boxLeft),
          height: Math.ceil(boxBottom - boxTop),
        },
      };

      blob.setAttribute(
        "viewBox",
        `0 0 ${geometry.box.width} ${geometry.box.height}`,
      );
      blob.style.left = `${boxLeft}px`;
      blob.style.top = `${boxTop}px`;
      blob.style.width = `${geometry.box.width}px`;
      blob.style.height = `${geometry.box.height}px`;
      panel.style.left = `${p.left}px`;
      panel.style.top = `${p.top}px`;
    }

    function setTarget(open) {
      const { cx, cy, hw, hh, r } = open ? geometry.panel : geometry.trigger;
      springs.set({ cx, cy, hw, hh, r, shape: open ? 1 : 0 });
    }

    function render() {
      const s = springs.value;
      const t = geometry.trigger;
      const p = clamp(s.shape);
      const neck = geometry.neckK * 4 * p * (1 - p);
      const radius = morphRadius(p, s.r, s.hw, s.hh);
      const field = (x, y) => smin(
        sdRoundRect(x, y, t.cx, t.cy, t.hw, t.hh, t.r),
        sdRoundRect(x, y, s.cx, s.cy, s.hw, s.hh, radius),
        neck,
      );
      const { box, panel: bounds } = geometry;
      const points = traceOutline(field, s.cx, s.cy, Math.hypot(box.width, box.height) + WALK_STEP);
      blobPath.setAttribute("d", buildPath(points, -box.left, -box.top));
      panel.style.clipPath = `path("${buildPath(points, -bounds.left, -bounds.top)}")`;
    }

    function tick(now) {
      frame = 0;
      const dt = Math.min((now - lastTime) / 1000, MAX_FRAME_DT) || SUB_DT;
      lastTime = now;
      const steps = Math.max(1, Math.ceil(dt / SUB_DT));
      const h = dt / steps;

      for (let i = 0; i < steps; i += 1) springs.step(h);

      if (springs.atRest()) {
        springs.snap();
        render();
        if (!isOpen() && isClosing()) finishClose();
        return;
      }

      render();
      frame = window.requestAnimationFrame(tick);
    }

    function kick() {
      if (reduceMotion.matches) {
        window.cancelAnimationFrame(frame);
        frame = 0;
        springs.snap();
        render();
        if (isClosing()) finishClose();
        return;
      }
      if (frame) return;
      lastTime = performance.now();
      frame = window.requestAnimationFrame(tick);
    }

    function setPanelHidden(hidden) {
      panel.hidden = hidden;
      panel.inert = hidden;
    }

    function setTriggerOpen(open) {
      if (kind !== "tooltip" && kind !== "presence") {
        trigger.setAttribute("aria-expanded", open ? "true" : "false");
      }
      if (managesLabel) {
        trigger.setAttribute("aria-label", open ? closeLabel : openLabel);
      }
    }

    function reveal(state) {
      if (state === "in") {
        const children = [...panel.children];
        const opensBelow = geometry.placement === "bottom";
        children.forEach((child, index) => {
          const farRank = opensBelow ? children.length - index : index + 1;
          const nearRank = opensBelow ? index + 1 : children.length - index;
          child.style.setProperty("--in-delay", `${8 + Math.min(farRank, 8) * 12}ms`);
          child.style.setProperty("--out-delay", `${Math.min(nearRank, 8) * 16}ms`);
        });
      }
      root.dataset.content = state;
    }

    function finishClose() {
      root.classList.remove("is-closing");
      delete root.dataset.content;
      setPanelHidden(true);
    }

    function navTargets() {
      return [...panel.querySelectorAll("[data-liquid-item]")].filter(
        (item) => !item.hidden && !item.disabled && item.getClientRects().length,
      );
    }

    function focusInside(which) {
      if (!which) return;
      const items = navTargets();
      let item;
      if (which === "initial") {
        item = items.find((option) => option.getAttribute("aria-selected") === "true") || items[0];
      } else {
        item = which === "last" ? items[items.length - 1] : items[0];
      }
      item?.focus({ preventScroll: true });
    }

    function moveFocus(direction) {
      const items = navTargets();
      const index = items.indexOf(document.activeElement);
      if (index < 0) return focusInside(direction > 0 ? "first" : "last");
      items[(index + direction + items.length) % items.length].focus({ preventScroll: true });
    }

    function hoverRect(item) {
      const { x, y } = offsetWithin(item, panel);
      return {
        x,
        y,
        width: item.offsetWidth,
        height: item.offsetHeight,
        radius: getComputedStyle(item).borderTopLeftRadius,
      };
    }

    function placeHover(item) {
      hovered = item;
      const rect = hoverRect(item);
      panel.style.setProperty("--hover-x", `${rect.x}px`);
      panel.style.setProperty("--hover-y", `${rect.y}px`);
      panel.style.setProperty("--hover-w", `${rect.width}px`);
      panel.style.setProperty("--hover-h", `${rect.height}px`);
      panel.style.setProperty("--hover-r", rect.radius);
    }

    function snapHover(item) {
      panel.classList.add("is-hover-instant");
      placeHover(item);
      panel.offsetHeight;
      panel.classList.remove("is-hover-instant");
    }

    function activateHover(item) {
      if (item === hovered) return;
      if (hoverCanSlide) {
        placeHover(item);
      } else {
        panel.classList.remove("is-hover-visible");
        snapHover(item);
      }
      panel.classList.add("is-hover-visible");
      hoverCanSlide = true;
    }

    function resetHover() {
      hoverCanSlide = false;
      hovered = null;
      panel.classList.remove("is-hover-instant", "is-hover-visible");
    }

    function open({ focus = null, replay = false } = {}) {
      window.clearTimeout(hoverTimer);
      const alreadyOpen = isOpen();
      if (alreadyOpen && !(kind === "presence" && replay)) {
        focusInside(focus);
        return;
      }

      root.classList.remove("is-closing");
      measure();

      if (!frame || alreadyOpen) {
        setTarget(false);
        springs.snap();
        render();
      }

      setPanelHidden(false);
      root.classList.add("is-open");
      setTriggerOpen(true);

      setTarget(true);
      reveal("in");
      kick();
      focusInside(focus);
    }

    function close({ restoreFocus = false, instant = false } = {}) {
      window.clearTimeout(hoverTimer);
      if (!isOpen() && !(instant && isClosing())) return;
      resetHover();
      root.classList.remove("is-open");
      root.classList.add("is-closing");
      setTriggerOpen(false);
      if (restoreFocus) trigger.focus({ preventScroll: true });
      panel.inert = true;
      reveal("out");
      setTarget(false);

      if (instant) {
        window.cancelAnimationFrame(frame);
        frame = 0;
        springs.snap();
        render();
        finishClose();
      } else {
        kick();
      }
    }

    function refresh(animate = false) {
      if (!isVisible()) return;
      measure();
      setTarget(isOpen());
      if (animate && (isOpen() || isClosing())) kick();
      else if (!frame) {
        springs.snap();
        render();
      }
      if (hovered?.isConnected) snapHover(hovered);
    }

    function destroy() {
      listeners.abort();
      window.cancelAnimationFrame(frame);
      window.cancelAnimationFrame(resizeFrame);
      window.clearTimeout(hoverTimer);
      window.clearTimeout(labelTimer);
      resetHover();
      root.classList.remove("is-open");
      setTriggerOpen(false);
      finishClose();
      blobPath.removeAttribute("d");
      delete root.liquid;
    }

    if (kind === "tooltip") {
      const schedule = (action, delay) => {
        window.clearTimeout(hoverTimer);
        hoverTimer = window.setTimeout(action, delay);
      };
      on(trigger, "pointerenter", (event) => {
        if (event.pointerType !== "touch") schedule(() => open(), 60);
      });
      on(trigger, "pointerleave", () => schedule(() => close(), 90));
      on(trigger, "focus", () => {
        if (trigger.matches(":focus-visible")) open();
      });
      on(trigger, "blur", () => close());

      const text = panel.querySelector("[data-tip-text]");
      const label = text?.dataset.label || text?.textContent;
      if (text) text.dataset.label = label;
      on(trigger, "click", async () => {
        open();
        if (!text) return;
        if (root.dataset.tipAction === "toggle") {
          const pressed = trigger.getAttribute("aria-pressed") !== "true";
          trigger.setAttribute("aria-pressed", String(pressed));
          text.textContent = pressed ? text.dataset.doneLabel : label;
        } else if (root.dataset.tipAction === "copy") {
          let message;
          try {
            await navigator.clipboard.writeText(window.location.href);
            message = text.dataset.doneLabel;
          } catch {
            message = "Couldn’t copy link";
          }
          if (listeners.signal.aborted) return;
          text.textContent = message;
          window.clearTimeout(labelTimer);
          labelTimer = window.setTimeout(() => {
            text.textContent = label;
            refresh(true);
          }, 1400);
        }
        refresh(true);
      });
      listeners.signal.addEventListener("abort", () => {
        if (text && root.dataset.tipAction === "copy") text.textContent = label;
      }, { once: true });
    } else if (kind !== "presence") {
      on(trigger, "click", (event) => {
        if (isOpen()) close();
        else open({ focus: event.detail === 0 ? "initial" : null });
      });
      on(trigger, "keydown", (event) => {
        if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
        event.preventDefault();
        open({
          focus:
            event.key === "ArrowUp"
              ? "last"
              : kind === "menu"
                ? "first"
                : "initial",
        });
      });
    }

    // Hover highlight
    if (finePointer.matches) {
      on(panel, "pointerover", (event) => {
        if (!isOpen() || !(event.target instanceof Element)) return;
        const item = event.target.closest("[data-liquid-item]");
        if (item && panel.contains(item)) activateHover(item);
      });
      on(panel, "pointerleave", () => resetHover());
    }

    on(panel, "mousedown", (event) => {
      if (event.target instanceof Element && !event.target.closest("input, textarea, select")) {
        event.preventDefault();
      }
    });

    on(panel, "click", (event) => {
      const item = event.target instanceof Element && event.target.closest("[data-liquid-close]");
      if (!item || !panel.contains(item)) return;
      if (item.matches('[role="option"]')) {
        panel.querySelectorAll('[role="option"]').forEach((option) => {
          option.setAttribute("aria-selected", String(option === item));
        });
        const value = root.querySelector("[data-liquid-value]");
        if (value) value.textContent = item.dataset.label || item.textContent.trim();
        root.querySelector("[data-swatch-value]")?.style.setProperty("--swatch", item.style.getPropertyValue("--swatch"));
      } else if (item.hasAttribute("data-emoji")) {
        const picked = trigger.querySelector("[data-picked]");
        const same = trigger.dataset.picked === item.dataset.emoji;
        if (same) delete trigger.dataset.picked;
        else trigger.dataset.picked = item.dataset.emoji;
        if (picked) picked.textContent = same ? "" : item.dataset.emoji;
        trigger.setAttribute("aria-label", same ? "Add reaction" : `Reaction: ${item.getAttribute("aria-label")}`);
      }
      close({ restoreFocus: true });
    });

    on(panel, "keydown", (event) => {
      if (kind === "grid" && event.key.startsWith("Arrow")) {
        const columns = Number(panel.dataset.columns) || 5;
        const steps = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -columns, ArrowDown: columns };
        const items = navTargets();
        const index = items.indexOf(document.activeElement);
        if (index < 0 || !(event.key in steps)) return;
        event.preventDefault();
        items[clamp(index + steps[event.key], 0, items.length - 1)].focus({ preventScroll: true });
        return;
      }
      const horizontal = panel.dataset.orientation === "horizontal";
      const previousKey = horizontal ? "ArrowLeft" : "ArrowUp";
      const nextKey = horizontal ? "ArrowRight" : "ArrowDown";
      if (event.key === previousKey || event.key === nextKey) {
        event.preventDefault();
        moveFocus(event.key === previousKey ? -1 : 1);
        return;
      }
      if (event.key === "Home" || event.key === "End") {
        event.preventDefault();
        focusInside(event.key === "End" ? "last" : "first");
      }
    });

    on(root, "focusout", (event) => {
      if (!isOpen() || kind === "tooltip" || kind === "presence") return;
      const next = event.relatedTarget;
      if (next instanceof Node && root.contains(next)) return;
      close();
    });

    on(document, "pointerdown", (event) => {
      if (!isOpen() || kind === "presence" || !(event.target instanceof Node)) return;
      if (!root.contains(event.target)) close();
    });

    on(document, "keydown", (event) => {
      if (event.key !== "Escape" || !isOpen() || kind === "presence") return;
      event.preventDefault();
      close({ restoreFocus: root.contains(document.activeElement) });
    });

    const queueRefresh = () => {
      if (resizeFrame || listeners.signal.aborted) return;
      resizeFrame = window.requestAnimationFrame(() => {
        resizeFrame = 0;
        refresh();
      });
    };
    on(window, "resize", queueRefresh, { passive: true });
    document.fonts?.ready.then(queueRefresh);

    setPanelHidden(true);
    setTriggerOpen(false);

    root.liquid = { open, close, refresh, destroy };
    refresh();
    return destroy;
  }

  const roots = scope.matches?.("[data-liquid-widget]") ? [scope] : scope.querySelectorAll("[data-liquid-widget]");
  const cleanups = Array.from(roots, mount).filter(Boolean);
  return () => cleanups.splice(0).forEach((destroy) => destroy());
}
