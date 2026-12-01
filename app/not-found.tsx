import Link from "next/link";
import { site } from "@/lib/content";

export default function NotFound() {
  return (
    <main className="shell section not-found" id="main" tabIndex={-1}>
      <p className="section-label"><span lang="en">404</span></p>
      <h1>{site.interface.missingTitle}</h1>
      <p>{site.interface.missingText}</p>
      <Link className="button button-primary" href="/">{site.interface.home}</Link>
    </main>
  );
}
