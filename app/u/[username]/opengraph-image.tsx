import { ImageResponse } from "next/og";
import { getProgress, getUserByName } from "@/lib/db";
import { PROJECTS } from "@/lib/catalog";
import { hoursShipped, projectProgress } from "@/lib/stats";

export const alt = "ShipIt portfolio";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const dynamic = "force-dynamic";

export default function OG({ params }: { params: { username: string } }) {
  const u = getUserByName(params.username);
  const ok = !!u && !!u.is_public;
  const prog = ok ? getProgress(u!.id) : [];
  const finished = PROJECTS.filter((p) => projectProgress(p, prog).complete).length;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 72, background: "linear-gradient(135deg,#0b0d12,#141c2e)", color: "#e8ebf3" }}>
        <div style={{ fontSize: 40, fontWeight: 800, display: "flex" }}>Ship<span style={{ color: "#6ee7b7" }}>It</span></div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 84, fontWeight: 800, letterSpacing: -2 }}>{ok ? u!.display_name : "ShipIt portfolio"}</div>
          {ok && <div style={{ fontSize: 34, color: "#9aa3b8", marginTop: 8 }}>{[u!.branch, u!.college].filter(Boolean).join(" · ")}</div>}
        </div>
        <div style={{ display: "flex", gap: 56, fontSize: 34 }}>
          <div style={{ display: "flex", flexDirection: "column" }}><b style={{ fontSize: 64, color: "#6ee7b7" }}>{prog.length}</b>milestones</div>
          <div style={{ display: "flex", flexDirection: "column" }}><b style={{ fontSize: 64, color: "#60a5fa" }}>{finished}</b>projects done</div>
          <div style={{ display: "flex", flexDirection: "column" }}><b style={{ fontSize: 64, color: "#fbbf24" }}>{hoursShipped(PROJECTS, prog)}h</b>shipped</div>
        </div>
      </div>
    ),
    size,
  );
}
