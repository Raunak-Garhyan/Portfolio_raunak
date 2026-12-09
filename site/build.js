import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { EMAIL, NAV } from "../src/pages.js";
import { NOT_FOUND, PAGES, PROJECTS, SITE_NAME, SITE_URL, SUMMARY } from "../src/portfolioInfo.js";
import { structuredData } from "../src/structuredData.js";
import { CARD_PATH, SERVER_CARD } from "./serverCard.js";

const escapeHtml = (text) => text.replace(/[&<>"']/g, (char) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
})[char]);

function pageHtml(template, path, page) {
  const meta = [
    `<title>${escapeHtml(page.title)}</title>`,
    `<meta name="description" content="${escapeHtml(page.description)}" />`,
    ...(path ? [
      `<link rel="canonical" href="${SITE_URL + path}" />`,
      `<script id="portfolio-schema" type="application/ld+json">${structuredData(path, page)}</script>`,
    ] : ['<meta name="robots" content="noindex" />']),
  ];
  const links = NAV.map(({ to, href, label }) =>
    `<a href="${escapeHtml(to ?? href)}">${escapeHtml(label)}</a>`).join("");
  const navigation = `<header class="nav"><div class="nav-inner"><a class="brand-name" href="/">${SITE_NAME}</a><nav class="initial-nav" aria-label="Navigation">${links}</nav></div></header>`;
  const paragraphs = (page.paragraphs ?? [page.description])
    .map((paragraph) => `<p class="lead">${escapeHtml(paragraph)}</p>`)
    .join("");
  const contact = path === "/contact" ? `<p><a href="mailto:${EMAIL}">${EMAIL}</a></p>` : "";
  const projects = path === "/" ? `<h2>Selected design work</h2><ul>${PROJECTS.map(({ title, url }) =>
    `<li><a href="${escapeHtml(url)}">${escapeHtml(title)}</a></li>`).join("")}</ul>` : "";
  const fallback = `<noscript><main class="section container"><h1>${escapeHtml(path === "/" ? SITE_NAME : page.label)}</h1>${paragraphs}${contact}${projects}</main></noscript>`;

  return template
    .replace(/<title>.*?<\/title>\s*<meta name="description"[^>]*>/, () => meta.join("\n    "))
    .replace('<div id="root" data-liquid></div>', () => `<div id="root" data-liquid>${navigation}</div>`)
    .replace("<body>", () => path === "/" ? '<body class="on-reel">' : "<body>")
    .replace("</body>", () => `  ${fallback}\n  </body>`);
}

const pageLinks = Object.entries(PAGES).map(([path, page]) =>
  `- [${page.label}](${SITE_URL}${path}): ${page.description}`);

const markdown = [
  `# ${SITE_NAME}`,
  SUMMARY,
  "## Selected design work\n\n" + PROJECTS.map(({ title, description, url }) =>
    `- [${title}](${url})${description ? `: ${description}` : ""}`).join("\n"),
  "## About the designer\n\n" + PAGES["/about"].paragraphs[1],
  "## Contact\n\n" + `For design inquiries, email [${EMAIL}](mailto:${EMAIL}).`,
  "## Site pages\n\n" + pageLinks.join("\n"),
].join("\n\n") + "\n";

const llms = [
  `# ${SITE_NAME}`,
  `> ${SUMMARY}`,
  "## Pages\n\n" + pageLinks.join("\n"),
  "## Agent resources\n\n" + [
    `- [Portfolio Markdown](${SITE_URL}/index.md): Plain-language project and contact information.`,
    `- [MCP Server Card](${SITE_URL}${CARD_PATH}): Discovery information for the public portfolio tools.`,
  ].join("\n"),
].join("\n\n") + "\n";

const sitemap = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...Object.keys(PAGES).map((path) => `  <url><loc>${SITE_URL}${path}</loc></url>`),
  "</urlset>",
  "",
].join("\n");

export function portfolioPages() {
  return {
    name: "portfolio-pages",
    apply: "build",
    async writeBundle({ dir }) {
      const template = await readFile(join(dir, "index.html"), "utf8");
      const files = [
        ...Object.entries(PAGES).map(([path, page]) => [
          path === "/" ? "index.html" : `${path.slice(1)}.html`, pageHtml(template, path, page),
        ]),
        ["404.html", pageHtml(template, null, NOT_FOUND)],
        ["robots.txt", `User-agent: *\nAllow: /\nContent-Signal: search=yes, ai-train=no\nSitemap: ${SITE_URL}/sitemap.xml\n`],
        ["sitemap.xml", sitemap],
        ["llms.txt", llms],
        ["index.md", markdown],
        [CARD_PATH.slice(1), JSON.stringify(SERVER_CARD, null, 2) + "\n"],
      ];
      await Promise.all(files.map(async ([file, content]) => {
        const target = join(dir, file);
        await mkdir(dirname(target), { recursive: true });
        await writeFile(target, content);
      }));
    },
  };
}
