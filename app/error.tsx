"use client";
export default function Error({ reset }: { error: Error; reset: () => void }) {
  return <section className="hero"><h1>Something broke</h1><p>It is not you. Try again, and if it keeps happening please open an issue.</p><button className="btn" onClick={reset}>Try again</button></section>;
}
