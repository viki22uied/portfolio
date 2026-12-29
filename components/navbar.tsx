"use client";

import { useEffect, useState } from "react";

const links = [
  { label: "Work", href: "/#projects" },
  { label: "Experience", href: "/#experience" },
  { label: "Papers", href: "/#publications" },
  { label: "Skills", href: "/#skills" },
  { label: "Awards", href: "/#achievements" },
  { label: "Resume", href: "/resume.pdf" },
];

export function Navbar() {
  const [current, setCurrent] = useState("");
  const [paused, setPaused] = useState(false);

  // The section across the middle of the screen is the current one.
  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) setCurrent((was) => isIntersecting ? target.id : was === target.id ? "" : was);
    }, { rootMargin: "-50% 0px -50% 0px" });
    for (const { href } of links) { const el = href.startsWith("/#") && document.getElementById(href.slice(2)); if (el) observer.observe(el); }
    return () => observer.disconnect();
  }, []);

  const toggle = () => {
    document.documentElement.toggleAttribute("data-paused", !paused);
    window.dispatchEvent(new Event("scene:pause"));
    setPaused(!paused);
  };

  return (
    <header className="site-head">
      <a className="skip" href="#content">Skip to content</a>
      <div className="container site-head-row">
        <a href="/#home" className="wordmark">Vignesh Kumar U</a>
        <nav id="menu" popover="auto" aria-label="Main" onClick={(e) => (e.target as Element).closest("a") && e.currentTarget.hidePopover?.()}>
          {links.map((l) => <a key={l.href} href={l.href} aria-current={l.href === `/#${current}` ? "location" : undefined}>{l.label}</a>)}
          <button type="button" className="motion-button" onClick={toggle}>{paused ? "Play motion" : "Pause motion"}</button>
        </nav>
        <a href="/#contact" className="site-head-action">Contact</a>
        <button type="button" className="menu-button" popoverTarget="menu">Menu</button>
      </div>
    </header>
  );
}
