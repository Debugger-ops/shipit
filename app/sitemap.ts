import type { MetadataRoute } from "next";
import { PROJECTS } from "@/lib/catalog";
import { getPublicUsernames } from "@/lib/db";

export const dynamic = "force-dynamic"; // reads the DB at request time, never at build

export default function sitemap(): MetadataRoute.Sitemap {
  const base = process.env.SITE_URL || "http://localhost:3000";
  return [
    { url: base }, { url: `${base}/projects` },
    ...PROJECTS.map((p) => ({ url: `${base}/projects/${p.slug}` })),
    ...getPublicUsernames().map((u) => ({ url: `${base}/u/${u}` })),
  ];
}
