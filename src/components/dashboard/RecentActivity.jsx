export default function RecentActivity({ items = [] }) {
  if (!items.length) {
    return <p className="py-8 text-center text-sm text-muted-foreground">No admin activity recorded yet.</p>;
  }

  return (
    <ul className="space-y-4">
      {items.map((item) => (
        <li key={item.id} className="flex gap-3">
          <div className="flex flex-col items-center">
            <span className="mt-1.5 h-2 w-2 rounded-full bg-primary" />
            <span className="mt-1 w-px flex-1 bg-border" />
          </div>
          <div className="pb-1">
            <p className="text-sm leading-snug text-foreground">{item.description}</p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              {item.admin_name} · {item.time}
            </p>
          </div>
        </li>
      ))}
    </ul>
  );
}