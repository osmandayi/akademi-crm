import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useCreateStudent, useUpdateStudent } from '@/hooks/useStudents'
import type { Student } from '@/domain'

const GRADES = ['9', '10', '11', '12', 'Mezun']
const SOURCES = ['Reklam', 'Referans', 'Walk-in', 'Web sitesi', 'Sosyal medya']
const NONE = '__none__'

const schema = z.object({
  fullName: z.string().min(2, 'En az 2 karakter'),
  grade: z.string().optional(),
  school: z.string().optional(),
  source: z.string().optional(),
  tags: z.string().optional(),
  notes: z.string().optional(),
})

type FormValues = z.infer<typeof schema>

interface StudentFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Verilirse edit moduna geçer. */
  student?: Student
}

export function StudentFormDialog({ open, onOpenChange, student }: StudentFormDialogProps) {
  const isEdit = !!student
  const createMut = useCreateStudent()
  const updateMut = useUpdateStudent(student?.id ?? '')

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      fullName: '',
      grade: undefined,
      school: '',
      source: undefined,
      tags: '',
      notes: '',
    },
  })

  useEffect(() => {
    if (open) {
      form.reset({
        fullName: student?.fullName ?? '',
        grade: student?.grade,
        school: student?.school ?? '',
        source: student?.source,
        tags: student?.tags?.join(', ') ?? '',
        notes: student?.notes ?? '',
      })
    }
  }, [open, student, form])

  const submitting = createMut.isPending || updateMut.isPending

  const onSubmit = async (values: FormValues) => {
    const tags = values.tags
      ? values.tags.split(',').map((t) => t.trim()).filter(Boolean)
      : []
    const payload = {
      fullName: values.fullName,
      grade: values.grade,
      school: values.school || undefined,
      source: values.source,
      tags,
      notes: values.notes || undefined,
    }
    try {
      if (isEdit && student) {
        await updateMut.mutateAsync(payload)
        toast.success('Öğrenci güncellendi')
      } else {
        const created = await createMut.mutateAsync(payload)
        toast.success(`${created.fullName} oluşturuldu`)
      }
      onOpenChange(false)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'İşlem başarısız')
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Öğrenciyi Düzenle' : 'Yeni Öğrenci'}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? 'Öğrenci bilgilerini güncelleyin.'
              : 'Bir öğrenci kaydı oluşturun. Sonra detay sayfasında kontak ekleyebilirsiniz.'}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="fullName">Ad Soyad *</Label>
            <Input id="fullName" autoFocus {...form.register('fullName')} />
            {form.formState.errors.fullName && (
              <p className="text-xs text-destructive">{form.formState.errors.fullName.message}</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="grade">Sınıf</Label>
              <Select
                value={form.watch('grade') ?? NONE}
                onValueChange={(v) => form.setValue('grade', v === NONE ? undefined : v)}
              >
                <SelectTrigger id="grade">
                  <SelectValue placeholder="Seçin" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>—</SelectItem>
                  {GRADES.map((g) => (
                    <SelectItem key={g} value={g}>
                      {g}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="source">Kaynak</Label>
              <Select
                value={form.watch('source') ?? NONE}
                onValueChange={(v) => form.setValue('source', v === NONE ? undefined : v)}
              >
                <SelectTrigger id="source">
                  <SelectValue placeholder="Seçin" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>—</SelectItem>
                  {SOURCES.map((s) => (
                    <SelectItem key={s} value={s}>
                      {s}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="school">Okul</Label>
            <Input id="school" {...form.register('school')} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="tags">Etiketler (virgülle)</Label>
            <Input id="tags" placeholder="örn: yks, matematik, öncelikli" {...form.register('tags')} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">Notlar</Label>
            <Textarea id="notes" rows={3} {...form.register('notes')} />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={submitting}>
              İptal
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? 'Kaydediliyor…' : isEdit ? 'Güncelle' : 'Oluştur'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
