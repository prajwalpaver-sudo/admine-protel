import { useState } from "react";
import { Loader2, Send } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { assignComplaintFn } from "@/lib/portal-fns";
import { PRIORITIES } from "@/lib/labels";

const selectClass =
  "h-10 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring/40";

export default function AssignmentPanel({ complaint, departments, staff, onSaved }) {
  const [departmentId, setDepartmentId] = useState(complaint.department_id || "");
  const [officerId, setOfficerId] = useState(complaint.officer_id || "");
  const [priority, setPriority] = useState(complaint.priority || "medium");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  const officers = staff.filter(
    (member) => member.staff_role === "department_officer" && member.department_id === departmentId,
  );

  const submit = async () => {
    if (!departmentId) return toast.error("Select a department first");
    setSaving(true);
    try {
      const officer = officers.find((member) => member.id === officerId);
      await assignComplaintFn({
        data: {
          id: complaint.id,
          department_id: departmentId,
          officer_id: officerId,
          officer_name: officer?.name || "",
          priority,
          notes,
        },
      });
      toast.success("Complaint assigned");
      setNotes("");
      onSaved();
    } catch (err) {
      toast.error(err?.message || "Could not assign the complaint");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-3">
      <div>
        <Label htmlFor="dept">Department</Label>
        <select
          id="dept"
          value={departmentId}
          onChange={(event) => {
            setDepartmentId(event.target.value);
            setOfficerId("");
          }}
          className={`mt-1.5 ${selectClass}`}
        >
          <option value="">Select department</option>
          {departments.map((department) => (
            <option key={department.id} value={department.id}>
              {department.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <Label htmlFor="officer">Department officer</Label>
        <select
          id="officer"
          value={officerId}
          onChange={(event) => setOfficerId(event.target.value)}
          className={`mt-1.5 ${selectClass}`}
          disabled={!departmentId}
        >
          <option value="">Unassigned</option>
          {officers.map((officer) => (
            <option key={officer.id} value={officer.id}>
              {officer.name}
            </option>
          ))}
        </select>
        {departmentId && !officers.length && (
          <p className="mt-1 text-[11px] text-muted-foreground">
            No officers registered for this department yet.
          </p>
        )}
      </div>

      <div>
        <Label htmlFor="priority">Priority</Label>
        <select
          id="priority"
          value={priority}
          onChange={(event) => setPriority(event.target.value)}
          className={`mt-1.5 ${selectClass}`}
        >
          {PRIORITIES.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      <div>
        <Label htmlFor="notes">Assignment note</Label>
        <textarea
          id="notes"
          rows={2}
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          placeholder="Instructions for the field team (optional)"
          className="mt-1.5 w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring/40"
        />
      </div>

      <Button className="w-full" onClick={submit} disabled={saving}>
        {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}
        Assign complaint
      </Button>
    </div>
  );
}