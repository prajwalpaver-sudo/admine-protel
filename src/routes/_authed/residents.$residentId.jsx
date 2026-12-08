import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Mail, Phone, ShieldAlert, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import PageHeader from "@/components/portal/PageHeader";
import Panel from "@/components/portal/Panel";
import StatusBadge from "@/components/portal/StatusBadge";
import { EmptyState, ErrorState, LoadingState } from "@/components/portal/States";
import { Button } from "@/components/ui/button";
import useServerData from "@/hooks/useServerData";
import { getReferenceDataFn, getResidentFn, setResidentStatusFn } from "@/lib/portal-fns";
import { complaintCategoryLabel } from "@/lib/labels";

export const Route = createFileRoute("/_authed/residents/$residentId")({
  ssr: false,
  head: () => ({ meta: [{ title: "Resident profile · SmartCity Connect" }] }),
  component: ResidentDetailPage,
});

function ResidentDetailPage() {
  const { residentId } = Route.useParams();
  const detail = useServerData(getResidentFn, { id: residentId }, [residentId]);
  const reference = useServerData(getReferenceDataFn);

  if (detail.loading) {
    return (
      <Panel>
        <LoadingState label="Loading resident…" />
      </Panel>
    );
  }
  if (detail.error) {
    return (
      <Panel>
        <ErrorState message={detail.error} onRetry={detail.reload} />
      </Panel>
    );
  }

  const resident = detail.data.resident;
  const complaints = detail.data.complaints || [];
  const wards = reference.data?.wards || [];
  const ward = wards.find((entry) => entry.id === resident.ward_id);
  const isActive = (resident.account_status || "active") === "active";

  const toggle = async () => {
    try {
      await setResidentStatusFn({
        data: { id: resident.id, account_status: isActive ? "suspended" : "active" },
      });
      toast.success(isActive ? "Account suspended" : "Account reactivated");
      detail.reload();
    } catch (err) {
      toast.error(err?.message || "Could not update the account");
    }
  };

  return (
    <>
      <Link
        to="/residents"
        className="mb-4 inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to residents
      </Link>

      <PageHeader title={resident.full_name} description={`Resident ID ${resident.id.slice(0, 8).toUpperCase()}`}>
        <StatusBadge status={resident.account_status} />
        <Button variant="outline" onClick={toggle}>
          {isActive ? (
            <>
              <ShieldAlert className="mr-1.5 h-4 w-4" /> Suspend access
            </>
          ) : (
            <>
              <ShieldCheck className="mr-1.5 h-4 w-4" /> Reactivate
            </>
          )}
        </Button>
      </PageHeader>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Panel title="Contact details" className="lg:col-span-1">
          <div className="space-y-3 text-sm">
            <div className="flex items-center gap-2 text-foreground">
              <Mail className="h-4 w-4 text-muted-foreground" />
              <span className="truncate">{resident.email || "—"}</span>
            </div>
            <div className="flex items-center gap-2 text-foreground">
              <Phone className="h-4 w-4 text-muted-foreground" />
              <span>{resident.phone || "Not provided"}</span>
            </div>
            <div className="border-t border-border/70 pt-3 text-xs text-muted-foreground">
              <p>
                Ward:{" "}
                <span className="font-medium text-foreground">
                  {ward ? `Ward ${ward.ward_number} · ${ward.name}` : "Not assigned"}
                </span>
              </p>
              <p className="mt-1">
                Registered:{" "}
                <span className="font-medium text-foreground">
                  {resident.created_date
                    ? new Date(resident.created_date).toLocaleDateString("en-GB", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                        timeZone: "UTC",
                      })
                    : "—"}
                </span>
              </p>
              <p className="mt-1">
                Complaints filed: <span className="font-medium text-foreground">{complaints.length}</span>
              </p>
            </div>
          </div>
        </Panel>

        <Panel
          title="Complaint history"
          description="Complaints filed by this resident"
          className="lg:col-span-2"
        >
          {!complaints.length ? (
            <EmptyState title="No complaints filed" description="This resident has not reported any civic issues yet." />
          ) : (
            <div className="-mx-5 overflow-x-auto">
              <table className="w-full min-w-[520px] text-left text-sm">
                <thead>
                  <tr className="border-b border-border text-[11px] uppercase tracking-[0.08em] text-muted-foreground">
                    <th className="px-5 py-2 font-semibold">Complaint</th>
                    <th className="px-3 py-2 font-semibold">Category</th>
                    <th className="px-3 py-2 font-semibold">Status</th>
                    <th className="px-5 py-2 text-right font-semibold">Submitted</th>
                  </tr>
                </thead>
                <tbody>
                  {complaints.map((complaint) => (
                    <tr key={complaint.id} className="border-b border-border/70 last:border-0 hover:bg-muted/30">
                      <td className="px-5 py-2.5">
                        <Link
                          to="/complaints/$complaintId"
                          params={{ complaintId: complaint.id }}
                          className="font-semibold text-primary hover:underline"
                        >
                          {complaint.complaint_code}
                        </Link>
                      </td>
                      <td className="px-3 py-2.5 text-xs text-muted-foreground">
                        {complaintCategoryLabel(complaint.category)}
                      </td>
                      <td className="px-3 py-2.5">
                        <StatusBadge status={complaint.status} />
                      </td>
                      <td className="px-5 py-2.5 text-right text-xs text-muted-foreground">
                        {complaint.created_date
                          ? new Date(complaint.created_date).toLocaleDateString("en-GB", {
                              day: "2-digit",
                              month: "short",
                              timeZone: "UTC",
                            })
                          : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      </div>
    </>
  );
}