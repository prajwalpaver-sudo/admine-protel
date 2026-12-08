import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { saveWardFn } from "@/lib/portal-fns";

const EMPTY = {
  ward_number: "",
  name: "",
  zone: "",
  boundary_description: "",
  latitude: "",
  longitude: "",
  population: "",
  status: "active",
};

export default function WardFormDialog({ open, onOpenChange, ward, onSaved }) {
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setForm(
      ward
        ? {
            ward_number: ward.ward_number ?? "",
            name: ward.name || "",
            zone: ward.zone || "",
            boundary_description: ward.boundary_description || "",
            latitude: ward.latitude ?? "",
            longitude: ward.longitude ?? "",
            population: ward.population ?? "",
            status: ward.status || "active",
          }
        : EMPTY,
    );
  }, [open, ward]);

  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  const submit = async () => {
    if (!form.ward_number) return setError("Enter the ward number.");
    if (!form.name.trim()) return setError("Enter the ward name.");
    setSaving(true);
    setError(null);
    try {
      await saveWardFn({ data: { ...form, id: ward?.id } });
      toast.success(ward ? "Ward updated" : "Ward added");
      onOpenChange(false);
      onSaved();
    } catch (err) {
      setError(err?.message || "Could not save the ward.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] max-w-xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{ward ? "Edit ward" : "Add ward"}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="ward-number">Ward number</Label>
              <Input
                id="ward-number"
                type="number"
                value={form.ward_number}
                onChange={(event) => update("ward_number", event.target.value)}
                className="mt-1.5"
              />
            </div>
            <div>
              <Label htmlFor="ward-name">Ward name</Label>
              <Input
                id="ward-name"
                value={form.name}
                onChange={(event) => update("name", event.target.value)}
                placeholder="Jayanagar"
                className="mt-1.5"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="ward-zone">Zone</Label>
              <Input
                id="ward-zone"
                value={form.zone}
                onChange={(event) => update("zone", event.target.value)}
                placeholder="South Zone"
                className="mt-1.5"
              />
            </div>
            <div>
              <Label htmlFor="ward-pop">Population</Label>
              <Input
                id="ward-pop"
                type="number"
                value={form.population}
                onChange={(event) => update("population", event.target.value)}
                className="mt-1.5"
              />
            </div>
          </div>

          <div>
            <Label htmlFor="ward-boundary">Boundaries & landmarks</Label>
            <textarea
              id="ward-boundary"
              rows={3}
              value={form.boundary_description}
              onChange={(event) => update("boundary_description", event.target.value)}
              placeholder="North: 12th Main Road, South: Ring Road, East: Lake, West: Market"
              className="mt-1.5 w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring/40"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="ward-lat">Centre latitude</Label>
              <Input
                id="ward-lat"
                value={form.latitude}
                onChange={(event) => update("latitude", event.target.value)}
                placeholder="12.9352"
                className="mt-1.5"
              />
            </div>
            <div>
              <Label htmlFor="ward-lng">Centre longitude</Label>
              <Input
                id="ward-lng"
                value={form.longitude}
                onChange={(event) => update("longitude", event.target.value)}
                placeholder="77.6245"
                className="mt-1.5"
              />
            </div>
          </div>

          <div>
            <Label htmlFor="ward-status">Status</Label>
            <select
              id="ward-status"
              value={form.status}
              onChange={(event) => update("status", event.target.value)}
              className="mt-1.5 h-10 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring/40"
            >
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>

          {error && <p className="rounded-md bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>}

          <div className="flex justify-end gap-2 pt-1">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button onClick={submit} disabled={saving}>
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {ward ? "Save changes" : "Add ward"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}