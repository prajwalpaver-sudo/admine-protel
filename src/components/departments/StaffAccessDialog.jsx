import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { STAFF_ROLES } from "@/lib/labels";
import { updateStaffAccessFn } from "@/lib/portal-fns";

const selectClass =
  "h-10 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring/40";

export default function StaffAccessDialog({ open, onOpenChange, staff, wards, departments, onSaved }) {
  const [memberId, setMemberId] = useState("");
  const [staffRole, setStaffRole] = useState("ward_admin");
  const [wardIds, setWardIds] = useState([]);
  const [departmentId, setDepartmentId] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setMemberId("");
    setStaffRole("ward_admin");
    setWardIds([]);
    setDepartmentId("");
  }, [open]);

  const selected = staff.find((member) => member.id === memberId);

  useEffect(() => {
    if (!selected) return;
    setStaffRole(selected.staff_role || "ward_admin");
    setWardIds(selected.ward_ids || []);
    setDepartmentId(selected.department_id || "");
  }, [selected]);

  const toggleWard = (id) =>
    setWardIds((current) => (current.includes(id) ? current.filter((entry) => entry !== id) : [...current, id]));

  const submit = async () => {
    if (!memberId) return toast.error("Select an administrator first");
    if (staffRole === "department_officer" && !departmentId) return toast.error("Select the officer's department");
    if (staffRole === "ward_admin" && !wardIds.length) return toast.error("Assign at least one ward");
    setSaving(true);
    try {
      await updateStaffAccessFn({
        data: { user_id: memberId, staff_role: staffRole, department_id: departmentId, ward_ids: wardIds },
      });
      toast.success("Portal access updated");
      onOpenChange(false);
      onSaved();
    } catch (err) {
      toast.error(err?.message || "Could not update access");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] max-w-lg overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Manage portal access</DialogTitle>
        </DialogHeader>

        <div className="space-y-3">
          <div>
            <Label htmlFor="member">Administrator</Label>
            <select
              id="member"
              value={memberId}
              onChange={(event) => setMemberId(event.target.value)}
              className={`mt-1.5 ${selectClass}`}
            >
              <option value="">Select administrator</option>
              {staff.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.name} ({member.email})
                </option>
              ))}
            </select>
          </div>

          <div>
            <Label htmlFor="role">Portal role</Label>
            <select
              id="role"
              value={staffRole}
              onChange={(event) => setStaffRole(event.target.value)}
              className={`mt-1.5 ${selectClass}`}
            >
              {STAFF_ROLES.map((role) => (
                <option key={role.value} value={role.value}>
                  {role.label}
                </option>
              ))}
            </select>
          </div>

          {staffRole === "department_officer" && (
            <div>
              <Label htmlFor="staff-dept">Department</Label>
              <select
                id="staff-dept"
                value={departmentId}
                onChange={(event) => setDepartmentId(event.target.value)}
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
          )}

          {staffRole === "ward_admin" && (
            <div>
              <Label>Assigned wards</Label>
              <div className="mt-1.5 grid max-h-44 gap-1 overflow-y-auto rounded-md border border-border p-2 sm:grid-cols-2">
                {wards.map((ward) => (
                  <label
                    key={ward.id}
                    className="flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 text-sm hover:bg-muted"
                  >
                    <input
                      type="checkbox"
                      checked={wardIds.includes(ward.id)}
                      onChange={() => toggleWard(ward.id)}
                      className="h-4 w-4 rounded border-input accent-[hsl(221_83%_53%)]"
                    />
                    <span className="truncate">
                      Ward {ward.ward_number} · {ward.name}
                    </span>
                  </label>
                ))}
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-1">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button onClick={submit} disabled={saving}>
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save access
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}