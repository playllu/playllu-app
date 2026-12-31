/** A filled track. `label` says in words what the bar shows. */
export function Bar({ percent, label, tone = "accent" }: { percent: number; label: string; tone?: "accent" | "gold" }) {
  return (
    <div
      role="progressbar"
      aria-valuenow={percent}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
      className="h-2.5 overflow-hidden rounded-pill bg-bark"
    >
      <div className={`h-full rounded-pill ${tone === "gold" ? "bg-warn" : "bg-terracotta"}`} style={{ width: `${percent}%` }} />
    </div>
  );
}
