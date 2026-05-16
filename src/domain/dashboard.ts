import type { CallStatus } from './call-log'

export interface DashboardSummary {
  todayDueCount: number
  overdueCount: number
  upcomingCount: number
  totalActiveContacts: number
  newStudentsThisWeek: number
  callsTodayByUser: number
  statusDistribution: { status: CallStatus; count: number }[]
  last7Days: { date: string; count: number }[]
  agentLeaderboard: { userId: string; name: string; callCount: number }[]
}
