import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/projects", "/about", "/skills", "/achievements", "/contact"].map((path) => ({ url: `https://vignesh-kumar-u.netlify.app${path}` }));
}
