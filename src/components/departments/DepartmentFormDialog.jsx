import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { saveDepartmentFn } from "@/lib/portal-fns";

const EMPTY = {
  name: "",
  code: "",
  description: "",
  head_name: "",
  contact_email: "",
  contact_phone: "",
  status: "active",
};

export default function DepartmentFormDialog({ open, onOpenChange, department, onSaved }) {
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setForm(
      department
        ? {
            name: department.name || "",
            code: department.code || "",
            description: department.description || "",
            head_name: department.head_name || "",
            contact_email: department.contact_email || "",
            contact_phone: department.contact_phone || "",
            status: department.status || "active",
          }
        : EMPTY,
    );
  }, [open, department]);

  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  const submit = async () => {
    if (!form.name.trim()) return setError("Enter the department name.");
    setSaving(true);
    setError(null);
    try {
      await saveDepartmentFn({ data: { ...form, id: department?.id } });
      toast.success(department ? "Department updated" : "Department created");
      onOpenChange(false);
      onSaved();
    } catch (err) {
      setError(err?.message || "Could not save the department.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] max-w-xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{department ? "Edit department" : "Add department"}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="dept-name">Department name</Label>
              <Input
                id="dept-name"
                value={form.name}
                onChange={(event) => update("name", event.target.value)}
                placeholder="Water Supply Department"
                className="mt-1.5"
              />
            </div>
            <div>
              <Label htmlFor="dept-code">Code</Label>
              <Input
                id="dept-code"
                value={form.code}
                onChange={(event) => update("code", event.target.value)}
                placeholder="WSD"
                className="mt-1.5"
              />
            </div>
          </div>

          <div>
            <Label htmlFor="dept-desc">Responsibilities</Label>
            <textarea
              id="dept-desc"
              rows={3}
              value={form.description}
              onChange={(event) => update("description", event.target.value)}
              className="mt-1.5 w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring/40"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="dept-head">Department head</Label>
              <Input
                id="dept-head"
                value={form.head_name}
                onChange={(event) => update("head_name", event.target.value)}
                className="mt-1.5"
              />
            </div>
            <div>
              <Label htmlFor="dept-phone">Contact phone</Label>
              <Input
                id="dept-phone"
                value={form.contact_phone}
                onChange={(event) => update("contact_phone", event.target.value)}
                className="mt-1.5"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="dept-email">Contact email</Label>
              <Input
                id="dept-email"
                type="email"
                value={form.contact_email}
                onChange={(event) => update("contact_email", event.target.value)}
                className="mt-1.5"
              />
            </div>
            <div>
              <Label htmlFor="dept-status">Status</Label>
              <select
                id="dept-status"
                value={form.status}
                onChange={(event) => update("status", event.target.value)}
                className="mt-1.5 h-10 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring/40"
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
          </div>

          {error && <p className="rounded-md bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>}

          <div className="flex justify-end gap-2 pt-1">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button onClick={submit} disabled={saving}>
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {department ? "Save changes" : "Create department"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}