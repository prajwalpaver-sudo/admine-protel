import { cn } from "@/lib/utils";

const TONES = {
  blue: "bg-blue-50 text-blue-600",
  green: "bg-emerald-50 text-emerald-600",
  orange: "bg-orange-50 text-orange-600",
  red: "bg-red-50 text-red-600",
  navy: "bg-slate-100 text-slate-700",
  violet: "bg-violet-50 text-violet-600",
};

export default function StatCard({ label, value, hint, icon: Icon, tone = "blue" }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-5 shadow-sm shadow-slate-200/40 transition-shadow hover:shadow-md hover:shadow-slate-200/60">
      <div className="flex items-start justify-between gap-3">
        <p className="text-[13px] font-medium text-muted-foreground">{label}</p>
        {Icon && (
          <span className={cn("grid h-9 w-9 place-items-center rounded-xl", TONES[tone])}>
            <Icon className="h-[18px] w-[18px]" />
          </span>
        )}
      </div>
      <p className="mt-3 font-heading text-[28px] font-bold leading-none tracking-tight text-foreground">
        {value ?? "—"}
      </p>
      {hint && <p className="mt-2 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}