"use client";

import { useEffect } from "react";
import gsap from "gsap";
import { ScrollToPlugin } from "gsap/ScrollToPlugin";
import { ScrollTrigger } from "gsap/ScrollTrigger";

/** Scroll motion for the sections that are HTML in 3D. Under reduced motion none of it runs and they are plain lists. */
export function PageMotion() {
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger, ScrollToPlugin);
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const root = document.documentElement;
      root.classList.add("js-motion"); // globals.css sets up the 3D layouts only while this is set

      // A mouse wheel moves in steps; glide between them. Touch, keys and the scrollbar keep the browser's own scrolling.
      let goal = window.scrollY, gliding: gsap.core.Tween | undefined;
      const glide = (y: number, duration: number) => {
        goal = Math.max(0, Math.min(ScrollTrigger.maxScroll(window), y));
        gliding = gsap.to(window, { scrollTo: { y: goal, autoKill: true }, duration, ease: "power3.out", overwrite: true });
      };
      const onWheel = (e: WheelEvent) => {
        const box = (e.target as Element).closest("textarea");
        if (e.ctrlKey || e.shiftKey || e.defaultPrevented || (box && box.scrollHeight > box.clientHeight)) return;
        e.preventDefault();
        const step = e.deltaY * (e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? window.innerHeight : 1);
        glide((gliding?.isActive() ? goal : window.scrollY) + step, 1.1);
      };
      const onJump = (e: MouseEvent) => {
        const link = (e.target as Element).closest<HTMLAnchorElement>("a[href*='#']");
        const target = link && link.pathname === location.pathname && link.hash ? document.querySelector<HTMLElement>(link.hash) : null;
        if (!target || e.ctrlKey || e.metaKey) return;
        e.preventDefault();
        history.pushState(null, "", link!.hash);
        const y = target.getBoundingClientRect().top + window.scrollY, far = window.innerHeight * 1.2;
        // From far away, start just before the section instead of rushing through everything between.
        if (Math.abs(y - window.scrollY) > far * 2) window.scrollTo({ top: y - Math.sign(y - window.scrollY) * far, behavior: "instant" });
        glide(y, 1.4);
        target.tabIndex = -1;
        target.focus({ preventScroll: true });
      };
      window.addEventListener("wheel", onWheel, { passive: false });
      document.addEventListener("click", onJump);

      const each = (selector: string, run: (el: HTMLElement) => void) => document.querySelectorAll<HTMLElement>(selector).forEach(run);

      each("[data-rise]", (el) => gsap.from(el, { y: 60, rotationX: -50, transformPerspective: 700, transformOrigin: "50% 0", autoAlpha: 0, duration: 1.1, ease: "expo.out", scrollTrigger: { trigger: el, start: "top 88%", once: true } }));

      each(".statement", (el) => gsap.from(el.children, {
        z: -700, y: 90, rotationX: -70, opacity: 0, ease: "power2.out", stagger: 0.12,
        scrollTrigger: { trigger: el.closest("section"), start: "top 60%", end: "bottom bottom", scrub: 0.6 },
      }));

      each(".gallery", (el) => {
        const row = el.querySelector<HTMLElement>(".gallery-row")!, cards = [...row.children] as HTMLElement[];
        const swing = () => {
          const middle = window.innerWidth / 2;
          for (const c of cards) {
            const { left, width } = c.getBoundingClientRect(), off = (left + width / 2 - middle) / window.innerWidth;
            c.style.setProperty("--off", Math.max(-1.2, Math.min(1.2, off)).toFixed(3));
          }
        };
        gsap.to(row, { x: () => window.innerWidth - row.scrollWidth, ease: "none", onUpdate: swing, scrollTrigger: { trigger: el, start: "top top", end: "bottom bottom", scrub: 0.5, invalidateOnRefresh: true, onRefresh: swing } });
      });

      each(".drum ul", (el) => gsap.fromTo(el, { "--turn": -36 }, { "--turn": 324, ease: "none", scrollTrigger: { trigger: el.closest("section"), start: "top bottom", end: "bottom top", scrub: 0.6 } }));

      each(".paper", (el) => gsap.fromTo(el,
        { rotationX: 62, rotationZ: 9, z: -500, y: 200, transformPerspective: 1300 },
        { rotationX: 0, rotationZ: 0, z: 0, y: 0, ease: "power2.out", scrollTrigger: { trigger: el.parentElement, start: "top 100%", end: "top 28%", scrub: 0.7 } }));

      // The awards hang one behind another, and scrolling flies through them, slowing down at each.
      each(".awards", (section) => {
        const cards = [...section.querySelectorAll<HTMLElement>(".flight > li")], last = cards.length - 1;
        const state = { at: 0 };
        const place = () => {
          const whole = Math.min(last, Math.floor(state.at)), f = Math.min(1, Math.max(0, (state.at - whole - 0.3) / 0.7));
          const at = Math.min(last, whole + f * f * (3 - 2 * f));
          cards.forEach((c, i) => {
            const d = i - at;
            c.style.setProperty("--d", d.toFixed(4));
            c.style.setProperty("--near", Math.max(0, 1 - Math.abs(d) * 2.6).toFixed(3));
            c.style.setProperty("--dim", Math.max(0.16, 1 - Math.max(0, d) * 0.62).toFixed(3));
            c.style.setProperty("--out", Math.max(0, -d).toFixed(4));
            c.style.setProperty("--show", Math.min(1, Math.max(0, d < 0 ? 1.7 + d * 2 : 4 - d)).toFixed(3));
            c.toggleAttribute("inert", Math.abs(d) > 0.5);
          });
        };
        place();
        gsap.to(state, { at: last + 0.3, ease: "none", onUpdate: place, scrollTrigger: { trigger: section, start: "top top", end: "bottom bottom", scrub: 0.6 } });
      });

      ScrollTrigger.refresh();
      return () => {
        window.removeEventListener("wheel", onWheel);
        document.removeEventListener("click", onJump);
        root.classList.remove("js-motion");
        each(".flight > li", (el) => el.removeAttribute("inert"));
      };
    });
    return () => mm.revert();
  }, []);

  return null;
}
