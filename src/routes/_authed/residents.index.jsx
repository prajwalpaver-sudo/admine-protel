import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronRight, Phone, ShieldAlert, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import PageHeader from "@/components/portal/PageHeader";
import Panel from "@/components/portal/Panel";
import StatusBadge from "@/components/portal/StatusBadge";
import { EmptyState, ErrorState, LoadingState } from "@/components/portal/States";
import { ExportButton, FilterSelect, SearchField, useDebouncedValue } from "@/components/portal/Filters";
import { Button } from "@/components/ui/button";
import useServerData from "@/hooks/useServerData";
import { getReferenceDataFn, listResidentsFn, setResidentStatusFn } from "@/lib/portal-fns";

export const Route = createFileRoute("/_authed/residents/")({
  ssr: false,
  head: () => ({ meta: [{ title: "Residents · SmartCity Connect" }] }),
  component: ResidentsPage,
});

function ResidentsPage() {
  const [search, setSearch] = useState("");
  const [wardId, setWardId] = useState("");
  const [status, setStatus] = useState("");
  const debounced = useDebouncedValue(search);

  const reference = useServerData(getReferenceDataFn);
  const residents = useServerData(listResidentsFn, { search: debounced, wardId, status }, [debounced, wardId, status]);
  const wards = reference.data?.wards || [];
  const wardName = (id) => {
    const ward = wards.find((entry) => entry.id === id);
    return ward ? `Ward ${ward.ward_number} · ${ward.name}` : "—";
  };

  const toggleStatus = async (resident) => {
    const next = (resident.account_status || "active") === "active" ? "suspended" : "active";
    try {
      await setResidentStatusFn({ data: { id: resident.id, account_status: next } });
      toast.success(next === "suspended" ? "Resident account suspended" : "Resident account reactivated");
      residents.reload();
    } catch (err) {
      toast.error(err?.message || "Could not update the account");
    }
  };

  const exportRows = [
    ["Resident ID", "Name", "Phone", "Email", "Ward", "Registered", "Status", "Complaints"],
    ...(residents.data || []).map((resident) => [
      resident.id,
      resident.full_name,
      resident.phone,
      resident.email,
      wardName(resident.ward_id),
      resident.created_date,
      resident.account_status,
      resident.complaint_count,
    ]),
  ];

  return (
    <>
      <PageHeader
        title="Residents"
        description="Registered resident accounts. Personal contact details are visible to authorised administrators only."
      >
        <ExportButton rows={exportRows} filename="residents.csv" />
      </PageHeader>

      <Panel bodyClassName="space-y-4">
        <div className="flex flex-wrap gap-2">
          <SearchField value={search} onChange={setSearch} placeholder="Search name, email or phone…" />
          <FilterSelect
            value={wardId}
            onChange={setWardId}
            placeholder="All wards"
            options={wards.map((ward) => ({ value: ward.id, label: `Ward ${ward.ward_number} · ${ward.name}` }))}
          />
          <FilterSelect
            value={status}
            onChange={setStatus}
            placeholder="All accounts"
            options={[
              { value: "active", label: "Active" },
              { value: "suspended", label: "Suspended" },
            ]}
          />
        </div>

        {residents.loading ? (
          <LoadingState label="Loading residents…" />
        ) : residents.error ? (
          <ErrorState message={residents.error} onRetry={residents.reload} />
        ) : !residents.data?.length ? (
          <EmptyState
            title="No residents found"
            description="Residents appear here after they register in the SmartCity Connect resident app."
          />
        ) : (
          <div className="-mx-5 overflow-x-auto">
            <table className="w-full min-w-[860px] text-left text-sm">
              <thead>
                <tr className="border-y border-border bg-muted/40 text-[11px] uppercase tracking-[0.08em] text-muted-foreground">
                  <th className="px-5 py-2.5 font-semibold">Resident</th>
                  <th className="px-3 py-2.5 font-semibold">Phone</th>
                  <th className="px-3 py-2.5 font-semibold">Ward</th>
                  <th className="px-3 py-2.5 font-semibold">Registered</th>
                  <th className="px-3 py-2.5 font-semibold">Complaints</th>
                  <th className="px-3 py-2.5 font-semibold">Account</th>
                  <th className="px-5 py-2.5 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {residents.data.map((resident) => (
                  <tr key={resident.id} className="border-b border-border/70 hover:bg-muted/30">
                    <td className="px-5 py-3">
                      <p className="font-semibold text-foreground">{resident.full_name}</p>
                      <p className="text-xs text-muted-foreground">{resident.email}</p>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-xs text-muted-foreground">
                      {resident.phone ? (
                        <span className="inline-flex items-center gap-1">
                          <Phone className="h-3 w-3" /> {resident.phone}
                        </span>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="px-3 py-3 text-xs text-muted-foreground">{wardName(resident.ward_id)}</td>
                    <td className="whitespace-nowrap px-3 py-3 text-xs text-muted-foreground">
                      {resident.created_date
                        ? new Date(resident.created_date).toLocaleDateString("en-GB", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                            timeZone: "UTC",
                          })
                        : "—"}
                    </td>
                    <td className="px-3 py-3 text-xs text-muted-foreground">{resident.complaint_count}</td>
                    <td className="px-3 py-3">
                      <StatusBadge status={resident.account_status} />
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <Button variant="ghost" size="sm" onClick={() => toggleStatus(resident)}>
                          {(resident.account_status || "active") === "active" ? (
                            <>
                              <ShieldAlert className="mr-1 h-3.5 w-3.5" /> Suspend
                            </>
                          ) : (
                            <>
                              <ShieldCheck className="mr-1 h-3.5 w-3.5" /> Activate
                            </>
                          )}
                        </Button>
                        <Link
                          to="/residents/$residentId"
                          params={{ residentId: resident.id }}
                          className="inline-flex items-center gap-0.5 text-xs font-semibold text-primary hover:underline"
                        >
                          View <ChevronRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>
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