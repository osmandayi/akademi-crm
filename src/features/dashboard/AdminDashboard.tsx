import { AlertTriangle, CalendarClock, Phone, TrendingUp, UserPlus, Users } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { StatCard } from '@/components/StatCard'
import { useDashboardSummary } from '@/hooks/useDashboard'
import { useAuth } from '@/hooks/useAuth'
import { Last7DaysChart, StatusDistributionChart, AgentLeaderboardChart } from './charts'

export function AdminDashboard() {
  const { user } = useAuth()
  const { data, isLoading } = useDashboardSummary()

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold">Yönetim Paneli</h1>
        <p className="text-sm text-muted-foreground">
          Hoş geldin {user?.name?.split(' ')[0]}. Sistem geneli özet aşağıdadır.
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Bugün aranacak"
          value={data?.todayDueCount ?? 0}
          icon={CalendarClock}
          loading={isLoading}
          description="Aktif kontaklar üzerinden"
        />
        <StatCard
          title="Gecikmiş"
          value={data?.overdueCount ?? 0}
          icon={AlertTriangle}
          variant="destructive"
          loading={isLoading}
          description="Tarihi geçmiş aramalar"
        />
        <StatCard
          title="Yaklaşan"
          value={data?.upcomingCount ?? 0}
          icon={TrendingUp}
          variant="warning"
          loading={isLoading}
          description="Threshold içindeki aramalar"
        />
        <StatCard
          title="Aktif kontak"
          value={(data?.totalActiveContacts ?? 0).toLocaleString('tr-TR')}
          icon={Users}
          variant="muted"
          loading={isLoading}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Son 7 gün — Arama sayısı</CardTitle>
          </CardHeader>
          <CardContent>
            {data ? <Last7DaysChart data={data.last7Days} /> : <ChartSkeleton />}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Statü dağılımı</CardTitle>
          </CardHeader>
          <CardContent>
            {data ? <StatusDistributionChart data={data.statusDistribution} /> : <ChartSkeleton />}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Danışman sıralaması (son 7 gün)</CardTitle>
          </CardHeader>
          <CardContent>
            {data ? <AgentLeaderboardChart data={data.agentLeaderboard} /> : <ChartSkeleton />}
          </CardContent>
        </Card>
        <div className="grid gap-4 sm:grid-cols-2">
          <StatCard
            title="Bu hafta yeni öğrenci"
            value={data?.newStudentsThisWeek ?? 0}
            icon={UserPlus}
            variant="success"
            loading={isLoading}
          />
          <StatCard
            title="Bugün sizin aramalarınız"
            value={data?.callsTodayByUser ?? 0}
            icon={Phone}
            loading={isLoading}
          />
        </div>
      </div>
    </div>
  )
}

function ChartSkeleton() {
  return <div className="h-[260px] w-full animate-pulse rounded bg-muted/40" />
}
