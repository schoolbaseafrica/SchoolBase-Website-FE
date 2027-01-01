/**
 * Soft moving waves along the bottom edge of a section, ending in the colour of the section
 * below so the two blend. Pure SVG and CSS (no script); still for visitors who ask for reduced
 * motion. Place it as the last child of a `relative` section.
 */

const HEIGHT = 80
const PERIOD = 600 // one crest and one trough, in viewBox units
const WIDTH = PERIOD * 4 // two copies of 1200, so sliding by half loops without a seam

/** A smooth wave across WIDTH, rising and falling `amplitude / 2` around `baseline` (a quadratic
 * curve reaches half its control point's height), closed to the bottom. */
function wavePath(baseline: number, amplitude: number): string {
  const half = PERIOD / 2
  let d = `M0 ${baseline} q${half / 2} ${-amplitude} ${half} 0`
  for (let x = half; x < WIDTH; x += half) d += ` t${half} 0`
  return `${d} V${HEIGHT} H0 Z`
}

const layers = [
  // back to front: slowest and faintest first; the front layer is the next section's colour
  {
    baseline: 30,
    amplitude: 34,
    seconds: 26,
    reverse: false,
    fill: "rgba(218, 55, 67, 0.08)",
  },
  {
    baseline: 42,
    amplitude: 30,
    seconds: 18,
    reverse: true,
    fill: "rgba(218, 55, 67, 0.14)",
  },
  { baseline: 56, amplitude: 26, seconds: 12, reverse: false, fill: "var(--wave-to)" },
]

export function SectionWave({
  to = "#ffffff",
  className = "",
}: {
  /** Background colour of the section below. */
  to?: string
  className?: string
}) {
  return (
    <div
      aria-hidden="true"
      className={`site-wave pointer-events-none absolute inset-x-0 bottom-0 h-12 overflow-hidden md:h-20 ${className}`}
      style={{ ["--wave-to" as string]: to }}
    >
      {layers.map((layer, i) => (
        <svg
          key={i}
          className="site-wave-layer absolute bottom-0 left-0 h-full w-[200%]"
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          preserveAspectRatio="none"
          style={{
            animationDuration: `${layer.seconds}s`,
            animationDirection: layer.reverse ? "reverse" : "normal",
          }}
        >
          <path d={wavePath(layer.baseline, layer.amplitude)} fill={layer.fill} />
        </svg>
      ))}
    </div>
  )
}
