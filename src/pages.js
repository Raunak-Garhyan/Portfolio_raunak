export const EMAIL = "r2garhyan@gmail.com";
export const CV_URL = "/Raunak_Garhyan_CV.pdf";
export const KIIT_INSTAGRAM_POST = "https://www.instagram.com/p/DS3-RiaEYKm/";

export const LITGRADES = {
  id: "litgrades",
  title: "LitGrades",
  kind: "AI Study Companion",
  href: "https://litgrades.com/",
  src: "/img/litgrade.png",
};

export const CONTOUR = {
  id: "contour",
  title: "Contour Game App",
  kind: "Interactive Motor-Skills Game",
  href: "https://contour-second.vercel.app/",
  src: "/img/contour.jpg",
};

// Nav items, in the order Raunak asked for. Contact opens a mailto in a new tab; CV opens in a new tab.
export const NAV = [
  { to: "/about", label: "About" },
  { href: `mailto:${EMAIL}`, label: "Contact" },
  { href: CV_URL, label: "CV" },
];
