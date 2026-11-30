export default function Select({ label, className = "", children, ...props }) {
  return (
    <label className="block min-w-0">
      {label && <span className="block mb-2 text-sm font-medium text-ink/70">{label}</span>}
      <select
        className={`
          w-full min-w-0 max-w-full px-4 py-3 rounded-xl bg-charcoal-900/80 border border-ink/10
          text-ink/90 outline-none appearance-none cursor-pointer
          focus:border-gb-500/60 focus:ring-2 focus:ring-gb-500/20
          transition-all duration-200 ${className}
        `}
        {...props}
      >
        {children}
      </select>
    </label>
  )
}