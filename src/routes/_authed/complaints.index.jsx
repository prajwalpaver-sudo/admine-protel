import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
import PageHeader from "@/components/portal/PageHeader";
import Panel from "@/components/portal/Panel";
import StatusBadge from "@/components/portal/StatusBadge";
import { EmptyState, ErrorState, LoadingState } from "@/components/portal/States";
import { ExportButton, FilterSelect, SearchField, useDebouncedValue } from "@/components/portal/Filters";
import useServerData from "@/hooks/useServerData";
import { getReferenceDataFn, listComplaintsFn } from "@/lib/portal-fns";
import { COMPLAINT_CATEGORIES, COMPLAINT_STATUSES, PRIORITIES, complaintCategoryLabel, priorityLabel } from "@/lib/labels";

export const Route = createFileRoute("/_authed/complaints/")({
  ssr: false,
  head: () => ({ meta: [{ title: "Complaints · SmartCity Connect" }] }),
  validateSearch: (search) => ({ ward: search.ward || "", status: search.status || "" }),
  component: ComplaintsPage,
});

const PRIORITY_TONE = {
  low: "bg-slate-100 text-slate-600",
  medium: "bg-blue-50 text-blue-700",
  high: "bg-orange-50 text-orange-700",
  urgent: "bg-red-50 text-red-700",
};

function ComplaintsPage() {
  const initial = Route.useSearch();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState(initial.status || "");
  const [category, setCategory] = useState("");
  const [wardId, setWardId] = useState(initial.ward || "");
  const [departmentId, setDepartmentId] = useState("");
  const [priority, setPriority] = useState("");
  const debounced = useDebouncedValue(search);

  const reference = useServerData(getReferenceDataFn);
  const complaints = useServerData(
    listComplaintsFn,
    { search: debounced, status, category, wardId, departmentId, priority },
    [debounced, status, category, wardId, departmentId, priority],
  );

  const wards = reference.data?.wards || [];
  const departments = reference.data?.departments || [];
  const rows = complaints.data || [];

  const exportRows = [
    ["Complaint ID", "Resident", "Category", "Ward", "Location", "Submitted", "Priority", "Department", "Officer", "Status"],
    ...rows.map((complaint) => [
      complaint.complaint_code,
      complaint.resident_name,
      complaintCategoryLabel(complaint.category),
      complaint.ward_name,
      complaint.location_text,
      complaint.created_date,
      priorityLabel(complaint.priority),
      complaint.department_name,
      complaint.officer_name,
      complaint.status,
    ]),
  ];

  return (
    <>
      <PageHeader
        title="Complaints"
        description="Every civic complaint from residents, with assignment and resolution controls."
      >
        <ExportButton rows={exportRows} filename="complaints.csv" />
      </PageHeader>

      <Panel bodyClassName="space-y-4">
        <div className="flex flex-wrap gap-2">
          <SearchField value={search} onChange={setSearch} placeholder="Search ID, resident or location…" />
          <FilterSelect value={status} onChange={setStatus} placeholder="All statuses" options={COMPLAINT_STATUSES} />
          <FilterSelect value={category} onChange={setCategory} placeholder="All categories" options={COMPLAINT_CATEGORIES} />
          <FilterSelect
            value={wardId}
            onChange={setWardId}
            placeholder="All wards"
            options={wards.map((ward) => ({ value: ward.id, label: `Ward ${ward.ward_number} · ${ward.name}` }))}
          />
          <FilterSelect
            value={departmentId}
            onChange={setDepartmentId}
            placeholder="All departments"
            options={departments.map((department) => ({ value: department.id, label: department.name }))}
          />
          <FilterSelect value={priority} onChange={setPriority} placeholder="All priorities" options={PRIORITIES} />
        </div>

        {complaints.loading ? (
          <LoadingState label="Loading complaints…" />
        ) : complaints.error ? (
          <ErrorState message={complaints.error} onRetry={complaints.reload} />
        ) : !rows.length ? (
          <EmptyState
            title="No complaints match these filters"
            description="Complaints submitted by residents through the app appear here automatically."
          />
        ) : (
          <div className="-mx-5 overflow-x-auto">
            <table className="w-full min-w-[1180px] text-left text-sm">
              <thead>
                <tr className="border-y border-border bg-muted/40 text-[11px] uppercase tracking-[0.08em] text-muted-foreground">
                  <th className="px-5 py-2.5 font-semibold">Complaint</th>
                  <th className="px-3 py-2.5 font-semibold">Resident</th>
                  <th className="px-3 py-2.5 font-semibold">Category</th>
                  <th className="px-3 py-2.5 font-semibold">Description</th>
                  <th className="px-3 py-2.5 font-semibold">Ward</th>
                  <th className="px-3 py-2.5 font-semibold">Location</th>
                  <th className="px-3 py-2.5 font-semibold">Submitted</th>
                  <th className="px-3 py-2.5 font-semibold">Priority</th>
                  <th className="px-3 py-2.5 font-semibold">Department</th>
                  <th className="px-3 py-2.5 font-semibold">Officer</th>
                  <th className="px-3 py-2.5 font-semibold">Status</th>
                  <th className="px-5 py-2.5" />
                </tr>
              </thead>
              <tbody>
                {rows.map((complaint) => (
                  <tr key={complaint.id} className="border-b border-border/70 align-top hover:bg-muted/30">
                    <td className="whitespace-nowrap px-5 py-3 font-semibold text-foreground">
                      {complaint.complaint_code || "—"}
                    </td>
                    <td className="px-3 py-3 text-foreground">{complaint.resident_name || "Resident"}</td>
                    <td className="whitespace-nowrap px-3 py-3 text-muted-foreground">
                      {complaintCategoryLabel(complaint.category)}
                    </td>
                    <td className="max-w-[240px] px-3 py-3">
                      <p className="line-clamp-2 text-xs text-muted-foreground">{complaint.description}</p>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-xs text-muted-foreground">{complaint.ward_name || "—"}</td>
                    <td className="max-w-[160px] px-3 py-3">
                      <p className="line-clamp-2 text-xs text-muted-foreground">{complaint.location_text || "—"}</p>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-xs text-muted-foreground">
                      {complaint.created_date
                        ? new Date(complaint.created_date).toLocaleDateString("en-GB", {
                            day: "2-digit",
                            month: "short",
                            year: "2-digit",
                            timeZone: "UTC",
                          })
                        : "—"}
                    </td>
                    <td className="px-3 py-3">
                      <span
                        className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${PRIORITY_TONE[complaint.priority] || "bg-slate-100 text-slate-600"}`}
                      >
                        {priorityLabel(complaint.priority || "medium")}
                      </span>
                    </td>
                    <td className="max-w-[150px] px-3 py-3 text-xs text-muted-foreground">
                      {complaint.department_name || "Unassigned"}
                    </td>
                    <td className="max-w-[130px] px-3 py-3 text-xs text-muted-foreground">
                      {complaint.officer_name || "—"}
                    </td>
                    <td className="px-3 py-3">
                      <StatusBadge status={complaint.status} />
                    </td>
                    <td className="px-5 py-3 text-right">
                      <Link
                        to="/complaints/$complaintId"
                        params={{ complaintId: complaint.id }}
                        className="inline-flex items-center gap-0.5 text-xs font-semibold text-primary hover:underline"
                      >
                        Open <ChevronRight className="h-3.5 w-3.5" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </>
  );
}