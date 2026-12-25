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

export function PortfolioShell() {
  return (
    <SiteFrame>
      <Hero />
      <Projects />
      <About />
      <Timeline />
      <Education />
      <Publications />
      <Skills />
      <Achievements />
      <Contact />
    </SiteFrame>
  );
}
