import type { ReactNode } from "react";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { SceneLoader } from "@/components/scene-loader";
import { PageMotion } from "@/components/page-motion";

export function SiteFrame({ children }: { children: ReactNode }) {
  return (
    <>
      <SceneLoader />
      <PageMotion />
      <Navbar />
      <main id="content">{children}</main>
      <Footer />
    </>
  );
}
