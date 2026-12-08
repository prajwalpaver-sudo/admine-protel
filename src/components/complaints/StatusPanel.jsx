import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import ImageUploader from "@/components/portal/ImageUploader";
import { changeComplaintStatusFn } from "@/lib/portal-fns";
import { COMPLAINT_STATUSES } from "@/lib/labels";

const selectClass =
  "h-10 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring/40";

export default function StatusPanel({ complaint, onSaved }) {
  const [status, setStatus] = useState(complaint.status);
  const [note, setNote] = useState("");
  const [isPublic, setIsPublic] = useState(true);
  const [resolutionNotes, setResolutionNotes] = useState(complaint.resolution_notes || "");
  const [photos, setPhotos] = useState([]);
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    if (status === complaint.status && !note.trim() && !photos.length) {
      return toast.error("Change the status or add a note first");
    }
    setSaving(true);
    try {
      await changeComplaintStatusFn({
        data: {
          id: complaint.id,
          status,
          note,
          is_public: isPublic,
          resolution_notes: status === "resolved" ? resolutionNotes : "",
          resolution_photos: status === "resolved" ? photos : [],
        },
      });
      toast.success("Complaint status updated");
      setNote("");
      setPhotos([]);
      onSaved();
    } catch (err) {
      toast.error(err?.message || "Could not update the status");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-3">
      <div>
        <Label htmlFor="status">New status</Label>
        <select
          id="status"
          value={status}
          onChange={(event) => setStatus(event.target.value)}
          className={`mt-1.5 ${selectClass}`}
        >
          {COMPLAINT_STATUSES.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      {status === "resolved" && (
        <>
          <div>
            <Label htmlFor="resolution">Resolution summary (shared with resident)</Label>
            <textarea
              id="resolution"
              rows={3}
              value={resolutionNotes}
              onChange={(event) => setResolutionNotes(event.target.value)}
              placeholder="What was done to resolve this complaint?"
              className="mt-1.5 w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring/40"
            />
          </div>
          <div>
            <Label>Resolution photographs</Label>
            <div className="mt-1.5">
              <ImageUploader value={photos} onChange={setPhotos} label="Add photo" />
            </div>
          </div>
        </>
      )}

      <div>
        <Label htmlFor="note">Update note</Label>
        <textarea
          id="note"
          rows={2}
          value={note}
          onChange={(event) => setNote(event.target.value)}
          placeholder="Optional message for the resident"
          className="mt-1.5 w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring/40"
        />
      </div>

      <label className="flex items-center gap-2 text-xs text-muted-foreground">
        <input
          type="checkbox"
          checked={isPublic}
          onChange={(event) => setIsPublic(event.target.checked)}
          className="h-4 w-4 rounded border-input accent-[hsl(221_83%_53%)]"
        />
        Show this update to the resident
      </label>

      <Button className="w-full" onClick={submit} disabled={saving}>
        {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        Save status change
      </Button>
    </div>
  );
}