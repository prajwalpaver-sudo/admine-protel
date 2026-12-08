export default function LocationMap({ latitude, longitude, label }) {
  if (!latitude || !longitude) {
    return (
      <div className="grid h-40 place-items-center rounded-lg border border-dashed border-border bg-muted/40 text-xs text-muted-foreground">
        No map coordinates were provided with this complaint.
      </div>
    );
  }
  const delta = 0.008;
  const bbox = [longitude - delta, latitude - delta, longitude + delta, latitude + delta].join(",");
  const src = `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${latitude},${longitude}`;

  return (
    <div className="overflow-hidden rounded-lg border border-border">
      <iframe title={label || "Complaint location"} src={src} className="h-56 w-full" loading="lazy" />
      <div className="flex items-center justify-between gap-2 border-t border-border bg-muted/40 px-3 py-2 text-xs">
        <span className="truncate text-muted-foreground">{label || "Reported location"}</span>
        <a
          href={`https://www.openstreetmap.org/?mlat=${latitude}&mlon=${longitude}#map=17/${latitude}/${longitude}`}
          target="_blank"
          rel="noreferrer"
          className="shrink-0 font-semibold text-primary hover:underline"
        >
          Open map
        </a>
      </div>
    </div>
  );
}