export default function PageHeader({ title, subtitle, actions, children }) {
  return (
    <div className="sticky top-0 z-10 px-5 md:px-8 pt-5 md:pt-7 pb-4 border-b border-ink/[0.08] bg-charcoal-950/85 backdrop-blur-md">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-xl md:text-2xl font-bold tracking-tight text-ink text-balance">{title}</h1>
          {subtitle && <p className="text-sm text-ink/50 mt-0.5">{subtitle}</p>}
        </div>
        {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
      </div>
      {children && <div className="mt-4">{children}</div>}
    </div>
  )
}
