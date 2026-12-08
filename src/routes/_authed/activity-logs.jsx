import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import PageHeader from "@/components/portal/PageHeader";
import Panel from "@/components/portal/Panel";
import { EmptyState, ErrorState, LoadingState } from "@/components/portal/States";
import { ExportButton, FilterSelect, SearchField, useDebouncedValue } from "@/components/portal/Filters";
import useServerData from "@/hooks/useServerData";
import { listActivityFn } from "@/lib/portal-fns";

export const Route = createFileRoute("/_authed/activity-logs")({
  ssr: false,
  head: () => ({ meta: [{ title: "Activity logs · SmartCity Connect" }] }),
  component: ActivityLogsPage,
});

const ACTIONS = [
  { value: "login", label: "Admin login" },
  { value: "alert_created", label: "Alert created" },
  { value: "alert_updated", label: "Alert edited" },
  { value: "alert_published", label: "Alert published" },
  { value: "alert_archived", label: "Alert archived" },
  { value: "alert_deleted", label: "Alert deleted" },
  { value: "complaint_assigned", label: "Complaint assigned" },
  { value: "complaint_status_changed", label: "Complaint status changed" },
  { value: "complaint_remark", label: "Complaint remark" },
  { value: "resident_updated", label: "Resident account changed" },
  { value: "ward_updated", label: "Ward changed" },
  { value: "department_updated", label: "Department changed" },
  { value: "officer_updated", label: "Officer access changed" },
  { value: "notification_sent", label: "Notification sent" },
  { value: "ai_knowledge_updated", label: "AI information changed" },
];

const ACTION_LABEL = Object.fromEntries(ACTIONS.map((action) => [action.value, action.label]));

function ActivityLogsPage() {
  const [search, setSearch] = useState("");
  const [action, setAction] = useState("");
  const debounced = useDebouncedValue(search);
  const logs = useServerData(listActivityFn, { search: debounced, action }, [debounced, action]);
  const rows = logs.data || [];

  const exportRows = [
    ["Administrator", "Email", "Action", "Description", "Date & time"],
    ...rows.map((log) => [
      log.admin_name,
      log.admin_email,
      ACTION_LABEL[log.action] || log.action,
      log.description,
      log.created_date,
    ]),
  ];

  return (
    <>
      <PageHeader
        title="Admin activity logs"
        description="Audit trail of logins, alert changes, complaint assignments and account changes."
      >
        <ExportButton rows={exportRows} filename="admin-activity.csv" />
      </PageHeader>

      <Panel bodyClassName="space-y-4">
        <div className="flex flex-wrap gap-2">
          <SearchField value={search} onChange={setSearch} placeholder="Search action or administrator…" />
          <FilterSelect value={action} onChange={setAction} placeholder="All actions" options={ACTIONS} />
        </div>

        {logs.loading ? (
          <LoadingState label="Loading activity…" />
        ) : logs.error ? (
          <ErrorState message={logs.error} onRetry={logs.reload} />
        ) : !rows.length ? (
          <EmptyState
            title="No activity recorded"
            description="Administrator actions are logged automatically as soon as they happen."
          />
        ) : (
          <div className="-mx-5 overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead>
                <tr className="border-y border-border bg-muted/40 text-[11px] uppercase tracking-[0.08em] text-muted-foreground">
                  <th className="px-5 py-2.5 font-semibold">Administrator</th>
                  <th className="px-3 py-2.5 font-semibold">Action</th>
                  <th className="px-3 py-2.5 font-semibold">Details</th>
                  <th className="px-5 py-2.5 text-right font-semibold">Date & time</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((log) => (
                  <tr key={log.id} className="border-b border-border/70 align-top hover:bg-muted/30">
                    <td className="px-5 py-3">
                      <p className="font-medium text-foreground">{log.admin_name}</p>
                      <p className="text-xs text-muted-foreground">{log.admin_email}</p>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3">
                      <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-primary">
                        {ACTION_LABEL[log.action] || log.action}
                      </span>
                    </td>
                    <td className="max-w-[380px] px-3 py-3 text-xs text-muted-foreground">{log.description}</td>
                    <td className="whitespace-nowrap px-5 py-3 text-right text-xs text-muted-foreground">
                      {log.created_date
                        ? new Date(log.created_date).toLocaleString("en-GB", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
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
    </>
  );
}