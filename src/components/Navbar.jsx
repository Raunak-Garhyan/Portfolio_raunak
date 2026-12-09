import { NavLink, useLocation } from "react-router-dom";
import { NAV } from "../pages.js";
import LiquidWidget from "./LiquidWidget.jsx";

function NavigationLinks({ mobile = false }) {
  return NAV.map((item) => {
    const props = mobile
      ? { className: "item option", role: "menuitem", tabIndex: -1, "data-liquid-item": "", "data-liquid-close": "" }
      : { className: "trigger" };

    return item.to ? (
      <NavLink key={item.label} to={item.to} end {...props}>{item.label}</NavLink>
    ) : (
      <a key={item.label} {...props} href={item.href} target="_blank" rel="noopener noreferrer">
        {item.label} <span className="ext" aria-hidden="true">↗</span>
      </a>
    );
  });
}

export default function Navbar() {
  const { pathname } = useLocation();

  return (
    <header className="nav">
      <div className="nav-inner">
        <div className="brand">
          <NavLink to="/" end className="brand-name">Raunak Garhyan</NavLink>
          <span className="brand-tag">AVAILABLE</span>
        </div>
        <LiquidWidget key={pathname} className="mobile-navigation" kind="menu" placement="bottom" align="end">
          <button className="trigger is-round" type="button" data-liquid-trigger="" data-open-label="Open menu" data-close-label="Close menu"
            aria-label="Open menu" aria-haspopup="menu" aria-expanded="false" aria-controls="mobile-navigation">
            <svg className="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16" /></svg>
          </button>
          <nav id="mobile-navigation" className="panel" data-liquid-panel="" role="menu" aria-label="Navigation" hidden>
            <NavigationLinks mobile />
          </nav>
        </LiquidWidget>
        <nav className="nav-links" aria-label="Navigation">
          <NavigationLinks />
        </nav>
      </div>
    </header>
  );
}
