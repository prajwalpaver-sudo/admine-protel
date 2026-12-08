export default function WardOverview({ wards = [] }) {
  if (!wards.length) {
    return <p className="py-8 text-center text-sm text-muted-foreground">No wards configured yet.</p>;
  }
  const max = Math.max(...wards.map((ward) => ward.complaints), 1);

  return (
    <ul className="space-y-3.5">
      {wards.map((ward) => (
        <li key={ward.id}>
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="font-medium text-foreground">
              Ward {ward.ward_number} · {ward.name}
            </span>
            <span className="text-muted-foreground">{ward.complaints} complaints</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-primary"
              style={{ width: `${Math.max(6, (ward.complaints / max) * 100)}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}