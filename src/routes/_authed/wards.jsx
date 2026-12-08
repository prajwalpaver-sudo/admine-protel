import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { BellRing, ClipboardList, Pencil, Plus, Trash2, Users } from "lucide-react";
import { toast } from "sonner";
import PageHeader from "@/components/portal/PageHeader";
import Panel from "@/components/portal/Panel";
import StatusBadge from "@/components/portal/StatusBadge";
import { EmptyState, ErrorState, LoadingState } from "@/components/portal/States";
import WardFormDialog from "@/components/wards/WardFormDialog";
import { Button } from "@/components/ui/button";
import useServerData from "@/hooks/useServerData";
import { deleteWardFn, listWardsFn } from "@/lib/portal-fns";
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

export const Route = createFileRoute("/_authed/wards")({
  ssr: false,
  head: () => ({ meta: [{ title: "Wards · SmartCity Connect" }] }),
  component: WardsPage,
});

function WardsPage() {
  const wards = useServerData(listWardsFn);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const canManage = true;

  const confirmDelete = async () => {
    try {
      await deleteWardFn({ data: { id: deleting.id } });
      toast.success("Ward removed");
      setDeleting(null);
      wards.reload();
    } catch (err) {
      toast.error(err?.message || "Could not delete the ward");
    }
  };

  return (
    <>
      <PageHeader
        title="Wards"
        description="City wards, their boundaries, assigned administrators and complaint load."
      >
        <Button
          onClick={() => {
            setEditing(null);
            setOpen(true);
          }}
        >
          <Plus className="mr-1.5 h-4 w-4" />
          Add ward
        </Button>
      </PageHeader>

      {wards.loading ? (
        <Panel>
          <LoadingState label="Loading wards…" />
        </Panel>
      ) : wards.error ? (
        <Panel>
          <ErrorState message={wards.error} onRetry={wards.reload} />
        </Panel>
      ) : !wards.data?.length ? (
        <Panel>
          <EmptyState
            title="No wards configured"
            description="Add the city's wards to start receiving and routing resident complaints."
            action={<Button size="sm" onClick={() => setOpen(true)}>Add first ward</Button>}
          />
        </Panel>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {wards.data.map((ward) => (
            <div
              key={ward.id}
              className="flex flex-col rounded-2xl border border-border bg-card p-5 shadow-sm shadow-slate-200/40"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-primary">
                    Ward {ward.ward_number}
                  </p>
                  <h3 className="font-heading text-base font-semibold text-foreground">{ward.name}</h3>
                  <p className="mt-0.5 text-xs text-muted-foreground">{ward.zone || "Zone not set"}</p>
                </div>
                <StatusBadge status={ward.status || "active"} />
              </div>

              <p className="mt-3 line-clamp-2 min-h-[32px] text-xs leading-relaxed text-muted-foreground">
                {ward.boundary_description || "No boundary description added yet."}
              </p>

              <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-muted/50 p-3 text-center">
                <div>
                  <p className="font-heading text-sm font-bold text-foreground">{ward.complaint_count}</p>
                  <p className="text-[10px] uppercase tracking-wide text-muted-foreground">Complaints</p>
                </div>
                <div>
                  <p className="font-heading text-sm font-bold text-emerald-600">{ward.resolved_count}</p>
                  <p className="text-[10px] uppercase tracking-wide text-muted-foreground">Resolved</p>
                </div>
                <div>
                  <p className="font-heading text-sm font-bold text-orange-600">{ward.active_alerts}</p>
                  <p className="text-[10px] uppercase tracking-wide text-muted-foreground">Alerts</p>
                </div>
              </div>

              <div className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
                <Users className="h-3.5 w-3.5" />
                {ward.resident_count} residents · {ward.population ? `${ward.population.toLocaleString("en-IN")} population` : "population unknown"}
              </div>

              <div className="mt-4 flex items-center justify-between gap-2 border-t border-border/70 pt-3">
                <div className="flex gap-1">
                  <Link
                    to="/complaints"
                    search={{ ward: ward.id, status: "" }}
                    className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-primary hover:bg-primary/5"
                  >
                    <ClipboardList className="h-3.5 w-3.5" /> Complaints
                  </Link>
                  <Link
                    to="/alerts"
                    className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-muted-foreground hover:bg-muted"
                  >
                    <BellRing className="h-3.5 w-3.5" /> Alerts
                  </Link>
                </div>
                <div className="flex">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => {
                      setEditing(ward);
                      setOpen(true);
                    }}
                    aria-label="Edit ward"
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-red-600 hover:text-red-700"
                    onClick={() => setDeleting(ward)}
                    aria-label="Delete ward"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <WardFormDialog open={open} onOpenChange={setOpen} ward={editing} onSaved={wards.reload} />

      <AlertDialog open={!!deleting} onOpenChange={(isOpen) => !isOpen && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Ward {deleting?.ward_number}?</AlertDialogTitle>
            <AlertDialogDescription>
              Existing complaints and alerts keep their ward reference, but this ward will no longer be selectable.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete}>Delete ward</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}