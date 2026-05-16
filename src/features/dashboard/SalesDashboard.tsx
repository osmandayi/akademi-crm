import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  Phone,
  TrendingUp,
  Users,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { StatCard } from '@/components/StatCard'
import { useDashboardSummary } from '@/hooks/useDashboard'
import { useAuth } from '@/hooks/useAuth'
import { Last7DaysChart, StatusDistributionChart } from './charts'

export function SalesDashboard() {
  const { user } = useAuth()
  const { data, isLoading } = useDashboardSummary()

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Görev panelin, {user?.name?.split(' ')[0]}</h1>
          <p className="text-sm text-muted-foreground">
            Satış Danışmanı · bugün ulaşman gereken kayıtlar
          </p>
        </div>
        <Button asChild size="sm">
          <Link to="/students?sort=nextCallDate&dir=asc">
            Bugün arayacaklarım
            <ArrowRight />
          </Link>
        </Button>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Bugün aranacak"
          value={data?.todayDueCount ?? 0}
          icon={CalendarClock}
          loading={isLoading}
          description="Sana atanan, bugün ulaş"
        />
        <StatCard
          title="Gecikmiş"
          value={data?.overdueCount ?? 0}
          icon={AlertTriangle}
          variant="destructive"
          loading={isLoading}
          description="Tarihi geçmiş, öncelikli"
        />
        <StatCard
          title="Yaklaşan"
          value={data?.upcomingCount ?? 0}
          icon={TrendingUp}
          variant="warning"
          loading={isLoading}
          description="Threshold içinde"
        />
        <StatCard
          title="Bugün aradıkların"
          value={data?.callsTodayByUser ?? 0}
          icon={Phone}
          variant="success"
          loading={isLoading}
          description="Bugünkü performansın"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Son 7 gün — Sana atanan aramalar</CardTitle>
          </CardHeader>
          <CardContent>
            {data ? <Last7DaysChart data={data.last7Days} /> : <ChartSkeleton />}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Sonuç dağılımı</CardTitle>
          </CardHeader>
          <CardContent>
            {data ? <StatusDistributionChart data={data.statusDistribution} /> : <ChartSkeleton />}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="flex items-center gap-3 p-4 text-sm">
          <Users className="h-4 w-4 text-muted-foreground" />
          <span className="text-muted-foreground">
            Toplam atanan aktif kontak:{' '}
            <strong className="text-foreground">
              {(data?.totalActiveContacts ?? 0).toLocaleString('tr-TR')}
            </strong>
          </span>
        </CardContent>
      </Card>
    </div>
  )
}

function ChartSkeleton() {
  return <div className="h-[260px] w-full animate-pulse rounded bg-muted/40" />
}
