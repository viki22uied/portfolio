const links = [
  { label: "Work", href: "/#projects" },
  { label: "Experience", href: "/#experience" },
  { label: "Papers", href: "/#publications" },
  { label: "Skills", href: "/#skills" },
  { label: "Resume", href: "/resume.pdf" },
];

export function Navbar() {
  return (
    <header className="site-head">
      <div className="container site-head-row">
        <a href="/#home" className="wordmark">Vignesh Kumar U</a>
        <nav aria-label="Main">
          {links.map((l) => <a key={l.href} href={l.href}>{l.label}</a>)}
        </nav>
        <a href="/#contact" className="site-head-action">Contact</a>
      </div>
    </header>
  );
}
