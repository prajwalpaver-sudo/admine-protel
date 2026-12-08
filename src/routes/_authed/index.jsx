import { useEffect } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  AlertTriangle,
  BellRing,
  Building2,
  CheckCircle2,
  ClipboardList,
  Clock,
  MapPin,
  Plus,
  Users,
} from "lucide-react";
import PageHeader from "@/components/portal/PageHeader";
import Panel from "@/components/portal/Panel";
import StatCard from "@/components/dashboard/StatCard";
import ComplaintTrendChart from "@/components/dashboard/ComplaintTrendChart";
import CategoryPieChart from "@/components/dashboard/CategoryPieChart";
import RecentComplaints from "@/components/dashboard/RecentComplaints";
import RecentAlerts from "@/components/dashboard/RecentAlerts";
import WardOverview from "@/components/dashboard/WardOverview";
import RecentActivity from "@/components/dashboard/RecentActivity";
import { ErrorState, LoadingState } from "@/components/portal/States";
import { Button } from "@/components/ui/button";
import useServerData from "@/hooks/useServerData";
import { getDashboardFn, recordLoginFn } from "@/lib/portal-fns";
import { alertCategoryLabel, complaintCategoryLabel } from "@/lib/labels";

export const Route = createFileRoute("/_authed/")({
  ssr: false,
  head: () => ({ meta: [{ title: "Dashboard · SmartCity Connect" }] }),
  component: DashboardPage,
});

function DashboardPage() {
  const dashboard = useServerData(getDashboardFn);

  // One audit entry per browser session, not on every visit to the dashboard.
  useEffect(() => {
    if (sessionStorage.getItem("sc-login-logged")) return;
    sessionStorage.setItem("sc-login-logged", "1");
    recordLoginFn({ data: {} }).catch(() => {});
  }, []);

  if (dashboard.loading) {
    return (
      <Panel>
        <LoadingState label="Loading city overview…" />
      </Panel>
    );
  }
  if (dashboard.error) {
    return (
      <Panel>
        <ErrorState message={dashboard.error} onRetry={dashboard.reload} />
      </Panel>
    );
  }

  const { stats, trend, categories, recentComplaints, recentAlerts, wardStats, departmentStats, activity } =
    dashboard.data;

  return (
    <>
      <PageHeader
        title="City overview"
        description="Live status of civic complaints, local alerts and ward performance across the city."
      >
        <Button variant="outline" asChild>
          <Link to="/analytics">View analytics</Link>
        </Button>
        <Button asChild>
          <Link to="/alerts">
            <Plus className="mr-1.5 h-4 w-4" />
            New alert
          </Link>
        </Button>
      </PageHeader>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Registered residents"
          value={stats.residents.toLocaleString("en-IN")}
          hint={`${stats.activeResidents} active accounts`}
          icon={Users}
          tone="blue"
        />
        <StatCard
          label="Total complaints"
          value={stats.totalComplaints.toLocaleString("en-IN")}
          hint="Across all wards"
          icon={ClipboardList}
          tone="navy"
        />
        <StatCard
          label="Pending complaints"
          value={stats.pending.toLocaleString("en-IN")}
          hint="Awaiting assignment or action"
          icon={Clock}
          tone="orange"
        />
        <StatCard
          label="Resolved complaints"
          value={stats.resolved.toLocaleString("en-IN")}
          hint={`${stats.resolutionRate}% resolution rate`}
          icon={CheckCircle2}
          tone="green"
        />
      </div>

      <div className="mt-4 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: "In progress", value: stats.inProgress, icon: AlertTriangle, tone: "text-orange-600 bg-orange-50" },
          { label: "Active alerts", value: stats.activeAlerts, icon: BellRing, tone: "text-blue-600 bg-blue-50" },
          { label: "Wards", value: stats.wards, icon: MapPin, tone: "text-violet-600 bg-violet-50" },
          { label: "Rejected", value: stats.rejected, icon: Building2, tone: "text-slate-600 bg-slate-100" },
        ].map((item) => (
          <div key={item.label} className="flex items-center gap-3 rounded-2xl border border-border bg-card p-4">
            <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${item.tone}`}>
              <item.icon className="h-[18px] w-[18px]" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-[11px] uppercase tracking-[0.1em] text-muted-foreground">{item.label}</p>
              <p className="font-heading text-lg font-bold leading-tight text-foreground">{item.value}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Panel
          title="Complaint statistics"
          description="Received vs resolved over the last 7 days"
          className="lg:col-span-2"
        >
          <ComplaintTrendChart data={trend} />
        </Panel>
        <Panel title="Category distribution" description="Complaints by civic category">
          <CategoryPieChart
            data={categories.map((row) => ({ name: complaintCategoryLabel(row.value), value: row.count }))}
          />
        </Panel>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Panel
          title="Recent complaints"
          description="Latest submissions from residents"
          className="lg:col-span-2"
          action={
            <Link to="/complaints" className="text-xs font-semibold text-primary hover:underline">
              View all
            </Link>
          }
        >
          <RecentComplaints
            complaints={recentComplaints.map((complaint) => ({
              ...complaint,
              category: complaintCategoryLabel(complaint.category),
            }))}
          />
        </Panel>
        <Panel
          title="Recent alerts"
          description="Published local announcements"
          action={
            <Link to="/alerts" className="text-xs font-semibold text-primary hover:underline">
              Manage
            </Link>
          }
        >
          <RecentAlerts
            alerts={recentAlerts.map((alert) => ({ ...alert, category: alertCategoryLabel(alert.category) }))}
          />
        </Panel>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Panel title="Ward-wise complaints" description="Complaint volume per ward" className="lg:col-span-2">
          <WardOverview wards={wardStats} />
        </Panel>
        <Panel title="Recent admin activity" description="Latest actions in the portal">
          <RecentActivity items={activity} />
        </Panel>
      </div>

      <div className="mt-4">
        <Panel title="Department performance" description="Recent complaints handled by each department">
          {!departmentStats.length ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              No complaints have been assigned to departments yet.
            </p>
          ) : (
            <div className="-mx-5 overflow-x-auto">
              <table className="w-full min-w-[520px] text-left text-sm">
                <thead>
                  <tr className="border-b border-border text-[11px] uppercase tracking-[0.08em] text-muted-foreground">
                    <th className="px-5 py-2 font-semibold">Department</th>
                    <th className="px-3 py-2 text-right font-semibold">Complaints</th>
                    <th className="px-3 py-2 text-right font-semibold">Open</th>
                    <th className="px-5 py-2 text-right font-semibold">Resolved</th>
                  </tr>
                </thead>
                <tbody>
                  {departmentStats.map((department) => (
                    <tr key={department.id} className="border-b border-border/70 last:border-0">
                      <td className="px-5 py-2.5 text-xs font-medium text-foreground">{department.name}</td>
                      <td className="px-3 py-2.5 text-right text-xs text-foreground">{department.total}</td>
                      <td className="px-3 py-2.5 text-right text-xs text-orange-600">{department.pending}</td>
                      <td className="px-5 py-2.5 text-right text-xs text-emerald-600">{department.resolved}</td>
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