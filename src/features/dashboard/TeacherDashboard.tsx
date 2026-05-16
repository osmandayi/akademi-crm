import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CalendarClock,
  Sparkles,
  Users,
} from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { StatCard } from '@/components/StatCard'
import { useDashboardSummary } from '@/hooks/useDashboard'
import { useAuth } from '@/hooks/useAuth'
import { Last7DaysChart, StatusDistributionChart } from './charts'

export function TeacherDashboard() {
  const { user } = useAuth()
  const { data, isLoading } = useDashboardSummary()

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-md bg-primary/10 text-primary">
            <BookOpen className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-semibold">Hoş geldin, {user?.name?.split(' ')[0]}</h1>
            <p className="text-sm text-muted-foreground">
              Öğretmen · atanan öğrencilerinin son durum özeti
            </p>
          </div>
        </div>
        <Button asChild variant="outline" size="sm">
          <Link to="/students">
            Öğrencilerimi görüntüle
            <ArrowRight />
          </Link>
        </Button>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Atanan kontak"
          value={(data?.totalActiveContacts ?? 0).toLocaleString('tr-TR')}
          icon={Users}
          loading={isLoading}
          description="Aktif toplam"
        />
        <StatCard
          title="Bu hafta yeni"
          value={data?.newStudentsThisWeek ?? 0}
          icon={Sparkles}
          variant="success"
          loading={isLoading}
          description="Yeni atanan öğrenci"
        />
        <StatCard
          title="Bugün aranacak"
          value={data?.todayDueCount ?? 0}
          icon={CalendarClock}
          loading={isLoading}
          description="Atananlarına"
        />
        <StatCard
          title="Gecikmiş arama"
          value={data?.overdueCount ?? 0}
          icon={AlertTriangle}
          variant="destructive"
          loading={isLoading}
          description="Tarihi geçti"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Son 7 gün — Öğrencilerinle iletişim</CardTitle>
            <CardDescription>
              Atanan öğrencilerinin velileri ve kendilerine yapılan arama sayısı.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {data ? <Last7DaysChart data={data.last7Days} /> : <ChartSkeleton />}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">İletişim sonuçları</CardTitle>
            <CardDescription>Son 7 gün</CardDescription>
          </CardHeader>
          <CardContent>
            {data ? <StatusDistributionChart data={data.statusDistribution} /> : <ChartSkeleton />}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="flex items-start gap-3 p-4 text-sm">
          <Sparkles className="mt-0.5 h-4 w-4 text-muted-foreground" />
          <div className="space-y-1 text-muted-foreground">
            <p className="text-foreground">İpucu</p>
            <p>
              Bir öğrenciye ait son aramaları görmek için listeden öğrenciye tıkla — sağ panelde
              kronolojik aktivite akışı açılır.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

function ChartSkeleton() {
  return <div className="h-[260px] w-full animate-pulse rounded bg-muted/40" />
}
