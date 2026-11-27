import { useId } from 'react'
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { formatEnergy } from '../../../lib/energy'
import { formatAxisEnergy } from '../service'
import type { EvolutionPoint } from '../types'

interface MetricChartProps {
  title: string
  data: EvolutionPoint[]
}

export function MetricChart({ title, data }: MetricChartProps) {
  const titleId = useId()

  return (
    <section className="card" aria-labelledby={titleId}>
      <h3 className="text-base font-semibold" id={titleId}>
        {title}
      </h3>
      <div className="mt-3 h-52 w-full" role="img" aria-label={`${title} nos últimos 12 meses`}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="label" interval={0} tick={{ fontSize: 12 }} tickLine={false} />
            <YAxis tickFormatter={(value: number) => formatAxisEnergy(value)} width={52} tickLine={false} />
            <Tooltip
              formatter={(value) => (value === undefined ? '' : formatEnergy(Number(value)))}
              labelFormatter={(label) => `Mês: ${label}`}
            />
            <Line
              type="monotone"
              dataKey="value"
              name={title}
              stroke="var(--color-brand-600)"
              strokeWidth={2}
              connectNulls={false}
              dot={{ r: 2 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </section>
  )
}
