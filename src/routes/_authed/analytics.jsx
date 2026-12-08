import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { CheckCircle2, Clock, ClipboardList, Eye } from "lucide-react";
import PageHeader from "@/components/portal/PageHeader";
import Panel from "@/components/portal/Panel";
import StatCard from "@/components/dashboard/StatCard";
import { EmptyState, ErrorState, LoadingState } from "@/components/portal/States";
import { ExportButton } from "@/components/portal/Filters";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import useServerData from "@/hooks/useServerData";
import { getAnalyticsFn } from "@/lib/portal-fns";
import { complaintCategoryLabel } from "@/lib/labels";

export const Route = createFileRoute("/_authed/analytics")({
  ssr: false,
  head: () => ({ meta: [{ title: "Analytics · SmartCity Connect" }] }),
  component: AnalyticsPage,
});

const toDateInput = (date) => date.toISOString().slice(0, 10);
const DEFAULT_FROM = toDateInput(new Date(Date.now() - 29 * 86400000));
const DEFAULT_TO = toDateInput(new Date());

const COLORS = ["#2563eb", "#10b981", "#f59e0b", "#8b5cf6", "#ef4444", "#0ea5e9", "#64748b"];

function AnalyticsPage() {
  const [from, setFrom] = useState(DEFAULT_FROM);
  const [to, setTo] = useState(DEFAULT_TO);
  const analytics = useServerData(getAnalyticsFn, { from, to }, [from, to]);
  const data = analytics.data;

  const csv = data
    ? [
        ["Metric", "Value"],
        ["Complaints", data.totals.complaints],
        ["Resolved", data.totals.resolved],
        ["Pending", data.totals.pending],
        ["Rejected", data.totals.rejected],
        ["Average resolution days", data.totals.avgResolutionDays ?? ""],
        ["Published alerts", data.totals.publishedAlerts],
        ["Alert views", data.totals.alertViews],
        [],
        ["Ward", "Total", "Resolved", "Pending"],
        ...data.byWard.map((row) => [row.label, row.total, row.resolved, row.pending]),
        [],
        ["Department", "Total", "Resolved", "Avg days"],
        ...data.byDepartment.map((row) => [row.label, row.total, row.resolved, row.avg_days ?? ""]),
        [],
        ["Category", "Complaints"],
        ...data.byCategory.map((row) => [complaintCategoryLabel(row.value), row.count]),
      ]
    : [];

  return (
    <>
      <PageHeader
        title="Analytics & reports"
        description="Complaint volumes, resolution performance and alert engagement for the selected period."
      >
        <ExportButton rows={csv} filename={`smartcity-analytics-${from}-to-${to}.csv`} />
      </PageHeader>

      <Panel className="mb-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div>
            <Label htmlFor="from">From</Label>
            <Input id="from" type="date" value={from} onChange={(event) => setFrom(event.target.value)} className="mt-1.5" />
          </div>
          <div>
            <Label htmlFor="to">To</Label>
            <Input id="to" type="date" value={to} onChange={(event) => setTo(event.target.value)} className="mt-1.5" />
          </div>
          <Button
            variant="outline"
            onClick={() => {
              setFrom(toDateInput(new Date(Date.now() - 6 * 86400000)));
              setTo(toDateInput(new Date()));
            }}
          >
            Last 7 days
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              setFrom(toDateInput(new Date(Date.now() - 29 * 86400000)));
              setTo(toDateInput(new Date()));
            }}
          >
            Last 30 days
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              setFrom(toDateInput(new Date(Date.now() - 89 * 86400000)));
              setTo(toDateInput(new Date()));
            }}
          >
            Last 90 days
          </Button>
        </div>
      </Panel>

      {analytics.loading ? (
        <Panel>
          <LoadingState label="Crunching the numbers…" />
        </Panel>
      ) : analytics.error ? (
        <Panel>
          <ErrorState message={analytics.error} onRetry={analytics.reload} />
        </Panel>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Complaints" value={data.totals.complaints} hint={`${data.range.from} → ${data.range.to}`} icon={ClipboardList} tone="blue" />
            <StatCard label="Resolved" value={data.totals.resolved} hint="Closed in this period" icon={CheckCircle2} tone="green" />
            <StatCard label="Pending" value={data.totals.pending} hint="Still open" icon={Clock} tone="orange" />
            <StatCard
              label="Avg. resolution"
              value={data.totals.avgResolutionDays === null ? "—" : `${data.totals.avgResolutionDays}d`}
              hint="From submission to closure"
              icon={Clock}
              tone="violet"
            />
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
            <Panel title="Daily complaints" description="Complaints received per day" className="lg:col-span-2">
              {!data.daily.length ? (
                <EmptyState title="No complaints in this period" />
              ) : (
                <div className="h-[260px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.daily} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="4 4" stroke="hsl(214 32% 91%)" vertical={false} />
                      <XAxis dataKey="date" tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: "#64748b" }} />
                      <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "#64748b" }} allowDecimals={false} />
                      <Tooltip contentStyle={{ borderRadius: 12, fontSize: 12, border: "1px solid hsl(214 32% 91%)" }} />
                      <Bar dataKey="count" name="Complaints" fill="hsl(221 83% 53%)" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </Panel>

            <Panel title="Category statistics" description="Complaints by category">
              {!data.byCategory.length ? (
                <EmptyState title="No categories yet" />
              ) : (
                <ul className="space-y-2.5">
                  {data.byCategory
                    .slice()
                    .sort((a, b) => b.count - a.count)
                    .map((row, index) => {
                      const max = Math.max(...data.byCategory.map((entry) => entry.count), 1);
                      return (
                        <li key={row.value}>
                          <div className="mb-1 flex justify-between text-xs">
                            <span className="font-medium text-foreground">{complaintCategoryLabel(row.value)}</span>
                            <span className="text-muted-foreground">{row.count}</span>
                          </div>
                          <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                            <div
                              className="h-full rounded-full"
                              style={{
                                width: `${Math.max(4, (row.count / max) * 100)}%`,
                                backgroundColor: COLORS[index % COLORS.length],
                              }}
                            />
                          </div>
                        </li>
                      );
                    })}
                </ul>
              )}
            </Panel>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Panel title="Ward-wise complaints" description="Volume and resolution per ward">
              {!data.byWard.length ? (
                <EmptyState title="No ward data" />
              ) : (
                <div className="-mx-5 overflow-x-auto">
                  <table className="w-full min-w-[420px] text-left text-sm">
                    <thead>
                      <tr className="border-b border-border text-[11px] uppercase tracking-[0.08em] text-muted-foreground">
                        <th className="px-5 py-2 font-semibold">Ward</th>
                        <th className="px-3 py-2 text-right font-semibold">Total</th>
                        <th className="px-3 py-2 text-right font-semibold">Resolved</th>
                        <th className="px-5 py-2 text-right font-semibold">Pending</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.byWard.map((row) => (
                        <tr key={row.id} className="border-b border-border/70 last:border-0">
                          <td className="px-5 py-2 text-xs text-foreground">{row.label}</td>
                          <td className="px-3 py-2 text-right text-xs font-semibold text-foreground">{row.total}</td>
                          <td className="px-3 py-2 text-right text-xs text-emerald-600">{row.resolved}</td>
                          <td className="px-5 py-2 text-right text-xs text-orange-600">{row.pending}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Panel>

            <Panel title="Department performance" description="Workload and average resolution time">
              {!data.byDepartment.length ? (
                <EmptyState title="No department data" />
              ) : (
                <div className="-mx-5 overflow-x-auto">
                  <table className="w-full min-w-[420px] text-left text-sm">
                    <thead>
                      <tr className="border-b border-border text-[11px] uppercase tracking-[0.08em] text-muted-foreground">
                        <th className="px-5 py-2 font-semibold">Department</th>
                        <th className="px-3 py-2 text-right font-semibold">Total</th>
                        <th className="px-3 py-2 text-right font-semibold">Resolved</th>
                        <th className="px-5 py-2 text-right font-semibold">Avg days</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.byDepartment.map((row) => (
                        <tr key={row.id} className="border-b border-border/70 last:border-0">
                          <td className="px-5 py-2 text-xs text-foreground">{row.label}</td>
                          <td className="px-3 py-2 text-right text-xs font-semibold text-foreground">{row.total}</td>
                          <td className="px-3 py-2 text-right text-xs text-emerald-600">{row.resolved}</td>
                          <td className="px-5 py-2 text-right text-xs text-muted-foreground">
                            {row.avg_days === null ? "—" : `${row.avg_days}d`}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Panel>
          </div>

          <div className="mt-4">
            <Panel
              title="Alert engagement"
              description={`${data.totals.publishedAlerts} published alerts · ${data.totals.alertViews} resident views`}
            >
              {!data.alertEngagement.length ? (
                <EmptyState title="No alerts published yet" icon={Eye} />
              ) : (
                <div className="h-[240px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={data.alertEngagement.map((alert) => ({
                        name: alert.title.length > 22 ? `${alert.title.slice(0, 22)}…` : alert.title,
                        views: alert.views,
                      }))}
                      layout="vertical"
                      margin={{ top: 4, right: 12, left: 8, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="4 4" stroke="hsl(214 32% 91%)" horizontal={false} />
                      <XAxis type="number" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "#64748b" }} allowDecimals={false} />
                      <YAxis
                        type="category"
                        dataKey="name"
                        width={140}
                        tickLine={false}
                        axisLine={false}
                        tick={{ fontSize: 10, fill: "#64748b" }}
                      />
                      <Tooltip contentStyle={{ borderRadius: 12, fontSize: 12, border: "1px solid hsl(214 32% 91%)" }} />
                      <Bar dataKey="views" name="Views" radius={[0, 4, 4, 0]}>
                        {data.alertEngagement.map((alert, index) => (
                          <Cell key={alert.id} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </Panel>
          </div>
        </>
      )}
    </>
  );
}