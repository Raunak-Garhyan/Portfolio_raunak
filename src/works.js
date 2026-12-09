import { CONTOUR, LITGRADES } from "./pages.js";

// `set` opens a project gallery. `href` opens the project's website.
// `color` is the hero image's average color, used for the Explore cursor and project gallery.
// Each gallery image has a quick preview (/work/thumb) and the original at its full
// Drive resolution (/work/full), which replaces the preview as soon as it has loaded. Nothing is cropped.
// Titles come from the brief; descriptions and subtitles from the text on Raunak's own slides.
// Slides 8, 9, 19 and 20 have no name anywhere in the brief or on the images, so they are left
// untitled on purpose. Fill in `title` when Raunak sends the names. Slide 10's name is the
// wordmark printed on the logo itself.
const w = (f) => `/work/${f}`;
const t = (f) => `/work/thumb/${f}`; // quick 1280px preview, shown first
const full = (f) => `/work/full/${f}`; // original resolution, swapped in once loaded

export const WORKS = [
  {
    id: "allways", color: [120, 111, 101], slide: 3, title: "ALLWAYS", kind: "A park to wander, discover, & connect", src: t("allways-hero.jpg"), full: full("allways-hero.jpg"),
    blurb: "Rather than dividing the park into fixed zones, I imagined it as a series of connected centers. Each center takes a different shape depending on what the community wants to do there. The idea is that the park does not decide how a space should be used. The community helps shape what it becomes.",
    set: [
      { src: t("allways-hero.jpg"), full: full("allways-hero.jpg") },
      { src: t("allways-2.jpg"), full: full("allways-2.jpg") },
      { src: t("allways-3.jpg"), full: full("allways-3.jpg") },
      { src: t("allways-4.jpg"), full: full("allways-4.jpg") },
      { src: t("allways-5.jpg"), full: full("allways-5.jpg") },
    ],
  },
  {
    id: "glubi", color: [214, 188, 175], slide: 6, title: "glubi", kind: "CGM comfort accessories", src: t("glubi-hero.jpg"), full: full("glubi-hero.jpg"),
    blurb: "Glubi is a child-friendly add-on that fits onto Continuous Glucose Monitoring (CGM) applicators, designed to reduce pain, needle fear and anxiety during sensor application. It combines playful silicone animal moulds for distraction with Gate Control Therapy using cooling and vibration to reduce the sensation of pain before the CGM is applied.",
    set: [
      { src: t("glubi-hero.jpg"), full: full("glubi-hero.jpg") },
      { src: t("glubi-2.jpg"), full: full("glubi-2.jpg") },
      { src: t("glubi-3.jpg"), full: full("glubi-3.jpg") },
      { src: t("glubi-4.jpg"), full: full("glubi-4.jpg") },
      { src: t("glubi-5.jpg"), full: full("glubi-5.jpg") },
    ],
  },
  { id: "s8", color: [114, 118, 125], slide: 8, title: "", kind: "", src: t("slide8.jpg"), full: full("slide8.jpg") },
  { id: "s9", color: [43, 57, 55], slide: 9, title: "", kind: "", src: t("slide9.jpg"), full: full("slide9.jpg") },
  { id: "s10", color: [170, 178, 160], slide: 10, title: "spectra art", kind: "", src: t("slide10.jpg"), full: full("slide10.jpg") },
  {
    id: "iifa", color: [122, 84, 45], slide: 11, title: "IIFA Awards", kind: "", src: t("iifa-hero.jpg"), full: full("iifa-hero.jpg"),
    set: [
      { src: t("iifa-hero.jpg"), full: full("iifa-hero.jpg") },
      { src: t("iifa-lounge.jpg"), full: full("iifa-lounge.jpg") },
      { video: w("iifa-stage.mp4"), poster: w("iifa-stage-poster.jpg") },
    ],
  },
  {
    id: "telescope", color: [28, 26, 127], slide: 13, title: "Telescope", kind: "Flashcards are telescopes to new concepts", src: t("telescope-hero.jpg"), full: full("telescope-hero.jpg"),
    blurb: "Personalized learning through AI-Powered study flashcards just for you.",
    set: [
      { src: t("telescope-hero.jpg"), full: full("telescope-hero.jpg") },
      { src: t("telescope-generate.jpg"), full: full("telescope-generate.jpg") },
      { src: t("telescope-dashboard.jpg"), full: full("telescope-dashboard.jpg") },
      { src: t("telescope-deck.jpg"), full: full("telescope-deck.jpg") },
    ],
  },
  LITGRADES,
  CONTOUR,
  {
    id: "terrium", color: [132, 125, 108], slide: 15, title: "Terrium", kind: "Renders & Sketches", src: t("terrium-hero.jpg"), full: full("terrium-hero.jpg"),
    set: [
      { src: t("terrium-hero.jpg"), full: full("terrium-hero.jpg") },
      { src: t("terrium-top.jpg"), full: full("terrium-top.jpg") },
      { src: t("terrium-interior.jpg"), full: full("terrium-interior.jpg") },
      { src: t("terrium-sketches.jpg"), full: full("terrium-sketches.jpg") },
    ],
  },
  { id: "s19", color: [112, 77, 58], slide: 19, title: "", kind: "", src: t("slide19.jpg"), full: full("slide19.jpg") },
  { id: "s20", color: [66, 62, 53], slide: 20, title: "", kind: "", src: t("slide20.jpg"), full: full("slide20.jpg") },
];
