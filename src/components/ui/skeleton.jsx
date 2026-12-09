import { cn } from "../../lib/utils"

/**
 * Placeholder block with a soft light sweep (from the new client design).
 * Turns static when the device asks for reduced motion.
 */
function Skeleton({ className, ...props }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "relative overflow-hidden rounded-md bg-muted",
        "before:absolute before:inset-0 before:-translate-x-full before:animate-shimmer before:bg-gradient-to-r before:from-transparent before:via-white/60 before:to-transparent dark:before:via-white/[0.06]",
        className
      )}
      {...props}
    />
  )
}

export { Skeleton }
