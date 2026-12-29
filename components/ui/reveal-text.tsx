"use client";

/**
 * Adapted from "Reveal Text" by PaceUI (https://21st.dev/@paceui/components/reveal-text): plays when the text scrolls
 * into view instead of on mount, renders any tag, masks each line, and leaves the text alone under reduced motion.
 */
import { useEffect, useRef, type ComponentProps } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";

type RevealTextProps = { as?: "h2" | "h3" | "p"; type?: "chars" | "words" | "lines" } & Omit<ComponentProps<"h2">, "ref">;

const vars: Record<NonNullable<RevealTextProps["type"]>, gsap.TweenVars> = {
  chars: { yPercent: 110, duration: 0.8, ease: "expo.out", stagger: 0.022 },
  words: { yPercent: 110, duration: 0.9, ease: "expo.out", stagger: 0.05 },
  lines: { yPercent: 110, duration: 1, ease: "expo.out", stagger: 0.1 },
};

export function RevealText({ as: Tag = "h2", type = "lines", ...props }: RevealTextProps) {
  const ref = useRef<HTMLHeadingElement & HTMLParagraphElement>(null);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger, SplitText);
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      let split: SplitText | undefined;
      // Splitting text is slow, so each heading waits until the reader is one screen away.
      const near = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) return;
        near.disconnect();
        split = SplitText.create(ref.current!, {
          type: type === "chars" ? "words,chars" : type,
          mask: type,
          charsClass: "rv", wordsClass: "rv", linesClass: "rv",
          autoSplit: true,
          onSplit: (self) => gsap.from(self[type], { ...vars[type], scrollTrigger: { trigger: ref.current, start: "top 85%", once: true } }),
        });
      }, { rootMargin: "100% 0px" });
      near.observe(ref.current!);
      return () => { near.disconnect(); split?.revert(); };
    });
    return () => mm.revert();
  }, [type]);

  return <Tag {...props} ref={ref} />;
}
