# Raunak Garhyan Portfolio

Vite + React portfolio site.

## Run locally
```bash
npm install
npm run dev      # http://localhost:8080
npm run build    # outputs to dist/
npm start        # production server on PORT, default 4173
```

## Structure
- `src/pages/DesignProjects.jsx`: home page cylindrical carousel and project galleries
- `src/pages/About.jsx`: about page and KIIT JEE teaching work
- `src/components/Logos.jsx`: exhibited and awarded logos on About
- `src/works.js`: design project titles, descriptions and images
- `src/pages.js`: nav, email and CV link
- `public/`: images, logos, video and CV PDF. `public/work/full` holds every project image at its original resolution, `public/work/thumb` the quick 1280px previews shown first

## Deploy
For the full deployment on Hostinger, connect the production branch as a **Node.js Web App**. Select the **Express** preset, Node.js 22 or newer, the repository root, and `npm run build`. Use `server.js` as the application entry point (`npm start` runs it). The build writes the site and discovery files to `dist/`, which the server serves. Point the domain at this Web App.

The production server handles the Markdown alternate on `/`, the response headers, the legacy `/hci` redirect, and the read-only Streamable HTTP endpoint at `/mcp`. The server card is published at `/.well-known/mcp/server-card.json`. The Vercel configuration supports static page previews from the same build.
