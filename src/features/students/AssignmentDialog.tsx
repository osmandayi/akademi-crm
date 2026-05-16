import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useUsers } from '@/hooks/useUsers'
import { useAssignStudent } from '@/hooks/useStudents'
import type { Student } from '@/domain'

const UNASSIGNED = '__unassigned__'

interface AssignmentDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  student: Student
}

export function AssignmentDialog({ open, onOpenChange, student }: AssignmentDialogProps) {
  const { data: users } = useUsers()
  const mutation = useAssignStudent(student.id)

  const [sales, setSales] = useState<string>(UNASSIGNED)
  const [teacher, setTeacher] = useState<string>(UNASSIGNED)

  useEffect(() => {
    if (open) {
      setSales(student.assignedSalesId ?? UNASSIGNED)
      setTeacher(student.assignedTeacherId ?? UNASSIGNED)
    }
  }, [open, student])

  const salesUsers = (users ?? []).filter((u) => u.role === 'sales' && u.isActive)
  const teacherUsers = (users ?? []).filter((u) => u.role === 'teacher' && u.isActive)

  const onSubmit = async () => {
    try {
      await mutation.mutateAsync({
        assignedSalesId: sales === UNASSIGNED ? null : sales,
        assignedTeacherId: teacher === UNASSIGNED ? null : teacher,
      })
      toast.success('Atama güncellendi')
      onOpenChange(false)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Atama başarısız')
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Öğrenci Ataması</DialogTitle>
          <DialogDescription>
            Danışman ve/veya öğretmen atayın. Atanan kişi öğrenciyi listesinde görmeye başlar.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Satış Danışmanı</Label>
            <Select value={sales} onValueChange={setSales}>
              <SelectTrigger>
                <SelectValue placeholder="Seçin" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={UNASSIGNED}>Atanmamış</SelectItem>
                {salesUsers.map((u) => (
                  <SelectItem key={u.id} value={u.id}>
                    {u.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Öğretmen</Label>
            <Select value={teacher} onValueChange={setTeacher}>
              <SelectTrigger>
                <SelectValue placeholder="Seçin" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={UNASSIGNED}>Atanmamış</SelectItem>
                {teacherUsers.map((u) => (
                  <SelectItem key={u.id} value={u.id}>
                    {u.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={mutation.isPending}>
            İptal
          </Button>
          <Button onClick={onSubmit} disabled={mutation.isPending}>
            {mutation.isPending ? 'Kaydediliyor…' : 'Kaydet'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
