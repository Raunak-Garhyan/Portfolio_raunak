import { EMAIL } from "./pages.js";
import { PROFILES, PROJECTS, SITE_NAME, SITE_URL } from "./portfolioInfo.js";

const website = SITE_URL + "/#website";
const practice = SITE_URL + "/#organization";
const designer = SITE_URL + "/#raunak";
const ref = (id) => ({ "@id": id });

export function structuredData(path, page) {
  const type = { "/about": "AboutPage", "/contact": "ContactPage" }[path] ?? "WebPage";
  const mainEntity = path === "/" ? ref(practice) : ref(designer);
  const graph = [
    {
      "@type": "Organization",
      "@id": practice,
      name: SITE_NAME,
      description: "Independent graphic design and UI practice of Raunak Garhyan.",
      url: SITE_URL + "/",
      founder: ref(designer),
      email: EMAIL,
      contactPoint: {
        "@type": "ContactPoint",
        contactType: "Project inquiries",
        email: EMAIL,
        url: SITE_URL + "/contact",
      },
    },
    {
      "@type": "Person",
      "@id": designer,
      name: SITE_NAME,
      jobTitle: "Graphic designer",
      url: SITE_URL + "/about",
      image: SITE_URL + "/img/raunak-portrait-full.jpg",
      sameAs: PROFILES,
    },
    { "@type": "WebSite", "@id": website, name: SITE_NAME, url: SITE_URL + "/", publisher: ref(practice) },
    {
      "@type": type, "@id": SITE_URL + path + "#page", url: SITE_URL + path,
      name: page.title, description: page.description, isPartOf: ref(website),
      mainEntity,
      ...(path === "/" && {
        significantLink: ["/about", "/contact", "/terms"].map((route) => SITE_URL + route),
        hasPart: PROJECTS.map(({ title, description, url, image }) => ({
          "@type": "CreativeWork", name: title, description: description || undefined, url, image,
        })),
      }),
    },
  ];
  return JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replace(/</g, "\\u003c");
}
