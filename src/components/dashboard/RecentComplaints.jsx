import { Link } from "@tanstack/react-router";
import StatusBadge from "@/components/portal/StatusBadge";

export default function RecentComplaints({ complaints = [] }) {
  if (!complaints.length) {
    return <p className="py-8 text-center text-sm text-muted-foreground">No complaints received yet.</p>;
  }

  return (
    <div className="-mx-5 overflow-x-auto">
      <table className="w-full min-w-[620px] text-left text-sm">
        <thead>
          <tr className="border-b border-border text-[11px] uppercase tracking-[0.1em] text-muted-foreground">
            <th className="px-5 py-2.5 font-semibold">Complaint</th>
            <th className="px-3 py-2.5 font-semibold">Resident</th>
            <th className="px-3 py-2.5 font-semibold">Category</th>
            <th className="px-3 py-2.5 font-semibold">Ward</th>
            <th className="px-3 py-2.5 font-semibold">Status</th>
            <th className="px-5 py-2.5 text-right font-semibold">Date</th>
          </tr>
        </thead>
        <tbody>
          {complaints.map((complaint) => (
            <tr key={complaint.id} className="border-b border-border/70 last:border-0 hover:bg-muted/40">
              <td className="px-5 py-3">
                <Link
                  to="/complaints/$complaintId"
                  params={{ complaintId: complaint.id }}
                  className="font-semibold text-primary hover:underline"
                >
                  {complaint.complaint_code}
                </Link>
              </td>
              <td className="px-3 py-3 text-foreground">{complaint.resident_name}</td>
              <td className="px-3 py-3 text-muted-foreground">{complaint.category}</td>
              <td className="px-3 py-3 text-muted-foreground">{complaint.ward_name}</td>
              <td className="px-3 py-3">
                <StatusBadge status={complaint.status} />
              </td>
              <td className="px-5 py-3 text-right text-xs text-muted-foreground">{complaint.submitted_on}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}