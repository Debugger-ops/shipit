import type { Badge } from "@/lib/stats";

export function Badges({ badges, showLocked = true }: { badges: Badge[]; showLocked?: boolean }) {
  const list = showLocked ? badges : badges.filter((b) => b.earned);
  if (!list.length) return null;
  return (
    <div className="grid sm" role="list">
      {list.map((b) => (
        <div role="listitem" key={b.id} className={`badge ${b.earned ? "" : "off"}`} title={b.desc}>
          <span className="ic" aria-hidden>{b.icon}</span>
          <div><b>{b.name}</b><small>{b.earned ? b.desc : "Locked"}</small></div>
        </div>
      ))}
    </div>
  );
}
