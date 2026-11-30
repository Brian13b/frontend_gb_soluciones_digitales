export default function Input({ label, className = "", ...props }) {
  return (
    <label className="block">
      {label && <span className="block mb-2 text-sm font-medium text-ink/70">{label}</span>}
      <input
        className={`
          w-full px-4 py-3 rounded-xl bg-charcoal-900/80 border border-ink/10
          text-ink placeholder-ink/30 outline-none
          focus:border-gb-500/60 focus:ring-2 focus:ring-gb-500/20
          transition-all duration-200 ${className}
        `}
        {...props}
      />
    </label>
  )
}