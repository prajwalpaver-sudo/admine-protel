import { useRef, useState } from "react";
import { ImagePlus, Loader2, X } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Image } from "@/components/ui/image";
import PrivateImage from "@/components/portal/PrivateImage";

// kind="public" → alert images anyone can see; kind="private" → resident photos.
export default function ImageUploader({ value = [], onChange, kind = "private", max = 4, label = "Add photos" }) {
  const inputRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const upload = async (event) => {
    const files = Array.from(event.target.files || []).slice(0, max - value.length);
    if (!files.length) return;
    setBusy(true);
    setError(null);
    try {
      const uploaded = [];
      for (const file of files) {
        if (kind === "public") {
          const { file_url } = await base44.integrations.Core.UploadPublicFile({ file });
          uploaded.push(file_url);
        } else {
          const { file_uri } = await base44.integrations.Core.UploadPrivateFile({ file });
          uploaded.push(file_uri);
        }
      }
      onChange([...value, ...uploaded]);
    } catch {
      setError("Upload failed. Try a smaller image.");
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {value.map((item) => (
          <div key={item} className="relative h-20 w-20 overflow-hidden rounded-lg border border-border">
            {kind === "public" ? (
              <Image src={item} alt="Upload" className="h-full w-full object-cover" />
            ) : (
              <PrivateImage fileUri={item} className="h-full w-full" />
            )}
            <button
              type="button"
              onClick={() => onChange(value.filter((entry) => entry !== item))}
              className="absolute right-1 top-1 grid h-5 w-5 place-items-center rounded-full bg-slate-900/70 text-white"
              aria-label="Remove image"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        ))}
        {value.length < max && (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={busy}
            className="flex h-20 w-20 flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-border bg-muted/40 text-[11px] text-muted-foreground transition-colors hover:border-primary hover:text-primary"
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}
            {busy ? "Uploading" : label}
          </button>
        )}
      </div>
      <input ref={inputRef} type="file" accept="image/*" multiple hidden onChange={upload} />
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}