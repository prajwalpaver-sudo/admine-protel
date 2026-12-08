import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import PageHeader from "@/components/portal/PageHeader";
import Panel from "@/components/portal/Panel";
import StatusBadge from "@/components/portal/StatusBadge";
import PrivateImage from "@/components/portal/PrivateImage";
import { ErrorState, LoadingState } from "@/components/portal/States";
import AssignmentPanel from "@/components/complaints/AssignmentPanel";
import StatusPanel from "@/components/complaints/StatusPanel";
import RemarkPanel from "@/components/complaints/RemarkPanel";
import HistoryTimeline from "@/components/complaints/HistoryTimeline";
import LocationMap from "@/components/complaints/LocationMap";
import useServerData from "@/hooks/useServerData";
import { getComplaintFn, getReferenceDataFn } from "@/lib/portal-fns";
import { complaintCategoryLabel, priorityLabel } from "@/lib/labels";

export const Route = createFileRoute("/_authed/complaints/$complaintId")({
  ssr: false,
  head: () => ({ meta: [{ title: "Complaint details · SmartCity Connect" }] }),
  component: ComplaintDetailPage,
});

function DetailRow({ label, value }) {
  return (
    <div className="flex items-start justify-between gap-3 py-2">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="max-w-[60%] text-right text-xs font-medium text-foreground">{value || "—"}</p>
    </div>
  );
}

function ComplaintDetailPage() {
  const { complaintId } = Route.useParams();
  const detail = useServerData(getComplaintFn, { id: complaintId }, [complaintId]);
  const reference = useServerData(getReferenceDataFn);

  if (detail.loading) {
    return (
      <Panel>
        <LoadingState label="Loading complaint…" />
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

  const complaint = detail.data.complaint;
  const departments = reference.data?.departments || [];
  const staff = reference.data?.staff || [];

  return (
    <>
      <Link to="/complaints" className="mb-4 inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline">
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to complaints
      </Link>

      <PageHeader title={complaint.complaint_code || "Complaint"} description={complaint.location_text}>
        <StatusBadge status={complaint.status} />
      </PageHeader>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Panel title="Complaint details" description={`Submitted by ${complaint.resident_name || "Resident"}`}>
            <p className="whitespace-pre-line text-sm leading-relaxed text-foreground">{complaint.description}</p>

            {!!complaint.photo_urls?.length && (
              <div className="mt-4">
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                  Resident photographs
                </p>
                <div className="flex flex-wrap gap-2">
                  {complaint.photo_urls.map((uri) => (
                    <PrivateImage
                      key={uri}
                      fileUri={uri}
                      className="h-24 w-24 overflow-hidden rounded-lg border border-border"
                    />
                  ))}
                </div>
              </div>
            )}

            {!!complaint.resolution_photo_urls?.length && (
              <div className="mt-4">
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                  Resolution photographs
                </p>
                <div className="flex flex-wrap gap-2">
                  {complaint.resolution_photo_urls.map((uri) => (
                    <PrivateImage
                      key={uri}
                      fileUri={uri}
                      className="h-24 w-24 overflow-hidden rounded-lg border border-border"
                    />
                  ))}
                </div>
              </div>
            )}

            <div className="mt-4">
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                Reported location
              </p>
              <LocationMap
                latitude={complaint.latitude}
                longitude={complaint.longitude}
                label={complaint.location_text}
              />
            </div>
          </Panel>

          <Panel title="Complaint history" description="Every status change, assignment and note with timestamps">
            <HistoryTimeline updates={detail.data.updates} />
          </Panel>
        </div>

        <div className="space-y-4">
          <Panel title="Summary">
            <div className="divide-y divide-border/70">
              <DetailRow label="Category" value={complaintCategoryLabel(complaint.category)} />
              <DetailRow label="Ward" value={complaint.ward_name} />
              <DetailRow label="Priority" value={priorityLabel(complaint.priority || "medium")} />
              <DetailRow label="Department" value={complaint.department_name} />
              <DetailRow label="Officer" value={complaint.officer_name} />
              <DetailRow label="Resident" value={complaint.resident_name} />
              <DetailRow label="Contact" value={complaint.resident_phone} />
              <DetailRow
                label="Submitted"
                value={
                  complaint.created_date
                    ? new Date(complaint.created_date).toLocaleDateString("en-GB", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                        timeZone: "UTC",
                      })
                    : "—"
                }
              />
            </div>
          </Panel>

          <Panel title="Assign complaint" description="Route this complaint to a department and officer">
            <AssignmentPanel
              complaint={complaint}
              departments={departments}
              staff={staff}
              onSaved={detail.reload}
            />
          </Panel>

          <Panel title="Update status" description="Status changes are logged with your name and time">
            <StatusPanel complaint={complaint} onSaved={detail.reload} />
          </Panel>

          <Panel title="Add remark" description="Internal notes are hidden from residents">
            <RemarkPanel complaint={complaint} onSaved={detail.reload} />
          </Panel>
        </div>
      </div>
    </>
  );
}