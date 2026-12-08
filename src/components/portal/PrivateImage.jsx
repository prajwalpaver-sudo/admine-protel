import { useEffect, useState } from "react";
import { Image } from "@/components/ui/image";
import { base44 } from "@/api/base44Client";
import { FileText } from "lucide-react";

// Private uploads are stored as file_uri values and need a short-lived signed
// URL before they can be displayed.
export default function PrivateImage({ fileUri, alt = "Attachment", className = "" }) {
  const [url, setUrl] = useState(null);

  useEffect(() => {
    let active = true;
    if (!fileUri) return undefined;
    base44.integrations.Core.CreateFileSignedUrl({ file_uri: fileUri })
      .then((result) => {
        if (active) setUrl(result?.signed_url || null);
      })
      .catch(() => {
        if (active) setUrl(null);
      });
    return () => {
      active = false;
    };
  }, [fileUri]);

  if (!url) {
    return (
      <div className={`grid place-items-center rounded-lg bg-muted text-muted-foreground ${className}`}>
        <FileText className="h-4 w-4" />
      </div>
    );
  }

  return (
    <a href={url} target="_blank" rel="noreferrer" className={className}>
      <Image src={url} alt={alt} className="h-full w-full rounded-lg object-cover" />
    </a>
  );
}