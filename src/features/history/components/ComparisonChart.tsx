import { useId } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { formatEnergy } from '../../../lib/energy'
import { formatMonth } from '../../readings/service'
import { formatAxisEnergy } from '../service'
import type { ComparisonPoint } from '../types'

interface ComparisonChartProps {
  data: ComparisonPoint[]
  month: string
}

export function ComparisonChart({ data, month }: ComparisonChartProps) {
  const titleId = useId()

  return (
    <section className="card" aria-labelledby={titleId}>
      <h3 className="text-base font-semibold" id={titleId}>
        Comparação entre UCs — {formatMonth(month)}
      </h3>
      <div
        className="mt-3 h-64 w-full"
        role="img"
        aria-label={`Consumo e injeção por unidade em ${formatMonth(month)}`}
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="unitName" tick={{ fontSize: 12 }} tickLine={false} interval={0} />
            <YAxis tickFormatter={(value: number) => formatAxisEnergy(value)} width={52} tickLine={false} />
            <Tooltip formatter={(value) => (value === undefined ? '' : formatEnergy(Number(value)))} />
            <Legend />
            <Bar dataKey="consumedKwh" name="Consumido" fill="var(--color-brand-600)" />
            <Bar dataKey="injectedKwh" name="Injetado" fill="var(--palette-green-500)" />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
  )
}
