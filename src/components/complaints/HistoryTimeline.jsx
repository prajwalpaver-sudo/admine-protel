import { CheckCircle2, ClipboardList, Eye, Lock, Send, Sparkles } from "lucide-react";
import PrivateImage from "@/components/portal/PrivateImage";
import { complaintStatusLabel } from "@/lib/labels";

const TYPE_META = {
  status_change: { icon: Send, tone: "bg-blue-50 text-blue-600", label: "Status change" },
  assignment: { icon: ClipboardList, tone: "bg-violet-50 text-violet-600", label: "Assignment" },
  internal_remark: { icon: Lock, tone: "bg-slate-100 text-slate-600", label: "Internal remark" },
  public_update: { icon: Eye, tone: "bg-emerald-50 text-emerald-600", label: "Public update" },
  resolution: { icon: CheckCircle2, tone: "bg-emerald-50 text-emerald-600", label: "Resolution" },
};

function format(value) {
  if (!value) return "";
  return new Date(value).toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
  });
}

export default function HistoryTimeline({ updates = [] }) {
  if (!updates.length) {
    return (
      <div className="flex items-center gap-2 py-6 text-sm text-muted-foreground">
        <Sparkles className="h-4 w-4" />
        No activity recorded for this complaint yet.
      </div>
    );
  }

  return (
    <ul className="space-y-4">
      {updates.map((update) => {
        const meta = TYPE_META[update.type] || TYPE_META.internal_remark;
        const Icon = meta.icon;
        return (
          <li key={update.id} className="flex gap-3">
            <span className={`mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full ${meta.tone}`}>
              <Icon className="h-3.5 w-3.5" />
            </span>
            <div className="min-w-0 flex-1 border-b border-border/70 pb-3 last:border-0">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-xs font-semibold text-foreground">{meta.label}</p>
                {update.old_status && update.new_status && update.old_status !== update.new_status && (
                  <p className="text-[11px] text-muted-foreground">
                    {complaintStatusLabel(update.old_status)} → {complaintStatusLabel(update.new_status)}
                  </p>
                )}
                {update.is_public && (
                  <span className="rounded-full bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                    Visible to resident
                  </span>
                )}
              </div>
              <p className="mt-1 text-sm leading-snug text-foreground">{update.message}</p>
              {!!update.photo_urls?.length && (
                <div className="mt-2 flex flex-wrap gap-2">
                  {update.photo_urls.map((uri) => (
                    <PrivateImage key={uri} fileUri={uri} className="h-16 w-16 overflow-hidden rounded-lg border border-border" />
                  ))}
                </div>
              )}
              <p className="mt-1 text-[11px] text-muted-foreground">
                {update.author_name || "Administrator"} · {format(update.created_date)}
              </p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}