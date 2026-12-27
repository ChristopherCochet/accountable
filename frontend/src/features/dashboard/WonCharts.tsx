import { Bar, BarChart, CartesianGrid, LabelList, Line, LineChart, ResponsiveContainer, XAxis, YAxis } from 'recharts'
import type { Month } from '../../api/types'
import { formatMoney, formatMonth, formatShortMoney } from '../../format'

const AXIS = { fill: '#4a6b77', fontSize: 12, fontFamily: 'JetBrains Mono' }
const MARK = { fill: '#073b4c', fontSize: 13, fontWeight: 600, fontFamily: 'JetBrains Mono' }

const withNames = (months: Month[]) => months.map((m) => ({ ...m, name: formatMonth(m.month) }))

export function RevenueChart({ months }: { months: Month[] }) {
  const data = withNames(months)
  const best = Math.max(...data.map((m) => m.revenue))
  return (
    <div
      role="img"
      aria-label={`Revenue won per month. ${data.map((m) => `${m.name} ${formatMoney(m.revenue)}`).join(', ')}`}
    >
      <p className="text-xs text-quiet">USD</p>
      <ResponsiveContainer width="100%" height={210}>
        <LineChart data={data} margin={{ top: 22, right: 20, left: 0 }} accessibilityLayer={false}>
          <CartesianGrid vertical={false} stroke="#e3eaec" />
          <XAxis dataKey="name" tick={AXIS} tickLine={false} axisLine={false} interval={0} />
          <YAxis
            tick={AXIS}
            tickLine={false}
            axisLine={false}
            width={52}
            tickFormatter={formatShortMoney}
          />
          <Line
            dataKey="revenue"
            stroke="#118ab2"
            strokeWidth={3}
            dot={{ r: 4, fill: '#118ab2', stroke: '#fff', strokeWidth: 2 }}
            isAnimationActive={false}
          >
            {/* Label the best month and this month only. */}
            <LabelList
              position="top"
              offset={10}
              {...MARK}
              valueAccessor={(_entry: unknown, index: number) =>
                data[index].revenue && (data[index].revenue === best || index === data.length - 1)
                  ? formatShortMoney(data[index].revenue)
                  : ''
              }
            />
          </Line>
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}

export function DealsChart({ months }: { months: Month[] }) {
  const data = withNames(months)
  return (
    <div
      role="img"
      aria-label={`Deals won per month. ${data.map((m) => `${m.name} ${m.count}`).join(', ')}`}
    >
      <p className="text-xs text-quiet" aria-hidden="true">
        Deals
      </p>
      <ResponsiveContainer width="100%" height={210}>
        <BarChart data={data} margin={{ top: 22, right: 4, left: 4 }} accessibilityLayer={false}>
          <XAxis
            dataKey="name"
            tick={AXIS}
            tickLine={false}
            axisLine={{ stroke: '#cdd8db' }}
            interval={0}
          />
          <Bar
            dataKey="count"
            fill="#06d6a0"
            maxBarSize={28}
            radius={[5, 5, 0, 0]}
            isAnimationActive={false}
          >
            <LabelList
              position="top"
              {...MARK}
              valueAccessor={(_entry: unknown, index: number) => data[index].count || ''}
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
