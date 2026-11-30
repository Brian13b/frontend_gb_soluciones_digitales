// iOS Safari da a los date/time un ancho intrínseco y los desborda: se normalizan
const NATIVE_PICKERS = ["date", "time", "datetime-local", "month", "week"]

export default function Input({ label, className = "", ...props }) {
  const picker = NATIVE_PICKERS.includes(props.type)
  return (
    <label className="block min-w-0">
      {label && <span className="block mb-2 text-sm font-medium text-ink/70">{label}</span>}
      <input
        className={`
          w-full min-w-0 max-w-full px-4 py-3 rounded-xl bg-charcoal-900/80 border border-ink/10
          text-ink placeholder-ink/30 outline-none ${picker ? "appearance-none min-h-[3rem] text-left" : ""}
          focus:border-gb-500/60 focus:ring-2 focus:ring-gb-500/20
          transition-all duration-200 ${className}
        `}
        {...props}
      />
    </label>
  )
}