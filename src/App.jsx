import { useEffect, useLayoutEffect } from "react";
import { Navigate, Routes, Route, useLocation } from "react-router-dom";
import Navbar from "./components/Navbar.jsx";
import DesignProjects from "./pages/DesignProjects.jsx";
import About from "./pages/About.jsx";

export default function App() {
  const { pathname } = useLocation();
  // Braces matter: newer browsers return a Promise from scrollTo, which React
  // would otherwise treat as a cleanup function and crash on page change.
  useEffect(() => {
    window.scrollTo(0, 0);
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
          <Route path="/hci" element={<Navigate to="/about" replace />} />
          <Route path="*" element={<DesignProjects />} />
        </Routes>
      </main>
    </>
  );
}
