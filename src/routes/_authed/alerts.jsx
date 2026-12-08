import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Archive, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import PageHeader from "@/components/portal/PageHeader";
import Panel from "@/components/portal/Panel";
import StatusBadge from "@/components/portal/StatusBadge";
import { EmptyState, ErrorState, LoadingState } from "@/components/portal/States";
import { FilterSelect, SearchField, useDebouncedValue } from "@/components/portal/Filters";
import AlertFormDialog from "@/components/alerts/AlertFormDialog";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import useServerData from "@/hooks/useServerData";
import { archiveExpiredAlertsFn, deleteAlertFn, getReferenceDataFn, listAlertsFn } from "@/lib/portal-fns";
import { ALERT_CATEGORIES, alertCategoryLabel, severityLabel } from "@/lib/labels";

export const Route = createFileRoute("/_authed/alerts")({
  ssr: false,
  head: () => ({ meta: [{ title: "Local Alerts · SmartCity Connect" }] }),
  component: AlertsPage,
});

const SEVERITY_TONE = {
  low: "text-slate-600 bg-slate-100",
  medium: "text-amber-700 bg-amber-50",
  high: "text-orange-700 bg-orange-50",
  emergency: "text-red-700 bg-red-50",
};

function formatDate(value) {
  if (!value) return "—";
  return new Date(value).toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
  });
}

function AlertsPage() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [category, setCategory] = useState("");
  const debounced = useDebouncedValue(search);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const reference = useServerData(getReferenceDataFn);
  const alerts = useServerData(listAlertsFn, { search: debounced, status, category }, [debounced, status, category]);
  const wards = reference.data?.wards || [];
  const scope = reference.data?.scope;
  const canManage = scope && scope.staffRole !== "department_officer";

  const archive = async () => {
    try {
      const result = await archiveExpiredAlertsFn({ data: {} });
      toast.success(result.archived ? `Archived ${result.archived} expired alert(s)` : "No expired alerts found");
      alerts.reload();
    } catch (err) {
      toast.error(err?.message || "Could not archive alerts");
    }
  };

  const confirmDelete = async () => {
    try {
      await deleteAlertFn({ data: { id: deleting.id } });
      toast.success("Alert deleted");
      setDeleting(null);
      alerts.reload();
    } catch (err) {
      toast.error(err?.message || "Could not delete the alert");
    }
  };

  return (
    <>
      <PageHeader
        title="Local alerts"
        description="Publish interruptions, closures and public announcements to the wards they affect."
      >
        <Button variant="outline" onClick={archive}>
          <Archive className="mr-1.5 h-4 w-4" />
          Archive expired
        </Button>
        {canManage && (
          <Button
            onClick={() => {
              setEditing(null);
              setDialogOpen(true);
            }}
          >
            <Plus className="mr-1.5 h-4 w-4" />
            New alert
          </Button>
        )}
      </PageHeader>

      <Panel bodyClassName="space-y-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <SearchField value={search} onChange={setSearch} placeholder="Search alert title…" />
          <FilterSelect
            value={status}
            onChange={setStatus}
            placeholder="All statuses"
            options={[
              { value: "published", label: "Published" },
              { value: "draft", label: "Draft" },
              { value: "archived", label: "Archived" },
            ]}
          />
          <FilterSelect
            value={category}
            onChange={setCategory}
            placeholder="All categories"
            options={ALERT_CATEGORIES}
          />
        </div>

        {alerts.loading ? (
          <LoadingState label="Loading alerts…" />
        ) : alerts.error ? (
          <ErrorState message={alerts.error} onRetry={alerts.reload} />
        ) : !alerts.data?.length ? (
          <EmptyState
            title="No alerts found"
            description="Create a local alert to inform residents about water cuts, closures or safety notices."
            action={canManage && <Button size="sm" onClick={() => setDialogOpen(true)}>Create alert</Button>}
          />
        ) : (
          <div className="-mx-5 overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead>
                <tr className="border-y border-border bg-muted/40 text-[11px] uppercase tracking-[0.08em] text-muted-foreground">
                  <th className="px-5 py-2.5 font-semibold">Alert</th>
                  <th className="px-3 py-2.5 font-semibold">Severity</th>
                  <th className="px-3 py-2.5 font-semibold">Wards</th>
                  <th className="px-3 py-2.5 font-semibold">Start</th>
                  <th className="px-3 py-2.5 font-semibold">Ends</th>
                  <th className="px-3 py-2.5 font-semibold">Status</th>
                  <th className="px-5 py-2.5 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {alerts.data.map((alert) => (
                  <tr key={alert.id} className="border-b border-border/70 align-top hover:bg-muted/30">
                    <td className="max-w-[280px] px-5 py-3">
                      <p className="font-semibold text-foreground">{alert.title}</p>
                      <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">
                        {alertCategoryLabel(alert.category)}
                      </p>
                    </td>
                    <td className="px-3 py-3">
                      <span
                        className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${SEVERITY_TONE[alert.severity] || ""}`}
                      >
                        {severityLabel(alert.severity)}
                      </span>
                    </td>
                    <td className="max-w-[200px] px-3 py-3 text-xs text-muted-foreground">
                      {(alert.ward_names || []).join(", ") || "—"}
                    </td>
                    <td className="px-3 py-3 text-xs text-muted-foreground">{formatDate(alert.start_date)}</td>
                    <td className="px-3 py-3 text-xs text-muted-foreground">{formatDate(alert.end_date)}</td>
                    <td className="px-3 py-3">
                      <StatusBadge status={alert.expired ? "archived" : alert.status} label={alert.expired ? "Expired" : undefined} />
                    </td>
                    <td className="px-5 py-3">
                      {canManage && (
                        <div className="flex justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => {
                              setEditing(alert);
                              setDialogOpen(true);
                            }}
                            aria-label="Edit alert"
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-red-600 hover:text-red-700"
                            onClick={() => setDeleting(alert)}
                            aria-label="Delete alert"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <AlertFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        alert={editing}
        wards={wards}
        onSaved={alerts.reload}
      />

      <AlertDialog open={!!deleting} onOpenChange={(open) => !open && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this alert?</AlertDialogTitle>
            <AlertDialogDescription>
              “{deleting?.title}” will be removed from the resident app. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete}>Delete alert</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}