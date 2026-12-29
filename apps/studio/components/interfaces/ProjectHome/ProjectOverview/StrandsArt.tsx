import { useId } from 'react'
import { cn } from 'ui'

const WIDTH = 720
const HEIGHT = 240
const STRAND_COUNT = 46
/** Every nth strand uses the second brand color */
const ACCENT_EVERY = 11

const STRANDS = Array.from({ length: STRAND_COUNT }, (_, index) => {
  const spread = (index / (STRAND_COUNT - 1)) * 2 - 1
  const center = HEIGHT / 2
  const bend = Math.sign(spread) * Math.pow(Math.abs(spread), 1.2)
  const endX = 60 + Math.abs(bend) * 300
  const endY = center + bend * 260

  return {
    // Leaves the shared point flat, then opens up, like the landing page's fan
    path: `M${WIDTH} ${center}C${WIDTH - 170} ${center} ${WIDTH - 250} ${(center + bend * 24).toFixed(1)} ${endX.toFixed(1)} ${endY.toFixed(1)}`,
    isAccent: index % ACCENT_EVERY === 5,
    opacity: 0.25 + ((index * 7) % 10) / 16,
  }
})

/** The landing page's strands, drawn once as a still background. */
export const StrandsArt = ({ className }: { className?: string }) => {
  const id = useId()

  return (
    <svg
      aria-hidden="true"
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      preserveAspectRatio="none"
      className={cn('pointer-events-none', className)}
      fill="none"
    >
      <defs>
        <linearGradient id={`${id}-fade`}>
          <stop offset="0.1" stopOpacity="0" />
          <stop offset="0.75" stopOpacity="1" />
        </linearGradient>
        <mask id={`${id}-mask`} style={{ maskType: 'alpha' }}>
          <rect width={WIDTH} height={HEIGHT} fill={`url(#${id}-fade)`} />
        </mask>
      </defs>
      <g mask={`url(#${id}-mask)`}>
        {STRANDS.map(({ path, isAccent, opacity }) => (
          <path
            key={path}
            d={path}
            opacity={opacity}
            strokeWidth={1}
            vectorEffect="non-scaling-stroke"
            className={isAccent ? 'stroke-destructive' : 'stroke-primary'}
          />
        ))}
      </g>
    </svg>
  )
}
