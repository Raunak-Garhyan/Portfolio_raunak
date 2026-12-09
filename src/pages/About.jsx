import { EMAIL, KIIT_INSTAGRAM_POST } from "../pages.js";
import Logos from "../components/Logos.jsx";

export default function About() {
  return (
    <>
    <section className="section about-hello">
      <div className="container hello-grid">
        <div>
          <h1 className="about-title">Hello, I'm Raunak</h1>
          <p className="about-from">I'm from Palo Alto, CA</p>
          <blockquote className="about-quote">
            Design is more than solving problems. It is about opening doors, creating possibilities, and building a
            world where everyone has the opportunity to participate, create, and thrive!!!
          </blockquote>
          <p className="lead">
            I'm Raunak Garhyan, a student at Gunn High School and founder of{" "}
            <b>The Design Collective</b>, an initiative focused on making design accessible to everyone, regardless
            of their abilities, backgrounds, or circumstances. I believe every student deserves the opportunity to
            explore, experience, and express themselves through art.
          </p>

          <h2 className="about-h3">Have a project?</h2>
          <p className="lead">
            I am a graphic designer and HCI enthusiast available for freelance and contract work across branding
            &amp; rebranding, graphic design, UI/UX development, and marketing visuals.
          </p>
          <p className="lead">
            Whether you're building a brand from scratch or taking an existing one to the next level, I bring
            creative vision and human-centered design to turn ideas into compelling visual experiences.
          </p>
          <div className="btn-row">
            <a className="btn trigger is-pill" href={`mailto:${EMAIL}`} target="_blank" rel="noopener noreferrer"><span>Get in touch!!</span></a>
          </div>

        </div>
        <aside className="about-photo">
          <img src="/img/raunak-portrait-full.jpg" alt="Portrait of Raunak Garhyan" width="848" height="856" />
        </aside>
      </div>
    </section>
    <Logos />
    <section className="section band-cream2" aria-labelledby="kiit-teaching-heading">
      <div className="container">
        <header className="sec-head">
          <p className="eyebrow">Design education · Gurugram, India</p>
          <h2 className="h2" id="kiit-teaching-heading">Teaching design at KIIT JEE</h2>
        </header>
        <p className="lead">
          I taught graphic design workshops for KIIT JEE schools in Gurugram, India, introducing more than 100
          students to Photoshop, Illustrator and core design principles like color theory, composition and the golden ratio.
        </p>
        <p className="lead">
          Building on those workshops, I designed a graphic design curriculum for three KIIT JEE schools in Haryana,
          the first formal Digital Arts program for KIIT JEE, reaching students from grades 6 to 9.
        </p>
        <div className="btn-row">
          <a className="btn trigger is-pill" href="https://kiitjee.in/activities/" target="_blank" rel="noopener noreferrer">
            <span>Visit KIIT JEE ↗</span>
          </a>
          <a className="btn trigger is-pill" href={KIIT_INSTAGRAM_POST} target="_blank" rel="noopener noreferrer">
            <span>Watch on Instagram ↗</span>
          </a>
        </div>
      </div>
    </section>
    </>
  );
}
