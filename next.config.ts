import type { NextConfig } from "next";

/*
 * Two build targets:
 * - default (`next dev`, `next build` + `next start`): a normal Next.js server, including the optional
 *   email-delivery route /api/inquiry (app/api/inquiry/route.api.ts).
 * - GitHub Pages (`DEPLOY_TARGET=pages`): a static export served from a repository subdirectory.
 *   Pages has no server, so the inquiry route is left out and the contact form uses WhatsApp only.
 *   PAGES_BASE_PATH is supplied by the deploy workflow (e.g. "/bunyra-website").
 */
const pages = process.env.DEPLOY_TARGET === "pages";
const basePath = pages ? (process.env.PAGES_BASE_PATH ?? "").replace(/\/$/, "") : "";

const config: NextConfig = {
  images: { unoptimized: true },
  devIndicators: false,
  // Server-only route files use the `.api.ts` extension so a static export can exclude them.
  pageExtensions: pages ? ["tsx", "ts"] : ["tsx", "ts", "api.ts"],
  ...(pages ? { output: "export" as const, trailingSlash: true, basePath } : {}),
  env: {
    NEXT_PUBLIC_BASE_PATH: basePath,
    NEXT_PUBLIC_INQUIRY_API: pages ? "" : "/api/inquiry",
    NEXT_PUBLIC_NOINDEX: pages ? "1" : "",
  },
};

export default config;
