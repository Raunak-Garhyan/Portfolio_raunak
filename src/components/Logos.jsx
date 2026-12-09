const LOGOS = [
  { src: "/logos/scholastic.png", name: "Scholastic Art & Writing Awards" },
  { src: "/logos/iama.png", name: "International Art Museum of America" },
  { src: "/logos/youngarts.png", name: "YoungArts" },
  { src: "/logos/bowseat.png", name: "Bow Seat Ocean Awareness", href: "https://bowseat.org/gallery/our-moment/" },
  { src: "/logos/pausd.png", name: "Palo Alto Unified School District", href: "https://pausd.org" },
  { src: "/logos/cca.png", name: "California College of the Arts" },
];

// "Work Exhibited, Showcased and Awarded" logos on About.
// Static row: as many logos as fit on a line, the rest wrap underneath. No boxes around them.
export default function Logos() {
  return (
    <section className="logos-band" aria-label="Work exhibited, showcased and awarded">
      <p className="logos-caption">Work Exhibited, Showcased and Awarded</p>
      <div className="logos-row">
        {LOGOS.map((l) => {
          const img = <img src={l.src} alt={l.name} />;
          return l.href ? (
            <a className="logo" key={l.name} href={l.href} target="_blank" rel="noopener noreferrer" title={l.name}>{img}</a>
          ) : (
            <div className="logo" key={l.name} title={l.name}>{img}</div>
          );
        })}
      </div>
    </section>
  );
}
