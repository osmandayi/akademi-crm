import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus } from 'lucide-react'
import type { User } from '@/domain'
import { useStudents } from '@/hooks/useStudents'
import { useUsers } from '@/hooks/useUsers'
import { useConfigSnapshot } from '@/hooks/useConfig'
import { useStudentContactsBatch } from '@/hooks/useStudentContactsBatch'
import { useTableParams } from '@/components/DataTable/useTableParams'
import { DataTable } from '@/components/DataTable/DataTable'
import { Button } from '@/components/ui/button'
import { RoleGuard } from '@/components/RoleGuard'
import { StudentFilters } from './StudentFilters'
import { buildStudentColumns } from './studentColumns'
import { StudentFormDialog } from './StudentFormDialog'
import { useAuth } from '@/hooks/useAuth'
import { formatPhone } from '@/lib/phone'

const FILTER_KEYS = ['grade', 'source', 'assignedSalesId'] as const

export default function StudentListPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [params, setParams] = useTableParams({
    defaultPageSize: 50,
    filterKeys: FILTER_KEYS,
  })
  const [createOpen, setCreateOpen] = useState(false)

  const studentsQuery = useStudents(params)
  const usersQuery = useUsers()
  const config = useConfigSnapshot()

  const students = studentsQuery.data?.data ?? []
  const studentIds = useMemo(() => students.map((s) => s.id), [students])
  const contactsQuery = useStudentContactsBatch(studentIds)

  const usersById = useMemo(() => {
    const map = new Map<string, User>()
    for (const u of usersQuery.data ?? []) map.set(u.id, u)
    return map
  }, [usersQuery.data])

  const enrich = useMemo(() => {
    const map = contactsQuery.data
    return (studentId: string) => {
      const contacts = map?.get(studentId) ?? []
      const active = contacts.filter((c) => c.isActive)
      const primary = active.find((c) => c.isPrimary) ?? active[0]
      if (!primary) return {}
      return {
        primaryPhone: formatPhone(primary.phoneNormalized),
        nextCallDate: primary.nextCallDate,
        currentStatus: primary.currentStatus,
        lastActionDate: primary.lastActionDate,
      }
    }
  }, [contactsQuery.data])

  const columns = useMemo(
    () =>
      buildStudentColumns({
        showAssignment: user?.role === 'admin',
        usersById,
        config,
        enrich,
      }),
    [user, usersById, config, enrich],
  )

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Öğrenciler</h1>
          <p className="text-sm text-muted-foreground">
            {studentsQuery.data
              ? `${studentsQuery.data.total.toLocaleString('tr-TR')} kayıt`
              : 'Yükleniyor…'}
          </p>
        </div>
        <RoleGuard roles="admin">
          <Button onClick={() => setCreateOpen(true)}>
            <Plus />
            Yeni Öğrenci
          </Button>
        </RoleGuard>
      </header>

      <StudentFilters params={params} onParamsChange={setParams} />

      <DataTable
        columns={columns}
        data={students}
        total={studentsQuery.data?.total ?? 0}
        params={params}
        onParamsChange={setParams}
        loading={studentsQuery.isLoading || studentsQuery.isFetching}
        rowKey={(s) => s.id}
        onRowClick={(s) => navigate(`/students/${s.id}`)}
        sortableColumns={['fullName', 'grade', 'createdAt']}
        emptyMessage="Filtrelere uyan öğrenci bulunamadı."
      />

      <StudentFormDialog open={createOpen} onOpenChange={setCreateOpen} />
    </div>
  )
}
