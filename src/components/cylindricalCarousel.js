import * as THREE from "three";
import { gsap } from "gsap";
import { invert, isLight, rgb } from "../color.js";

const CARD_RADIUS = 20 / 1280;
const GALLERY_HOVER_SCALE = Math.sqrt(1.15);
const CONTROLS_CLEARANCE_PX = 12;

export function cylindricalCarousel(scope = document, { initialIndex = 0, exploreCursor, onChange, onReady, onGalleryOpen } = {}) {
  const root = scope.matches?.("[data-cylindrical-carousel]")
    ? scope
    : scope.querySelector("[data-cylindrical-carousel]");
  if (!root) return;
  root.carouselCleanup?.();

  const canvas = root.querySelector("[data-canvas]");
  const ambientGlow = root.querySelector("[data-ambient-glow]");
  const ambientSource = ambientGlow?.querySelector("[data-ambient-source]");
  const stage = canvas.parentElement;
  const sizeOptions = root.querySelector("[data-size-options]");
  const controls = root.querySelector("[data-reel-controls]");
  const gesture = root.querySelector("[data-gesture]");
  const exploreDisc = exploreCursor?.querySelector(".explore-disc");
  const announcement = root.querySelector("[data-announcement]");
  const cards = JSON.parse(root.dataset.cards || "[]");
  if (!cards.length) return;
  root.querySelector("[data-error]").hidden = true;
  const list = root.querySelector("[data-card-list]");
  list.replaceChildren(...cards.map(card => {
    const item = document.createElement("li");
    item.textContent = [card.title, card.description].filter(Boolean).join(". ").replaceAll("\n", " ");
    return item;
  }));

  const mobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)
    || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const curvature = mobile ? 0.852 : 0.705;
  const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
  const abort = new AbortController();
  const { signal } = abort;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 1000);
  const raycaster = new THREE.Raycaster();
  const pointerPosition = new THREE.Vector2();
  const localRay = new THREE.Ray();
  const inverseCardMatrix = new THREE.Matrix4();
  const cardPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1));
  const localPoint = new THREE.Vector3();
  camera.position.set(0, 0, 5);
  camera.lookAt(0, 0, 0);
  const viewHeight = 2 * Math.tan(THREE.MathUtils.degToRad(45) / 2) * 5;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  } catch (error) {
    root.querySelector("[data-error]").textContent = "The carousel could not start in this browser.";
    root.querySelector("[data-error]").hidden = false;
    console.warn("Unable to initialize the cylindrical carousel.", error);
    return;
  }
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(0x000000, 0);

  const target = new THREE.WebGLRenderTarget(1, 1, {
    type: THREE.HalfFloatType,
    depthBuffer: true,
    samples: mobile ? 0 : 2,
  });
  const distortion = new THREE.ShaderMaterial({
    uniforms: { image: { value: target.texture }, curvature: { value: 1 } },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D image;
      uniform float curvature;
      varying vec2 vUv;
      void main() {
        float edge = pow(abs(vUv.x - 0.5) * 2.0, 2.0);
        vec2 sampleUv = vUv;
        sampleUv.y = mix(vUv.y, (vUv.y - 0.5) * curvature + 0.5, edge);
        gl_FragColor = texture2D(image, sampleUv);
        #include <colorspace_fragment>
      }
    `,
    blending: THREE.NoBlending,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  });
  const finalScene = new THREE.Scene();
  const finalCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const finalPlane = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), distortion);
  finalPlane.frustumCulled = false;
  finalScene.add(finalPlane);
  const geometry = new THREE.PlaneGeometry(1, 1);
  const textures = [];
  const slides = [];
  const centers = [];
  const entrance = gsap.timeline({ paused: true });
  let width = 1;
  let cardHeightPx = 0;
  let viewWidth = viewHeight;
  let cycleWidth = 0;
  let offset = initialIndex;
  let targetOffset = offset;
  let pointer = null;
  let hoverPoint = null;
  let hoverIndex = -1;
  let explorePop = null;
  let dragX = 0;
  let dragY = 0;
  let dragged = false;
  let dragOffset = 0;
  let frame = 0;
  let lastTime = 0;
  let ready = false;
  let visible = false;
  let entranceStarted = false;
  let destroyed = false;
  let activeIndex = -1;
  const wrap = (value, length) => ((value % length) + length) % length;

  function layout() {
    const span = slides.length / cards.length * cycleWidth;
    const distance = distanceAt(offset);
    slides.forEach((slide, index) => {
      const center = centers[index % cards.length] + Math.floor(index / cards.length) * cycleWidth;
      slide.position.x = wrap(center - distance + span / 2, span) - span / 2;
    });
    const index = wrap(Math.round(targetOffset), cards.length);
    if (index !== activeIndex) {
      activeIndex = index;
      announcement.textContent = `${index + 1} of ${cards.length}: ${list.children[index].textContent}`;
      onChange?.(index);
    }
  }

  // Map fractional card positions to their actual spacing in the scene.
  function distanceAt(position) {
    const whole = Math.floor(position);
    const index = wrap(whole, cards.length);
    const start = centers[index];
    const end = centers[index + 1] ?? cycleWidth;
    return Math.floor(whole / cards.length) * cycleWidth + start + (position - whole) * (end - start);
  }

  function positionAt(distance) {
    const local = wrap(distance, cycleWidth);
    const index = centers.findLastIndex(center => center <= local);
    const start = centers[index];
    const end = centers[index + 1] ?? cycleWidth;
    return Math.floor(distance / cycleWidth) * cards.length + index + (local - start) / (end - start);
  }

  function populate(cardHeight) {
    const count = Math.max(1, Math.ceil((2 * viewWidth) / cycleWidth)) * cards.length;
    while (slides.length < count) {
      const { texture, aspect } = textures[slides.length % cards.length];
      const material = new THREE.MeshBasicMaterial({
        map: texture,
        transparent: true,
        toneMapped: false,
      });
      material.onBeforeCompile = (shader) => {
        shader.uniforms.cardAspect = { value: aspect };
        shader.fragmentShader = `uniform float cardAspect;\n${shader.fragmentShader}`.replace(
          "#include <alphamap_fragment>",
          `#include <alphamap_fragment>
          // The radius is proportional to the rendered card height.
          const float radius = ${CARD_RADIUS};
          vec2 cardSize = vec2(cardAspect, 1.0);
          vec2 corner = (abs(vMapUv - 0.5) - 0.5) * cardSize + radius;
          float edge = length(max(corner, 0.0)) - radius;
          // Feather the curve by one render pixel at any preview scale.
          float feather = max(fwidth(edge), 0.00001) * 0.5;
          diffuseColor.a *= 1.0 - smoothstep(-feather, feather, edge);`
        );
      };
      const slide = new THREE.Group();
      slide.add(new THREE.Mesh(geometry, material));
      scene.add(slide);
      slides.push(slide);
    }
    slides.forEach((slide, index) => {
      const { width } = textures[index % cards.length];
      slide.scale.set(width, cardHeight, 1);
    });
    layout();
  }

  function resize() {
    width = Math.max(1, canvas.clientWidth);
    if (ready) {
      resetAmbientGlow();
      const baselineHeight = parseFloat(getComputedStyle(stage, "::before").height);
      const widestAspect = Math.max(...textures.map(({ aspect }) => aspect));
      const maxCardWidth = Math.min(width * 0.98, 260 + width * 0.3);
      const baselineCardHeight = Math.min((baselineHeight - 136) * curvature, maxCardWidth / widestAspect);
      const scale = Number(sizeOptions.querySelector('[aria-selected="true"]').dataset.size) / 100;
      cardHeightPx = baselineCardHeight * scale;
      // The card is centered, so its lower half must leave room for both control rows.
      const controlsSpace = controls.offsetHeight + 2 * CONTROLS_CLEARANCE_PX;
      root.style.setProperty("--stage-min-height", `${Math.ceil(cardHeightPx / curvature + 2 * controlsSpace)}px`);
    }
    const height = Math.max(1, canvas.clientHeight);
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    viewWidth = viewHeight * width / height;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
    target.setSize(Math.round(width * ratio), Math.round(height * ratio));
    if (!ready) return;

    const cardHeight = cardHeightPx / height * viewHeight;
    const gap = Math.min(24, Math.max(12, width * 0.018)) * viewWidth / width;
    let nextEdge = 0;
    textures.forEach((entry, index) => {
      entry.width = cardHeight * entry.aspect;
      centers[index] = nextEdge + entry.width / 2;
      nextEdge += entry.width + gap;
    });
    cycleWidth = nextEdge;
    const firstCenter = centers[0];
    centers.forEach((center, index) => { centers[index] = center - firstCenter; });
    const edgeHeight = cardHeightPx / curvature;
    root.style.setProperty("--controls-top", `${height / 2 + edgeHeight / 2 + CONTROLS_CLEARANCE_PX}px`);
    populate(cardHeight);
  }

  function resetAmbientGlow() {
    delete root.dataset.ambientVisible;
  }

  function verticalWarp(x) {
    return 1 + x * x * (distortion.uniforms.curvature.value - 1);
  }

  function shapeAmbientGlow(index) {
    const halfWidth = cardHeightPx * textures[index].aspect / 2;
    const halfHeight = cardHeightPx / 2;
    const radius = Math.min(cardHeightPx * CARD_RADIUS, halfWidth);
    const yAt = (x, y) => y / verticalWarp(2 * x / width);
    const glowHeight = 2 * yAt(halfWidth, halfHeight);
    const top = [];

    // Trace the rounded top edge, then mirror it to get the bottom edge.
    for (let i = 0; i <= 8; i++) {
      const angle = i * Math.PI / 16;
      top.push([-halfWidth + radius - radius * Math.cos(angle), -halfHeight + radius - radius * Math.sin(angle)]);
    }
    for (let i = 1; i <= 32; i++) {
      top.push([(halfWidth - radius) * (i / 16 - 1), -halfHeight]);
    }
    for (let i = 1; i <= 8; i++) {
      const angle = i * Math.PI / 16;
      top.push([halfWidth - radius + radius * Math.sin(angle), -halfHeight + radius - radius * Math.cos(angle)]);
    }

    const points = [...top, ...[...top].reverse().map(([x, y]) => [x, -y])];
    const polygon = points.map(([x, y]) => `${(x + halfWidth).toFixed(2)}px ${(yAt(x, y) + glowHeight / 2).toFixed(2)}px`);
    ambientGlow.style.setProperty("--ambient-width", `${2 * halfWidth}px`);
    ambientGlow.style.setProperty("--ambient-height", `${glowHeight}px`);
    ambientSource.style.backgroundImage = `url(${JSON.stringify(cards[index].src)})`;
    ambientSource.style.clipPath = `polygon(${polygon.join(", ")})`;
  }

  function updateAmbientGlow() {
    if (!ambientSource) return;
    const moving = pointer !== null || entrance.isActive() || Math.abs(targetOffset - offset) > 0.001;
    if (moving || root.hasAttribute("data-gallery-open")) {
      resetAmbientGlow();
      return;
    }
    if (root.hasAttribute("data-ambient-visible")) return;

    const index = wrap(Math.round(offset), cards.length);
    shapeAmbientGlow(index);
    root.dataset.ambientVisible = "";
  }

  function render(time) {
    frame = 0;
    if (destroyed || !ready || !visible || document.hidden) return;
    const delta = Math.min(lastTime ? time - lastTime : 16.6667, 100);
    lastTime = time;
    offset += (targetOffset - offset) * (1 - Math.pow(1 - 0.102, delta / 16.6667));
    layout();
    updateAmbientGlow();
    renderer.setRenderTarget(target);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.render(finalScene, finalCamera);
    if (hoverPoint) updateHover(hoverPoint);
    frame = requestAnimationFrame(render);
  }

  function updateVisibility() {
    if (destroyed || !ready) return;
    if (visible && entranceStarted && !document.hidden) {
      entrance.play();
      if (!frame) {
        lastTime = 0;
        frame = requestAnimationFrame(render);
      }
    } else {
      resetAmbientGlow();
      entrance.pause();
      cancelAnimationFrame(frame);
      frame = 0;
    }
  }

  function step(direction) {
    if (!ready) return;
    resetAmbientGlow();
    targetOffset = Math.round(targetOffset) + direction;
  }

  function withinCard(x, y, aspect) {
    const cornerX = (Math.abs(x) - 0.5) * aspect + CARD_RADIUS;
    const cornerY = Math.abs(y) - 0.5 + CARD_RADIUS;
    return Math.hypot(Math.max(cornerX, 0), Math.max(cornerY, 0)) <= CARD_RADIUS;
  }

  function nearbyGallery() {
    let nearest = -1;
    let nearestDistance = Infinity;
    slides.forEach((slide, slideIndex) => {
      const index = slideIndex % cards.length;
      const mesh = slide.children[0];
      if (!cards[index].gallery || mesh.material.opacity === 0) return;

      inverseCardMatrix.copy(mesh.matrixWorld).invert();
      localRay.copy(raycaster.ray).applyMatrix4(inverseCardMatrix);
      if (!localRay.intersectPlane(cardPlane, localPoint)) return;

      const x = localPoint.x / GALLERY_HOVER_SCALE;
      const y = localPoint.y / GALLERY_HOVER_SCALE;
      const distance = x * x + y * y;
      if (distance < nearestDistance && withinCard(x, y, textures[index].aspect)) {
        nearest = index;
        nearestDistance = distance;
      }
    });
    return nearest;
  }

  function cardAt(point, rect, includeNearbyGallery = false) {
    if (!ready || !entranceStarted) return -1;
    const x = (point.clientX - rect.left) / rect.width * 2 - 1;
    const y = 1 - (point.clientY - rect.top) / rect.height * 2;
    if (Math.abs(x) > 1 || Math.abs(y) > 1) return -1;
    // Pick against the same vertically warped coordinates as the final render pass.
    raycaster.setFromCamera(pointerPosition.set(x, y * verticalWarp(x)), camera);
    const [hit] = raycaster.intersectObjects(slides, true);
    if (hit && hit.object.material.opacity > 0) {
      const index = slides.indexOf(hit.object.parent) % cards.length;
      if (withinCard(hit.uv.x - 0.5, hit.uv.y - 0.5, textures[index].aspect)) return index;
    }
    // A visible card always wins over another card's extended Explore area.
    return includeNearbyGallery ? nearbyGallery() : -1;
  }

  function stopExplorePop() {
    explorePop?.kill();
    explorePop = null;
  }

  function playExplorePop() {
    if (!exploreDisc) return;
    stopExplorePop();
    if (motionPreference.matches) {
      gsap.set(exploreDisc, { scale: 1, opacity: 1 });
      return;
    }
    explorePop = gsap.timeline()
      .fromTo(exploreDisc, { scale: 0.35, opacity: 0 }, { scale: 1.2, opacity: 1, duration: 0.22, ease: "power2.out" })
      .to(exploreDisc, { scale: 0.94, duration: 0.13, ease: "sine.inOut" })
      .to(exploreDisc, { scale: 1, duration: 0.13, ease: "sine.out" });
  }

  function updateHover(point) {
    const rect = canvas.getBoundingClientRect();
    const index = cardAt(point, rect, true);
    const card = cards[index];
    if (index !== hoverIndex) {
      hoverIndex = index;
      root.toggleAttribute("data-gallery-hover", Boolean(card?.gallery && exploreCursor));
      root.toggleAttribute("data-link-hover", Boolean(card?.href));
      if (exploreCursor) exploreCursor.hidden = !card?.gallery;
      if (card?.gallery && exploreCursor) {
        const fill = invert(card.color ?? [128, 128, 128]);
        exploreCursor.style.setProperty("--explore-fill", rgb(fill));
        exploreCursor.style.setProperty("--explore-text", isLight(fill) ? "#111" : "#fff");
        playExplorePop();
      } else stopExplorePop();
    }
    if (card?.gallery && exploreCursor) {
      exploreCursor.style.setProperty("--explore-x", `${point.clientX}px`);
      exploreCursor.style.setProperty("--explore-y", `${point.clientY}px`);
    }
  }

  function clearHover() {
    hoverPoint = null;
    hoverIndex = -1;
    stopExplorePop();
    if (exploreCursor) exploreCursor.hidden = true;
    delete root.dataset.galleryHover;
    delete root.dataset.linkHover;
  }

  function endDrag(event) {
    if (pointer !== event.pointerId) return;
    if (gesture.hasPointerCapture(pointer)) gesture.releasePointerCapture(pointer);
    pointer = null;
    delete root.dataset.dragging;
    targetOffset = Math.round(targetOffset);
  }

  root.querySelector("[data-next]").addEventListener("click", () => step(1), { signal });
  root.querySelector("[data-previous]").addEventListener("click", () => step(-1), { signal });
  sizeOptions.addEventListener("click", (event) => {
    if (event.target.closest("[data-size]")) resize();
  }, { signal });
  root.addEventListener("keydown", (event) => {
    if (sizeOptions.contains(event.target)) return;
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    const forward = event.key === "ArrowRight";
    if (event.target.closest(".project-action")) {
      root.querySelector(forward ? "[data-next]" : "[data-previous]").focus({ preventScroll: true });
    }
    step(forward ? 1 : -1);
  }, { signal });
  gesture.addEventListener("pointerdown", (event) => {
    if (!ready || pointer !== null || (event.button !== 0 && event.button !== -1)) return;
    pointer = event.pointerId;
    dragX = event.clientX;
    dragY = event.clientY;
    dragged = false;
    dragOffset = targetOffset;
    gesture.setPointerCapture(pointer);
    resetAmbientGlow();
    clearHover();
    root.dataset.dragging = "";
    root.focus({ preventScroll: true });
  }, { signal });
  function trackMouse(event) {
    if (pointer === null && event.pointerType === "mouse") {
      hoverPoint = { clientX: event.clientX, clientY: event.clientY };
      updateHover(hoverPoint);
    }
  }
  gesture.addEventListener("pointerenter", trackMouse, { signal });
  gesture.addEventListener("pointermove", (event) => {
    trackMouse(event);
    if (event.pointerId !== pointer) return;
    dragged ||= Math.hypot(event.clientX - dragX, event.clientY - dragY) >= 6;
    if (!dragged) return;
    const distance = (event.clientX - dragX) / width * viewWidth;
    targetOffset = positionAt(distanceAt(dragOffset) - distance);
  }, { signal });
  gesture.addEventListener("pointerup", (event) => {
    if (pointer !== event.pointerId) return;
    const tapped = !dragged && Math.hypot(event.clientX - dragX, event.clientY - dragY) < 6;
    const index = tapped ? cardAt(event, canvas.getBoundingClientRect(), event.pointerType === "mouse") : -1;
    const card = cards[index];
    endDrag(event);
    if (card?.gallery) onGalleryOpen?.(index);
    else if (card?.href) window.open(card.href, "_blank", "noopener,noreferrer");
    else trackMouse(event);
  }, { signal });
  gesture.addEventListener("pointercancel", endDrag, { signal });
  gesture.addEventListener("lostpointercapture", endDrag, { signal });
  gesture.addEventListener("pointerleave", clearHover, { signal });
  gesture.addEventListener("wheel", (event) => {
    if (!ready) return;
    const delta = event.shiftKey ? event.deltaY : event.deltaX;
    if (Math.abs(delta) <= Math.abs(event.shiftKey ? 0 : event.deltaY)) return;
    event.preventDefault();
    resetAmbientGlow();
    targetOffset = positionAt(distanceAt(targetOffset) + delta * 0.003);
  }, { signal, passive: false });

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(canvas);
  const visibilityObserver = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting && entry.intersectionRatio >= 0.01;
    updateVisibility();
  }, { threshold: 0.01 });
  visibilityObserver.observe(canvas);
  const entranceObserver = new IntersectionObserver(([entry]) => {
    if (entry.intersectionRatio < 0.5) return;
    entranceStarted = true;
    entranceObserver.disconnect();
    updateVisibility();
  }, { threshold: 0.5 });
  document.addEventListener("visibilitychange", updateVisibility, { signal });
  window.addEventListener("resize", resize, { signal, passive: true });

  async function initialize() {
    const images = await Promise.all(cards.map(({ src }) => new Promise((resolve, reject) => {
      const image = new Image();
      image.crossOrigin = "anonymous";
      image.decoding = "async";
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error("A carousel image could not load."));
      image.src = src;
    })));
    if (destroyed) return;
    images.forEach((image) => {
      const texture = new THREE.Texture(image);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.generateMipmaps = false;
      texture.minFilter = THREE.LinearFilter;
      texture.magFilter = THREE.LinearFilter;
      texture.needsUpdate = true;
      const aspect = image.naturalWidth / image.naturalHeight;
      textures.push({ texture, aspect });
    });
    ready = true;
    resize();
    if (motionPreference.matches) {
      distortion.uniforms.curvature.value = curvature;
      entranceStarted = true;
    } else {
      prepareEntrance();
      entranceObserver.observe(canvas);
    }
    root.dataset.ready = "";
    onReady?.(true);
    updateVisibility();
  }

  function prepareEntrance() {
    const entered = new Set();
    const center = distanceAt(initialIndex);
    const left = Math.floor(positionAt(center - viewWidth / 2)) - initialIndex;
    const right = Math.ceil(positionAt(center + viewWidth / 2)) - initialIndex;
    for (let position = left; position <= right; position++) {
      const index = wrap(initialIndex + position, slides.length);
      if (entered.has(index)) continue;
      entered.add(index);
      const mesh = slides[index].children[0];
      const at = Math.abs(position) * 0.1;
      entrance.fromTo(mesh.position, { y: mobile ? -0.65 : -0.85 }, { y: 0, duration: 1.24, ease: "power4.out" }, at);
      entrance.fromTo(mesh.scale, { x: 0.75, y: 0.85 }, { x: 1, y: 1, duration: 0.76, ease: "power3.out" }, at);
      entrance.fromTo(mesh.material, { opacity: 0 }, { opacity: 1, duration: 0.76, ease: "power2.out" }, at);
    }
    entrance.to(distortion.uniforms.curvature, { value: curvature, duration: 1.48, ease: "expo.out" }, 0);
  }

  function cleanup() {
    if (destroyed) return;
    destroyed = true;
    abort.abort();
    cancelAnimationFrame(frame);
    entrance.kill();
    resizeObserver.disconnect();
    visibilityObserver.disconnect();
    entranceObserver.disconnect();
    slides.forEach((slide) => slide.children[0].material.dispose());
    textures.forEach(({ texture }) => texture.dispose());
    geometry.dispose();
    finalPlane.geometry.dispose();
    distortion.dispose();
    target.dispose();
    renderer.dispose();
    if (!canvas.isConnected) renderer.forceContextLoss();
    delete root.dataset.ready;
    delete root.dataset.dragging;
    resetAmbientGlow();
    clearHover();
    root.style.removeProperty("--stage-min-height");
    delete root.carouselCleanup;
  }

  root.carouselCleanup = cleanup;
  window.addEventListener("pagehide", (event) => {
    if (!event.persisted) cleanup();
  }, { signal });
  initialize().catch(error => {
    if (destroyed) return;
    cleanup();
    root.querySelector("[data-error]").textContent = "The carousel's content could not load.";
    root.querySelector("[data-error]").hidden = false;
    console.warn("Unable to prepare the cylindrical carousel.", error);
  });
  return cleanup;
}
