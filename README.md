# Raunak Garhyan Portfolio

Vite + React portfolio site.

## Run locally
```bash
npm install
npm run dev      # http://localhost:8080
npm run build    # outputs to dist/
```

## Structure
- `src/pages/DesignProjects.jsx`: home page cylindrical carousel and project galleries
- `src/pages/About.jsx`: about page and KIIT JEE teaching work
- `src/components/Logos.jsx`: exhibited and awarded logos on About
- `src/works.js`: design project titles, descriptions and images
- `src/pages.js`: nav, email and CV link
- `public/`: images, logos, video and CV PDF. `public/work/full` holds every project image at its original resolution, `public/work/thumb` the quick 1280px previews shown first

## Deploy
Works on Vercel out of the box (`vercel.json` handles page routes).
