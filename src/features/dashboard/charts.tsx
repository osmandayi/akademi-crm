import { format, parseISO } from 'date-fns'
import { tr } from 'date-fns/locale'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { CallStatus, DashboardSummary } from '@/domain'
import { CALL_STATUS_LABELS } from '@/domain'
import { useResolvedTheme } from '@/hooks/useTheme'

const STATUS_COLOR: Record<CallStatus, string> = {
  talked: '#22c55e',
  unreachable: '#94a3b8',
  call_later: '#3b82f6',
  wrong_number: '#ef4444',
  busy: '#f59e0b',
}

interface ThemeColors {
  primary: string
  grid: string
  axis: string
  tooltipBg: string
  tooltipBorder: string
  tooltipText: string
}

function useChartColors(): ThemeColors {
  const theme = useResolvedTheme()
  if (theme === 'dark') {
    return {
      primary: '#60a5fa',
      grid: '#1f2937',
      axis: '#64748b',
      tooltipBg: '#0f172a',
      tooltipBorder: '#1e293b',
      tooltipText: '#e2e8f0',
    }
  }
  return {
    primary: '#3b82f6',
    grid: '#e5e7eb',
    axis: '#94a3b8',
    tooltipBg: '#ffffff',
    tooltipBorder: '#e5e7eb',
    tooltipText: '#0f172a',
  }
}

function tooltipStyle(c: ThemeColors) {
  return {
    backgroundColor: c.tooltipBg,
    border: `1px solid ${c.tooltipBorder}`,
    borderRadius: 6,
    fontSize: 12,
    padding: '6px 10px',
    color: c.tooltipText,
  }
}

function formatTrDate(value: string): string {
  try {
    return format(parseISO(value), 'd MMM', { locale: tr })
  } catch {
    return value
  }
}

interface Last7DaysChartProps {
  data: DashboardSummary['last7Days']
}

export function Last7DaysChart({ data }: Last7DaysChartProps) {
  const c = useChartColors()
  const chartData = data.map((d) => ({ ...d, label: formatTrDate(d.date) }))
  return (
    <ResponsiveContainer width="100%" height={260}>
      <LineChart data={chartData} margin={{ top: 10, right: 12, bottom: 0, left: -16 }}>
        <CartesianGrid stroke={c.grid} strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="label" fontSize={12} stroke={c.axis} tickLine={false} axisLine={false} />
        <YAxis
          fontSize={12}
          stroke={c.axis}
          allowDecimals={false}
          tickLine={false}
          axisLine={false}
        />
        <Tooltip
          cursor={{ stroke: c.grid }}
          contentStyle={tooltipStyle(c)}
          itemStyle={{ color: c.tooltipText }}
          labelStyle={{ color: c.tooltipText }}
          formatter={(v: number) => [v, 'Arama']}
        />
        <Line
          type="monotone"
          dataKey="count"
          stroke={c.primary}
          strokeWidth={2}
          dot={{ r: 4, fill: c.primary }}
          activeDot={{ r: 6 }}
        />
      </LineChart>
    </ResponsiveContainer>
  )
}

interface StatusDistributionChartProps {
  data: DashboardSummary['statusDistribution']
}

export function StatusDistributionChart({ data }: StatusDistributionChartProps) {
  const c = useChartColors()
  const chartData = data
    .filter((d) => d.count > 0)
    .map((d) => ({
      status: d.status,
      label: CALL_STATUS_LABELS[d.status],
      count: d.count,
    }))

  if (chartData.length === 0) {
    return (
      <div className="flex h-[260px] items-center justify-center text-sm text-muted-foreground">
        Bu hafta arama kaydı yok.
      </div>
    )
  }

  return (
    <ResponsiveContainer width="100%" height={260}>
      <PieChart>
        <Pie
          data={chartData}
          dataKey="count"
          nameKey="label"
          innerRadius={50}
          outerRadius={85}
          paddingAngle={2}
        >
          {chartData.map((entry) => (
            <Cell key={entry.status} fill={STATUS_COLOR[entry.status]} />
          ))}
        </Pie>
        <Tooltip
          contentStyle={tooltipStyle(c)}
          itemStyle={{ color: c.tooltipText }}
          labelStyle={{ color: c.tooltipText }}
        />
        <Legend
          verticalAlign="bottom"
          height={36}
          iconType="circle"
          formatter={(value) => (
            <span className="text-xs text-foreground">{value}</span>
          )}
        />
      </PieChart>
    </ResponsiveContainer>
  )
}

interface AgentLeaderboardChartProps {
  data: DashboardSummary['agentLeaderboard']
}

export function AgentLeaderboardChart({ data }: AgentLeaderboardChartProps) {
  const c = useChartColors()
  if (data.length === 0) {
    return (
      <div className="flex h-[260px] items-center justify-center text-sm text-muted-foreground">
        Sıralama için yeterli aktivite yok.
      </div>
    )
  }
  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart
        data={data}
        layout="vertical"
        margin={{ top: 4, right: 16, bottom: 4, left: 0 }}
      >
        <CartesianGrid stroke={c.grid} strokeDasharray="3 3" horizontal={false} />
        <XAxis
          type="number"
          fontSize={12}
          stroke={c.axis}
          allowDecimals={false}
          tickLine={false}
          axisLine={false}
        />
        <YAxis
          type="category"
          dataKey="name"
          fontSize={12}
          stroke={c.axis}
          tickLine={false}
          axisLine={false}
          width={120}
        />
        <Tooltip
          cursor={{ fill: c.grid }}
          contentStyle={tooltipStyle(c)}
          itemStyle={{ color: c.tooltipText }}
          labelStyle={{ color: c.tooltipText }}
          formatter={(v: number) => [v, 'Arama']}
        />
        <Bar dataKey="callCount" fill={c.primary} radius={[0, 4, 4, 0]} />
      </BarChart>
    </ResponsiveContainer>
  )
}
