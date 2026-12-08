import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Loader2, Pencil, Plus, UserCog, UserPlus } from "lucide-react";
import { toast } from "sonner";
import PageHeader from "@/components/portal/PageHeader";
import Panel from "@/components/portal/Panel";
import StatusBadge from "@/components/portal/StatusBadge";
import { EmptyState, ErrorState, LoadingState } from "@/components/portal/States";
import DepartmentFormDialog from "@/components/departments/DepartmentFormDialog";
import StaffAccessDialog from "@/components/departments/StaffAccessDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { base44 } from "@/api/base44Client";
import useServerData from "@/hooks/useServerData";
import { getReferenceDataFn, listDepartmentsFn } from "@/lib/portal-fns";
import { staffRoleLabelOf } from "@/lib/labels";

export const Route = createFileRoute("/_authed/departments")({
  ssr: false,
  head: () => ({ meta: [{ title: "Departments · SmartCity Connect" }] }),
  component: DepartmentsPage,
});

function DepartmentsPage() {
  const departments = useServerData(listDepartmentsFn);
  const reference = useServerData(getReferenceDataFn);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [accessOpen, setAccessOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviting, setInviting] = useState(false);

  const staff = reference.data?.staff || [];
  const wards = reference.data?.wards || [];

  const invite = async () => {
    if (!inviteEmail.trim()) return toast.error("Enter the officer's email address");
    setInviting(true);
    try {
      await base44.users.inviteUser(inviteEmail.trim(), "admin");
      toast.success("Invitation sent. Assign their department once they sign in.");
      setInviteEmail("");
      reference.reload();
    } catch (err) {
      toast.error(err?.message || "Could not send the invitation");
    } finally {
      setInviting(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Departments"
        description="Departments, their officers and resolution performance."
      >
        <Button variant="outline" onClick={() => setAccessOpen(true)}>
          <UserCog className="mr-1.5 h-4 w-4" />
          Manage access
        </Button>
        <Button
          onClick={() => {
            setEditing(null);
            setFormOpen(true);
          }}
        >
          <Plus className="mr-1.5 h-4 w-4" />
          Add department
        </Button>
      </PageHeader>

      <Panel title="Register a department officer" description="Invite a municipal officer to the admin portal">
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input
            type="email"
            value={inviteEmail}
            onChange={(event) => setInviteEmail(event.target.value)}
            placeholder="officer@city.gov.in"
            className="sm:max-w-sm"
          />
          <Button onClick={invite} disabled={inviting} variant="outline">
            {inviting ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <UserPlus className="mr-1.5 h-4 w-4" />}
            Send invitation
          </Button>
        </div>
      </Panel>

      <div className="mt-4">
        {departments.loading ? (
          <Panel>
            <LoadingState label="Loading departments…" />
          </Panel>
        ) : departments.error ? (
          <Panel>
            <ErrorState message={departments.error} onRetry={departments.reload} />
          </Panel>
        ) : !departments.data?.length ? (
          <Panel>
            <EmptyState
              title="No departments yet"
              description="Add Water Supply, Electricity, Roads and other departments to route complaints."
              action={<Button size="sm" onClick={() => setFormOpen(true)}>Add department</Button>}
            />
          </Panel>
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {departments.data.map((department) => (
              <div key={department.id} className="rounded-2xl border border-border bg-card p-5 shadow-sm shadow-slate-200/40">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="font-heading text-base font-semibold text-foreground">{department.name}</h3>
                      {department.code && (
                        <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                          {department.code}
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {department.head_name || "Department head not set"}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <StatusBadge status={department.status || "active"} />
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => {
                        setEditing(department);
                        setFormOpen(true);
                      }}
                      aria-label="Edit department"
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-4 gap-2 rounded-xl bg-muted/50 p-3 text-center">
                  <div>
                    <p className="font-heading text-sm font-bold text-foreground">{department.total}</p>
                    <p className="text-[10px] uppercase tracking-wide text-muted-foreground">Total</p>
                  </div>
                  <div>
                    <p className="font-heading text-sm font-bold text-orange-600">{department.pending}</p>
                    <p className="text-[10px] uppercase tracking-wide text-muted-foreground">Open</p>
                  </div>
                  <div>
                    <p className="font-heading text-sm font-bold text-emerald-600">{department.resolved}</p>
                    <p className="text-[10px] uppercase tracking-wide text-muted-foreground">Resolved</p>
                  </div>
                  <div>
                    <p className="font-heading text-sm font-bold text-foreground">
                      {department.avg_days === null ? "—" : `${department.avg_days}d`}
                    </p>
                    <p className="text-[10px] uppercase tracking-wide text-muted-foreground">Avg time</p>
                  </div>
                </div>

                <div className="mt-3">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">Officers</p>
                  {department.officers.length ? (
                    <ul className="mt-1.5 flex flex-wrap gap-1.5">
                      {department.officers.map((officer) => (
                        <li
                          key={officer.id}
                          className="rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary"
                        >
                          {officer.full_name || officer.email} · {staffRoleLabelOf(officer.staff_role || "department_officer")}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-1 text-xs text-muted-foreground">
                      No officers registered. Invite an officer and assign this department.
                    </p>
                  )}
                </div>

                <p className="mt-3 line-clamp-2 text-xs text-muted-foreground">
                  {department.description || "No responsibilities described."}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      <DepartmentFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        department={editing}
        onSaved={() => {
          departments.reload();
          reference.reload();
        }}
      />

      <StaffAccessDialog
        open={accessOpen}
        onOpenChange={setAccessOpen}
        staff={staff}
        wards={wards}
        departments={reference.data?.departments || []}
        onSaved={() => {
          reference.reload();
          departments.reload();
        }}
      />
    </>
  );
}