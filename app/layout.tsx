import "./globals.css";
import Link from "next/link";
import type { Metadata, Viewport } from "next";
import { currentUser } from "@/lib/auth";
import { ThemeToggle } from "@/components/ThemeToggle";
import { logout } from "./actions";

const SITE = process.env.SITE_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: "ShipIt: build projects that get you hired", template: "%s | ShipIt" },
  description: "Guided, branch-specific B.Tech projects with measurable milestones, auto-generated READMEs, GitHub-verified repos and a public portfolio.",
  openGraph: { type: "website", siteName: "ShipIt" },
};
export const viewport: Viewport = { themeColor: "#0b0d12" };

// Runs before paint so a saved theme never flashes the wrong colours.
const themeScript = `try{var t=localStorage.getItem("shipit-theme");if(t)document.documentElement.dataset.theme=t}catch(e){}`;

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await currentUser();
  return (
    <html lang="en" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: themeScript }} /></head>
      <body>
        <a className="skip" href="#main">Skip to content</a>
        <nav aria-label="Main"><div className="wrap">
          <Link href="/" className="logo">Ship<b>It</b></Link>
          <Link href="/projects">Projects</Link>
          <span className="sp" />
          <ThemeToggle />
          {user ? (<>
            <Link href="/dashboard">Dashboard</Link>
            <form action={logout}><button className="btn ghost sm">Log out</button></form>
          </>) : (<>
            <Link href="/login" className="hide-sm">Log in</Link>
            <Link href="/signup" className="btn sm">Sign up</Link>
          </>)}
        </div></nav>
        <main id="main" className="wrap">{children}</main>
        <div className="wrap"><footer>ShipIt is free and open source. Content PRs welcome: add a project in <code>lib/catalog.ts</code>.</footer></div>
      </body>
    </html>
  );
}
