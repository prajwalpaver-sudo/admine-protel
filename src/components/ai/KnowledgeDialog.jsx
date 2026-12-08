import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { saveKnowledgeFn } from "@/lib/portal-fns";

const EMPTY = { question: "", answer: "", category: "General", language: "both", status: "published", tags: "" };

export default function KnowledgeDialog({ open, onOpenChange, entry, onSaved }) {
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setForm(
      entry
        ? {
            question: entry.question || "",
            answer: entry.answer || "",
            category: entry.category || "General",
            language: entry.language || "both",
            status: entry.status || "published",
            tags: (entry.tags || []).join(", "),
          }
        : EMPTY,
    );
  }, [open, entry]);

  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  const submit = async () => {
    if (!form.question.trim() || !form.answer.trim()) return setError("Add both the question and the verified answer.");
    setSaving(true);
    setError(null);
    try {
      await saveKnowledgeFn({
        data: {
          ...form,
          id: entry?.id,
          tags: form.tags
            .split(",")
            .map((tag) => tag.trim())
            .filter(Boolean),
        },
      });
      toast.success("Verified information saved");
      onOpenChange(false);
      onSaved();
    } catch (err) {
      setError(err?.message || "Could not save this entry.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] max-w-xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{entry ? "Edit verified information" : "Add verified information"}</DialogTitle>
        </DialogHeader>

        <div className="space-y-3">
          <div>
            <Label htmlFor="kn-question">Resident question</Label>
            <Input
              id="kn-question"
              value={form.question}
              onChange={(event) => update("question", event.target.value)}
              placeholder="How do I apply for a birth certificate?"
              className="mt-1.5"
            />
          </div>

          <div>
            <Label htmlFor="kn-answer">Verified official answer</Label>
            <textarea
              id="kn-answer"
              rows={5}
              value={form.answer}
              onChange={(event) => update("answer", event.target.value)}
              placeholder="Only facts the city has verified. The assistant will not invent anything beyond this."
              className="mt-1.5 w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring/40"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <Label htmlFor="kn-category">Topic</Label>
              <Input
                id="kn-category"
                value={form.category}
                onChange={(event) => update("category", event.target.value)}
                className="mt-1.5"
              />
            </div>
            <div>
              <Label htmlFor="kn-language">Language</Label>
              <select
                id="kn-language"
                value={form.language}
                onChange={(event) => update("language", event.target.value)}
                className="mt-1.5 h-10 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring/40"
              >
                <option value="both">English + Kannada</option>
                <option value="en">English</option>
                <option value="kn">Kannada</option>
              </select>
            </div>
            <div>
              <Label htmlFor="kn-status">Status</Label>
              <select
                id="kn-status"
                value={form.status}
                onChange={(event) => update("status", event.target.value)}
                className="mt-1.5 h-10 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring/40"
              >
                <option value="published">Published</option>
                <option value="draft">Draft</option>
              </select>
            </div>
          </div>

          <div>
            <Label htmlFor="kn-tags">Keywords</Label>
            <Input
              id="kn-tags"
              value={form.tags}
              onChange={(event) => update("tags", event.target.value)}
              placeholder="certificate, birth, records"
              className="mt-1.5"
            />
          </div>

          {error && <p className="rounded-md bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>}

          <div className="flex justify-end gap-2 pt-1">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button onClick={submit} disabled={saving}>
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}