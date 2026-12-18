import { useI18n } from '../i18n'
import { glucoseRange, TARGET_HIGH, TARGET_LOW } from '../lib/glucose'

export type ChartPoint = { label: string; value: number | null }

const HEIGHT = 120
const MAX = 260

/** Bar chart of daily average glucose with the 70–180 target band. */
export function GlucoseChart({ points }: { points: ChartPoint[] }) {
  const { num, m } = useI18n()
  const y = (value: number) => HEIGHT - (Math.min(value, MAX) / MAX) * HEIGHT

  return (
    <div className="glucose-chart">
      <div className="chart-plot" style={{ height: HEIGHT }}>
        <div className="target-band" style={{ top: y(TARGET_HIGH), height: y(TARGET_LOW) - y(TARGET_HIGH) }} />
        {points.map((point, index) => (
          <div className="chart-column" key={index}>
            {point.value === null ? (
              <span className="chart-empty" />
            ) : (
              <span
                className={`chart-bar ${glucoseRange(point.value)}`}
                style={{ height: HEIGHT - y(point.value) }}
                title={`${point.label}: ${num(point.value, 0)} ${m.common.mgdl}`}
              >
                <em>{num(point.value, 0)}</em>
              </span>
            )}
          </div>
        ))}
      </div>
      <div className="chart-labels">
        {points.map((point, index) => <span key={index}>{point.label}</span>)}
      </div>
      <p className="chart-legend"><span className="legend-swatch" />{m.range.legend}</p>
    </div>
  )
}
