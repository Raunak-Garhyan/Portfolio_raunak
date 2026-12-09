import { useEffect, useLayoutEffect } from "react";
import { Navigate, Routes, Route, useLocation } from "react-router-dom";
import Navbar from "./components/Navbar.jsx";
import DesignProjects from "./pages/DesignProjects.jsx";
import About from "./pages/About.jsx";
import InformationPage from "./pages/InformationPage.jsx";
import { NOT_FOUND, PAGES, SITE_URL } from "./portfolioInfo.js";
import { structuredData } from "./structuredData.js";

export default function App() {
  const { pathname } = useLocation();
  // Braces matter: newer browsers return a Promise from scrollTo, which React
  // would otherwise treat as a cleanup function and crash on page change.
  useEffect(() => {
    window.scrollTo(0, 0);
    const path = pathname.toLowerCase().replace(/\/+$/, "") || "/";
    const page = Object.hasOwn(PAGES, path) ? PAGES[path] : NOT_FOUND;
    document.title = page.title;
    document.querySelector('meta[name="description"]')?.setAttribute("content", page.description);
    const canonical = document.querySelector('link[rel="canonical"]') ?? document.createElement("link");
    const schema = document.getElementById("portfolio-schema") ?? document.createElement("script");
    const robots = document.querySelector('meta[name="robots"]');
    if (page === NOT_FOUND) {
      canonical.remove();
      schema.remove();
      if (!robots) {
        const noindex = document.createElement("meta");
        noindex.name = "robots";
        noindex.content = "noindex";
        document.head.append(noindex);
      }
    } else {
      robots?.remove();
      canonical.rel = "canonical";
      canonical.href = SITE_URL + path;
      schema.id = "portfolio-schema";
      schema.type = "application/ld+json";
      schema.textContent = structuredData(path, page);
      document.head.append(canonical, schema);
    }
  }, [pathname]);
  useLayoutEffect(() => {
    document.body.classList.toggle("on-reel", pathname === "/");
  }, [pathname]);
  return (
    <>
      <Navbar />
      <main key={pathname} className="page-enter">
        <Routes>
          <Route path="/" element={<DesignProjects />} />
          <Route path="/about" element={<About />} />
          <Route path="/contact" element={<InformationPage path="/contact" />} />
          <Route path="/terms" element={<InformationPage path="/terms" />} />
          <Route path="/hci" element={<Navigate to="/about" replace />} />
          <Route path="*" element={<InformationPage />} />
        </Routes>
      </main>
    </>
  );
}
