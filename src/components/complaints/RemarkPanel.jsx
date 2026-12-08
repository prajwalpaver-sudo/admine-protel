import { useState } from "react";
import { Loader2, MessageSquarePlus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { addComplaintRemarkFn } from "@/lib/portal-fns";

export default function RemarkPanel({ complaint, onSaved }) {
  const [message, setMessage] = useState("");
  const [isPublic, setIsPublic] = useState(false);
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    if (!message.trim()) return toast.error("Write a remark first");
    setSaving(true);
    try {
      await addComplaintRemarkFn({ data: { id: complaint.id, message, is_public: isPublic } });
      toast.success(isPublic ? "Public update added" : "Internal remark added");
      setMessage("");
      onSaved();
    } catch (err) {
      toast.error(err?.message || "Could not save the remark");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-2">
      <textarea
        rows={3}
        value={message}
        onChange={(event) => setMessage(event.target.value)}
        placeholder={isPublic ? "Message the resident will see…" : "Internal note for the municipal team…"}
        className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring/40"
      />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex rounded-lg bg-muted p-0.5 text-xs">
          <button
            type="button"
            onClick={() => setIsPublic(false)}
            className={`rounded-md px-2.5 py-1 font-medium ${!isPublic ? "bg-white text-foreground shadow-sm" : "text-muted-foreground"}`}
          >
            Internal remark
          </button>
          <button
            type="button"
            onClick={() => setIsPublic(true)}
            className={`rounded-md px-2.5 py-1 font-medium ${isPublic ? "bg-white text-foreground shadow-sm" : "text-muted-foreground"}`}
          >
            Public update
          </button>
        </div>
        <Button size="sm" onClick={submit} disabled={saving}>
          {saving ? (
            <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
          ) : (
            <MessageSquarePlus className="mr-1.5 h-4 w-4" />
          )}
          Add
        </Button>
      </div>
    </div>
  );
}