export default function Panel({ title, description, action, children, className = "", bodyClassName = "" }) {
  return (
    <section className={`rounded-2xl border border-border bg-card p-5 shadow-sm shadow-slate-200/40 ${className}`}>
      {(title || action) && (
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="min-w-0">
            {title && <h2 className="font-heading text-[15px] font-semibold text-foreground">{title}</h2>}
            {description && <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>}
          </div>
          {action}
        </div>
      )}
      <div className={bodyClassName}>{children}</div>
    </section>
  );
}