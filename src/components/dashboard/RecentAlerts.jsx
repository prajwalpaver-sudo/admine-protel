const SEVERITY_DOT = {
  low: "bg-slate-400",
  medium: "bg-amber-500",
  high: "bg-orange-500",
  emergency: "bg-red-500",
};

export default function RecentAlerts({ alerts = [] }) {
  if (!alerts.length) {
    return <p className="py-8 text-center text-sm text-muted-foreground">No alerts published yet.</p>;
  }

  return (
    <ul className="space-y-3">
      {alerts.map((alert) => (
        <li key={alert.id} className="rounded-xl border border-border bg-muted/30 p-3">
          <div className="flex items-start gap-2">
            <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${SEVERITY_DOT[alert.severity] || "bg-slate-400"}`} />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-foreground">{alert.title}</p>
              <p className="mt-0.5 truncate text-xs text-muted-foreground">
                {alert.category} · {alert.ward_names}
              </p>
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}