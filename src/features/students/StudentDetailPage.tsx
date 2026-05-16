import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Pencil, UserCog } from 'lucide-react'
import { useStudent } from '@/hooks/useStudents'
import { useUsers } from '@/hooks/useUsers'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { ContactsList } from '@/features/contacts/ContactsList'
import { StudentFormDialog } from './StudentFormDialog'
import { AssignmentDialog } from './AssignmentDialog'
import { ActivityTimeline } from './ActivityTimeline'
import { RoleGuard } from '@/components/RoleGuard'
import { formatDateTime } from '@/lib/date'
import { useAuth } from '@/hooks/useAuth'
import { canAccessStudent } from '@/lib/rbac'

export default function StudentDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { user } = useAuth()
  const { data: student, isLoading, error } = useStudent(id)
  const { data: users } = useUsers()
  const [editOpen, setEditOpen] = useState(false)
  const [assignOpen, setAssignOpen] = useState(false)

  if (isLoading) {
    return <div className="text-sm text-muted-foreground">Yükleniyor…</div>
  }

  if (error || !student) {
    return (
      <div className="space-y-4">
        <Button asChild variant="ghost" size="sm">
          <Link to="/students">
            <ArrowLeft />
            Listeye dön
          </Link>
        </Button>
        <Card>
          <CardContent className="p-6 text-sm">
            {error instanceof Error ? error.message : 'Öğrenci bulunamadı veya erişim yok.'}
          </CardContent>
        </Card>
      </div>
    )
  }

  const canEdit = !!user && canAccessStudent(user.role, student, user.id)
  const teacher = users?.find((u) => u.id === student.assignedTeacherId)
  const sales = users?.find((u) => u.id === student.assignedSalesId)

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Button asChild variant="ghost" size="sm">
          <Link to="/students">
            <ArrowLeft />
            Listeye dön
          </Link>
        </Button>
        <div className="flex gap-2">
          {canEdit && (
            <Button variant="outline" size="sm" onClick={() => setEditOpen(true)}>
              <Pencil />
              Düzenle
            </Button>
          )}
          <RoleGuard roles="admin">
            <Button variant="outline" size="sm" onClick={() => setAssignOpen(true)}>
              <UserCog />
              Atama
            </Button>
          </RoleGuard>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle>{student.fullName}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <Field label="Sınıf">{student.grade ?? '—'}</Field>
            <Field label="Okul">{student.school ?? '—'}</Field>
            <Field label="Kaynak">{student.source ?? '—'}</Field>
            <Field label="Atanan Danışman">{sales?.name ?? '—'}</Field>
            <Field label="Atanan Öğretmen">{teacher?.name ?? '—'}</Field>
            <Separator />
            <Field label="Etiketler">
              {student.tags.length === 0 ? (
                <span className="text-muted-foreground">—</span>
              ) : (
                <div className="flex flex-wrap gap-1">
                  {student.tags.map((t) => (
                    <Badge key={t} variant="secondary" className="text-xs">
                      {t}
                    </Badge>
                  ))}
                </div>
              )}
            </Field>
            <Field label="Notlar">
              <p className="whitespace-pre-line text-foreground">{student.notes || '—'}</p>
            </Field>
            <Separator />
            <Field label="Oluşturuldu">
              <span className="text-xs text-muted-foreground">{formatDateTime(student.createdAt)}</span>
            </Field>
            <Field label="Güncellendi">
              <span className="text-xs text-muted-foreground">{formatDateTime(student.updatedAt)}</span>
            </Field>
          </CardContent>
        </Card>

        <div className="space-y-4 lg:col-span-2">
          <ContactsList studentId={student.id} contacts={student.contacts} />
          <ActivityTimeline studentId={student.id} />
        </div>
      </div>

      <StudentFormDialog open={editOpen} onOpenChange={setEditOpen} student={student} />
      <AssignmentDialog open={assignOpen} onOpenChange={setAssignOpen} student={student} />
    </div>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="text-xs uppercase tracking-wide text-muted-foreground">{label}</div>
      <div className="mt-0.5">{children}</div>
    </div>
  )
}
