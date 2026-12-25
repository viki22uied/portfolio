"use client";

import dynamic from "next/dynamic";

// three.js loads after the text, never with it.
export const SceneLoader = dynamic(() => import("@/components/scene"), { ssr: false });
