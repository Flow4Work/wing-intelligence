// Dashboardblocks MIT - https://www.dashboardblocks.com/r/table.json
const cn = (...classes: (string | undefined)[]) => classes.filter(Boolean).join(" ");
interface DataTableBarProps {
  className?: string
  /** @default 'var(--color-chart-2)' */
  color?: string
  /** Colours the fill with classes, such as a status tone's, instead of `color`. */
  fillClassName?: string
  max: number
  value: number
}

function DataTableBar({
  className,
  color = 'var(--color-chart-2)',
  fillClassName,
  max,
  value,
}: DataTableBarProps) {
  const share = max > 0 ? Math.min(1, Math.max(0, value / max)) : 0
  return (
    <span
      aria-hidden
      className={cn(
        'bg-muted block h-1.5 w-full overflow-hidden rounded-full',
        className,
      )}
    >
      <span
        className={cn('block h-full rounded-full', fillClassName)}
        style={{
          backgroundColor: fillClassName ? undefined : color,
          width: `${share * 100}%`,
        }}
      />
    </span>
  )
}


export { DataTableBar };
