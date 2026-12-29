import { Suspense } from "react";
import { SiteFrame } from "@/components/site-frame";
import { Hero } from "@/components/hero";
import { Projects } from "@/components/projects";
import { About } from "@/components/about";
import { Timeline } from "@/components/timeline";
import { Education } from "@/components/education";
import { Publications } from "@/components/publications";
import { Skills } from "@/components/skills";
import { Achievements } from "@/components/achievements";
import { Contact } from "@/components/contact";

/** Each section starts on its own (that is what Suspense does here), so the page answers between them. */
export function PortfolioShell() {
  return (
    <SiteFrame>
      <Hero />
      <Suspense><Projects /></Suspense>
      <Suspense><About /></Suspense>
      <Suspense><Timeline /></Suspense>
      <Suspense><Education /></Suspense>
      <Suspense><Publications /></Suspense>
      <Suspense><Skills /></Suspense>
      <Suspense><Achievements /></Suspense>
      <Suspense><Contact /></Suspense>
    </SiteFrame>
  );
}
