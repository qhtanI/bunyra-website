import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { site } from "@/lib/content";
import "./globals.css";

const name = `${site.brandAr} ${site.brand}`;
const title = `${name} | ${site.descriptor}`;
export const metadata: Metadata = {
  title,
  description: site.description,
  applicationName: name,
  openGraph: { title, description: site.description, siteName: name, locale: site.socialLocale, type: "website" },
  twitter: { card: "summary", title, description: site.description },
  // Preview deployments ask search engines not to index them. This is not access control.
  ...(process.env.NEXT_PUBLIC_NOINDEX ? { robots: { index: false, follow: false } } : {}),
};

export const viewport: Viewport = { themeColor: "#ffffff", colorScheme: "light" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang={site.locale} dir={site.direction}>
      <body id="top" tabIndex={-1}>
        <a className="skip-link" href="#main">{site.interface.skip}</a>
        <SiteHeader />
        {children}
        <SiteFooter />
      </body>
    </html>
  );
}
