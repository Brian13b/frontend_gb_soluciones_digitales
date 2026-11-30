import { motion } from "framer-motion"
 
const variants = {
  primary: "bg-gb-500 text-white hover:bg-gb-400 shadow-glow",
  secondary: "bg-ink/5 text-ink/80 hover:bg-ink/10 border border-ink/10",
  ghost: "text-ink/60 hover:text-ink hover:bg-ink/5",
  danger: "bg-red-500/10 text-red-300 hover:bg-red-500/20 border border-red-500/20",
}
 
export default function Button({
  children,
  variant = "primary",
  size = "md",
  className = "",
  disabled,
  loading = false,
  ...props
}) {
  const sizes = {
    sm: "px-3 py-1.5 text-xs",
    md: "px-4 py-2.5 text-sm",
    lg: "px-5 py-3 text-sm",
  }
 
  return (
    <motion.button
      whileTap={{ scale: 0.97 }}
      transition={{ type: "spring", stiffness: 500, damping: 30 }}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={`
        inline-flex items-center justify-center gap-2 rounded-xl font-medium
        transition-colors duration-200 disabled:opacity-40 disabled:pointer-events-none
        ${variants[variant]} ${sizes[size]} ${className}
      `}
      {...props}
    >
      {loading && <span className="size-3.5 rounded-full border-2 border-current border-t-transparent animate-spin" aria-hidden="true" />}
      {children}
    </motion.button>
  )
}