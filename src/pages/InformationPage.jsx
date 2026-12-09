import { Link } from "react-router-dom";
import { EMAIL } from "../pages.js";
import { NOT_FOUND, PAGES } from "../portfolioInfo.js";

export default function InformationPage({ path }) {
  const page = PAGES[path] ?? NOT_FOUND;
  return (
    <section className="section">
      <div className="container">
        <h1 className="about-title">{page.label}</h1>
        {(page.paragraphs ?? [page.description]).map((text) => <p className="lead" key={text}>{text}</p>)}
        <div className="btn-row">
          {path === "/contact" && <a className="btn trigger is-pill" href={`mailto:${EMAIL}`}>{EMAIL}</a>}
          {path === "/terms" && <Link className="btn trigger is-pill" to="/contact">Contact Raunak</Link>}
          {page === NOT_FOUND && <Link className="btn trigger is-pill" to="/">Return to the portfolio</Link>}
        </div>
      </div>
    </section>
  );
}
