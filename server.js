import { fileURLToPath } from "node:url";
import express from "express";
import { PAGES, SITE_URL } from "./src/portfolioInfo.js";
import { mcp } from "./site/mcp.js";
import { CARD_PATH, MCP_PATH } from "./site/serverCard.js";

const app = express();
const dist = fileURLToPath(new URL("./dist/", import.meta.url));
app.disable("x-powered-by");

const file = (response, name) => response.sendFile(name, { root: dist });
const markdown = (response) => file(response.type("text/markdown"), "index.md");
const alternateLinks = [
  `<${SITE_URL}/llms.txt>; rel="describedby"; type="text/plain"`,
  `<${SITE_URL}/index.md>; rel="alternate"; type="text/markdown"`,
].join(", ");

app.use(MCP_PATH, mcp);
app.use(CARD_PATH, (_request, response, next) => {
  response.set({
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
  });
  next();
});
app.options(CARD_PATH, (_request, response) => response.sendStatus(204));
app.get(CARD_PATH, (_request, response) => response.type("application/json").sendFile(
  CARD_PATH.slice(1), { root: dist, dotfiles: "allow", maxAge: "1h" },
));

app.get("/", (request, response) => {
  response.vary("Accept").set("Link", alternateLinks);
  // HTML wins for generic clients. A specific Markdown preference can override it.
  if (request.accepts(["text/html", "text/markdown"]) === "text/markdown") return markdown(response);
  return file(response, "index.html");
});

app.get("/index.md", (_request, response) => markdown(response));
app.get("/index.html", (_request, response) => response.redirect(301, "/"));
app.get("/hci", (_request, response) => response.redirect(301, "/about"));

for (const path of Object.keys(PAGES).filter((path) => path !== "/")) {
  app.get(`${path}.html`, (_request, response) => response.redirect(301, path));
  app.get(path, (_request, response) => file(response, `${path.slice(1)}.html`));
}

app.get("/404.html", (_request, response) => file(response.status(404), "404.html"));
app.use(express.static(dist, {
  index: false,
  redirect: false,
  setHeaders(response, path) {
    if (/[\\/](work|img|logos)[\\/]/.test(path)) {
      response.setHeader("Cache-Control", "public, max-age=3600, stale-while-revalidate=604800");
    }
  },
}));
app.use((_request, response) => file(response.status(404), "404.html"));

const port = process.env.PORT ?? 4173;
app.listen(port, () => console.log(`Portfolio listening on port ${port}`));
