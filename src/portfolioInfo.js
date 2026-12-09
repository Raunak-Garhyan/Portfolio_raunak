import { EMAIL } from "./pages.js";
import { WORKS } from "./works.js";

export const SITE_URL = "https://raunakgarhyan.com";
export const SITE_NAME = "Raunak Garhyan";
export const SUMMARY = "Raunak Garhyan is a graphic designer and HCI enthusiast from Palo Alto, California, available for freelance and contract work in branding, graphic design, UI/UX, and marketing visuals.";
export const PROFILES = ["https://github.com/Raunak-Garhyan"];

export const PAGES = {
  "/": {
    label: "Portfolio",
    title: "Raunak Garhyan | Graphic Design & UI",
    description: SUMMARY,
  },
  "/about": {
    label: "About",
    title: "About Raunak Garhyan",
    description: "Meet Raunak Garhyan and read about The Design Collective and his work teaching graphic design at KIIT JEE.",
    paragraphs: [
      SUMMARY,
      "Raunak founded The Design Collective to make design accessible to students of all abilities and backgrounds. He taught graphic design workshops at KIIT JEE in Gurugram, India, and developed a digital arts curriculum for three KIIT JEE schools.",
    ],
  },
  "/contact": {
    label: "Contact",
    title: "Contact Raunak Garhyan",
    description: "Email Raunak Garhyan about freelance and contract work in branding, graphic design, UI/UX, and marketing visuals.",
    paragraphs: [
      "For freelance and contract inquiries about branding, graphic design, UI/UX, or marketing visuals, email Raunak. Include a short description of the project and your timeline.",
    ],
  },
  "/terms": {
    label: "Terms",
    title: "Portfolio Terms | Raunak Garhyan",
    description: "Terms for viewing, linking to, and requesting permission to reuse work displayed in Raunak Garhyan’s portfolio.",
    paragraphs: [
      "You may view this portfolio and link to its public pages. Contact Raunak for permission before republishing or using portfolio images or project materials. Some projects include work or brands belonging to other rights holders, and you may need their permission as well.",
      "External projects and websites have their own terms.",
    ],
  },
};

export const NOT_FOUND = {
  label: "Page not found",
  title: "Page Not Found | Raunak Garhyan",
  description: "The requested page could not be found.",
};

export const PROJECTS = WORKS.filter((work) => work.title).map((work) => ({
  title: work.title,
  url: work.href ?? (work.set ? `${SITE_URL}/#${work.id}` : `${SITE_URL}${work.src}`),
  image: `${SITE_URL}${work.src}`,
  description: work.blurb ?? work.kind,
}));

const pages = Object.entries(PAGES).map(([path, page]) => ({
  title: page.label,
  url: `${SITE_URL}${path}`,
}));

export const PORTFOLIO_TOOLS = [
  {
    name: "get_portfolio_info",
    description: "Read about graphic designer Raunak Garhyan, his design services, contact details, and the main portfolio pages.",
    read: () => ({ name: SITE_NAME, description: SUMMARY, email: EMAIL, profiles: PROFILES, pages }),
  },
  {
    name: "list_portfolio_projects",
    description: "List named projects in Raunak Garhyan’s design portfolio with descriptions, images, and links.",
    read: () => PROJECTS,
  },
];

export const READ_ONLY = { readOnlyHint: true, openWorldHint: false };
