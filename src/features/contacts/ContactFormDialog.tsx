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
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { PhoneInput } from '@/components/PhoneInput'
import { tryNormalizePhone } from '@/lib/phone'
import { useCreateContact, useUpdateContact } from '@/hooks/useContacts'
import { CONTACT_RELATIONS, CONTACT_RELATION_LABELS, type Contact, type ContactRelation } from '@/domain'
import { BlacklistedError, DuplicatePhoneError } from '@/api/errors'

const schema = z.object({
  contactName: z.string().min(2, 'En az 2 karakter'),
  relation: z.enum(CONTACT_RELATIONS as [ContactRelation, ...ContactRelation[]]),
  phoneRaw: z.string().refine((v) => tryNormalizePhone(v) !== null, 'Geçerli bir telefon girin'),
  isPrimary: z.boolean().optional(),
})

type FormValues = z.infer<typeof schema>

interface ContactFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  studentId: string
  /** Verilirse edit modu. */
  contact?: Contact
}

export function ContactFormDialog({ open, onOpenChange, studentId, contact }: ContactFormDialogProps) {
  const isEdit = !!contact
  const createMut = useCreateContact(studentId)
  const updateMut = useUpdateContact(studentId)

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      contactName: '',
      relation: 'mother',
      phoneRaw: '',
      isPrimary: false,
    },
  })

  useEffect(() => {
    if (open) {
      form.reset({
        contactName: contact?.contactName ?? '',
        relation: contact?.relation ?? 'mother',
        phoneRaw: contact?.phoneRaw ?? '',
        isPrimary: contact?.isPrimary ?? false,
      })
    }
  }, [open, contact, form])

  const submitting = createMut.isPending || updateMut.isPending

  const onSubmit = async (values: FormValues) => {
    try {
      if (isEdit && contact) {
        await updateMut.mutateAsync({
          id: contact.id,
          dto: {
            contactName: values.contactName,
            relation: values.relation,
            phoneRaw: values.phoneRaw,
            isPrimary: values.isPrimary,
          },
        })
        toast.success('Kontak güncellendi')
      } else {
        await createMut.mutateAsync({
          contactName: values.contactName,
          relation: values.relation,
          phoneRaw: values.phoneRaw,
          isPrimary: values.isPrimary,
        })
        toast.success('Kontak eklendi')
      }
      onOpenChange(false)
    } catch (err) {
      if (err instanceof BlacklistedError) {
        // BlacklistedError mesajı zaten tarih + sebep içeriyor
        toast.error(err.message, { duration: 8000 })
        form.setError('phoneRaw', { type: 'manual', message: 'Kara listede' })
      } else if (err instanceof DuplicatePhoneError) {
        toast.error('Bu telefon zaten kayıtlı bir kişiye ait.')
        form.setError('phoneRaw', { type: 'manual', message: 'Numara zaten kayıtlı' })
      } else {
        toast.error(err instanceof Error ? err.message : 'İşlem başarısız')
      }
    }
  }

  const isPrimary = form.watch('isPrimary')

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Kontağı Düzenle' : 'Yeni Kontak'}</DialogTitle>
          <DialogDescription>
            Telefon girildiğinde otomatik olarak Türkiye formatına çevrilir. Kara listedeki numara
            eklenemez.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="contactName">İsim *</Label>
              <Input id="contactName" autoFocus {...form.register('contactName')} />
              {form.formState.errors.contactName && (
                <p className="text-xs text-destructive">{form.formState.errors.contactName.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label>Yakınlık</Label>
              <Select
                value={form.watch('relation')}
                onValueChange={(v) => form.setValue('relation', v as ContactRelation)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CONTACT_RELATIONS.map((r) => (
                    <SelectItem key={r} value={r}>
                      {CONTACT_RELATION_LABELS[r]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="phoneRaw">Telefon *</Label>
            <PhoneInput
              id="phoneRaw"
              placeholder="+90 5XX XXX XX XX"
              {...form.register('phoneRaw')}
            />
            {form.formState.errors.phoneRaw && (
              <p className="text-xs text-destructive">{form.formState.errors.phoneRaw.message}</p>
            )}
          </div>

          <label className="flex items-center gap-2 text-sm">
            <Checkbox
              checked={isPrimary}
              onCheckedChange={(c) => form.setValue('isPrimary', c === true)}
            />
            Birincil kontak (öğrencinin ana iletişim numarası)
          </label>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={submitting}>
              İptal
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? 'Kaydediliyor…' : isEdit ? 'Güncelle' : 'Ekle'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
