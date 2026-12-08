import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import ImageUploader from "@/components/portal/ImageUploader";
import { ALERT_CATEGORIES, SEVERITIES } from "@/lib/labels";
import { saveAlertFn } from "@/lib/portal-fns";

const EMPTY = {
  title: "",
  description: "",
  category: "",
  severity: "medium",
  ward_ids: [],
  start_date: "",
  end_date: "",
  image_urls: [],
};

const fieldClass = "h-10 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring/40";

export default function AlertFormDialog({ open, onOpenChange, alert, wards, onSaved }) {
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setForm(
      alert
        ? {
            title: alert.title || "",
            description: alert.description || "",
            category: alert.category || "",
            severity: alert.severity || "medium",
            ward_ids: alert.ward_ids || [],
            start_date: alert.start_date ? alert.start_date.slice(0, 16) : "",
            end_date: alert.end_date ? alert.end_date.slice(0, 16) : "",
            image_urls: alert.image_urls || [],
          }
        : EMPTY,
    );
  }, [open, alert]);

  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  const toggleWard = (id) =>
    update("ward_ids", form.ward_ids.includes(id) ? form.ward_ids.filter((w) => w !== id) : [...form.ward_ids, id]);

  const submit = async (status) => {
    setError(null);
    if (!form.title.trim()) return setError("Enter an alert title.");
    if (!form.description.trim()) return setError("Enter the alert details.");
    if (!form.category) return setError("Select an alert category.");
    if (!form.ward_ids.length) return setError("Select at least one affected ward.");
    setSaving(true);
    try {
      await saveAlertFn({ data: { ...form, id: alert?.id, status } });
      toast.success(status === "published" ? "Alert published to residents" : "Alert saved as draft");
      onOpenChange(false);
      onSaved();
    } catch (err) {
      setError(err?.message || "Could not save the alert.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{alert ? "Edit alert" : "Create local alert"}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div>
            <Label htmlFor="alert-title">Title</Label>
            <Input
              id="alert-title"
              value={form.title}
              onChange={(event) => update("title", event.target.value)}
              placeholder="Water supply interruption in Ward 4"
              className="mt-1.5"
            />
          </div>

          <div>
            <Label htmlFor="alert-desc">Details for residents</Label>
            <textarea
              id="alert-desc"
              value={form.description}
              onChange={(event) => update("description", event.target.value)}
              rows={4}
              placeholder="Explain what is happening, the affected area and what residents should do."
              className="mt-1.5 w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring/40"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="alert-cat">Category</Label>
              <select
                id="alert-cat"
                value={form.category}
                onChange={(event) => update("category", event.target.value)}
                className={`mt-1.5 ${fieldClass}`}
              >
                <option value="">Select category</option>
                {ALERT_CATEGORIES.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <Label htmlFor="alert-sev">Severity</Label>
              <select
                id="alert-sev"
                value={form.severity}
                onChange={(event) => update("severity", event.target.value)}
                className={`mt-1.5 ${fieldClass}`}
              >
                {SEVERITIES.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <Label>Affected wards</Label>
            <div className="mt-1.5 grid max-h-40 gap-1 overflow-y-auto rounded-md border border-border p-2 sm:grid-cols-2">
              {wards.length === 0 && <p className="p-2 text-xs text-muted-foreground">No wards configured yet.</p>}
              {wards.map((ward) => (
                <label
                  key={ward.id}
                  className="flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 text-sm hover:bg-muted"
                >
                  <input
                    type="checkbox"
                    checked={form.ward_ids.includes(ward.id)}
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

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="alert-start">Start</Label>
              <Input
                id="alert-start"
                type="datetime-local"
                value={form.start_date}
                onChange={(event) => update("start_date", event.target.value)}
                className="mt-1.5"
              />
            </div>
            <div>
              <Label htmlFor="alert-end">Expected end</Label>
              <Input
                id="alert-end"
                type="datetime-local"
                value={form.end_date}
                onChange={(event) => update("end_date", event.target.value)}
                className="mt-1.5"
              />
            </div>
          </div>

          <div>
            <Label>Images (optional)</Label>
            <div className="mt-1.5">
              <ImageUploader
                kind="public"
                value={form.image_urls}
                onChange={(urls) => update("image_urls", urls)}
                label="Add image"
              />
            </div>
          </div>

          {error && <p className="rounded-md bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>}

          <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
            <Button variant="outline" onClick={() => submit("draft")} disabled={saving}>
              Save as draft
            </Button>
            <Button onClick={() => submit("published")} disabled={saving}>
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Publish alert
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}