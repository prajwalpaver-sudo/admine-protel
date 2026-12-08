import { cn } from "@/lib/utils";

const STYLES = {
  submitted: "bg-blue-50 text-blue-700 ring-blue-200",
  under_review: "bg-amber-50 text-amber-700 ring-amber-200",
  assigned: "bg-violet-50 text-violet-700 ring-violet-200",
  in_progress: "bg-orange-50 text-orange-700 ring-orange-200",
  resolved: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  rejected: "bg-red-50 text-red-700 ring-red-200",
  draft: "bg-slate-100 text-slate-600 ring-slate-200",
  published: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  archived: "bg-slate-100 text-slate-500 ring-slate-200",
  active: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  suspended: "bg-red-50 text-red-700 ring-red-200",
  inactive: "bg-slate-100 text-slate-500 ring-slate-200",
  sent: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  failed: "bg-red-50 text-red-700 ring-red-200",
  queued: "bg-amber-50 text-amber-700 ring-amber-200",
  partial: "bg-orange-50 text-orange-700 ring-orange-200",
  not_connected: "bg-slate-100 text-slate-600 ring-slate-200",
};

export const STATUS_LABELS = {
  submitted: "Submitted",
  under_review: "Under Review",
  assigned: "Assigned",
  in_progress: "In Progress",
  resolved: "Resolved",
  rejected: "Rejected",
  draft: "Draft",
  published: "Published",
  archived: "Archived",
  active: "Active",
  suspended: "Suspended",
  inactive: "Inactive",
  sent: "Sent",
  failed: "Failed",
  queued: "Queued",
  partial: "Partial",
  not_connected: "Not connected",
};

export default function StatusBadge({ status, label }) {
  const key = status || "draft";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset",
        STYLES[key] || "bg-slate-100 text-slate-600 ring-slate-200",
      )}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />
      {label || STATUS_LABELS[key] || key}
    </span>
  );
}