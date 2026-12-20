import Link from "next/link";
export default function NotFound() {
  return <section className="hero"><h1>Nothing here</h1><p>That page does not exist, or the portfolio is private.</p><Link href="/projects" className="btn">Browse projects</Link></section>;
}
